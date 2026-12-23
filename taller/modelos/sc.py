"""Envoltura Python de sculpt.c: escultura SDF, ruido y horneado."""
import ctypes as C, numpy as np
from numpy.ctypeslib import ndpointer
import os, subprocess
from rutas import MODELOS
if not os.path.exists(MODELOS+'libsculpt.so'): # la primera vez se compila sola
    subprocess.run([os.environ.get('CC','gcc'),'-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC','sculpt.c','-o','libsculpt.so','-lm'],cwd=MODELOS,check=True)
L=C.CDLL(MODELOS+'libsculpt.so')
fp=ndpointer(np.float32,flags='C'); ip=ndpointer(np.int32,flags='C'); bp=ndpointer(np.uint8,flags='C')
f=C.c_float; i_=C.c_int; l_=C.c_long
L.noise3.argtypes=[fp,l_,f,f,f,i_,f,i_,i_,fp]; L.worley3.argtypes=[fp,l_,f,f,f,i_,f,fp,fp,fp]
L.sdf_points.argtypes=[fp,i_,fp,l_,fp]; L.sdf_grid.argtypes=[fp,i_,fp,f,i_,i_,i_,fp]; L.sdf_grad.argtypes=[fp,i_,fp,l_,f,fp]
L.raster_uv.argtypes=[fp,i_,i_,i_,ip,fp,f]; L.segdist.argtypes=[fp,l_,fp,i_,f,fp,fp,ip]; L.dilate8.argtypes=[bp,bp,i_,i_,i_,i_]
A=lambda x:np.ascontiguousarray(x,np.float32)
def fbm(P,freq,oct=4,gain=.5,seed=1,mode=0):
    P=A(P); fr=(freq,)*3 if np.isscalar(freq) else freq; o=np.empty(len(P),np.float32); L.noise3(P,len(P),*fr,oct,gain,seed,mode,o); return o
def ridged(P,freq,oct=4,gain=.5,seed=1): return fbm(P,freq,oct,gain,seed,1)
def turb(P,freq,oct=4,gain=.5,seed=1): return fbm(P,freq,oct,gain,seed,2)
def worley(P,freq,seed=1,jit=1.):
    P=A(P); fr=(freq,)*3 if np.isscalar(freq) else freq; a,b,c=[np.empty(len(P),np.float32) for _ in range(3)]; L.worley3(P,len(P),*fr,seed,jit,a,b,c); return a,b,c
def sstep(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t):
    """mezcla; colores (3,) o (n,3) contra campos escalares (n,)"""
    a,b,t=np.asarray(a,float),np.asarray(b,float),np.asarray(t,float)
    isc=lambda x: x.ndim==2 or (x.ndim==1 and len(x) in (3,4) and not (t.ndim==1 and len(t)==len(x)))
    if t.ndim==1 and (isc(a) or isc(b)): t=t[:,None]
    return a*(1-t)+b*t
def rot(rx=0,ry=0,rz=0):
    """matriz mundo<-local, grados, orden Y*X*Z"""
    x,y,z=np.radians([rx,ry,rz]); cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Rz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
    return Ry@Rx@Rz
class S:
    NF=26
    def __init__(s): s.p=[]
    def _a(s,t,op,k,rnd=0,a=(0,0,0),b=(0,0,0),r1=0,r2=0,ext=0,R=None):
        R=np.eye(3) if R is None else R
        s.p.append([t,op,k,rnd,*a,*b,r1,r2,ext,*R.T.reshape(-1),0,0,0,0]); return s
    OPS={'u':0,'s':1,'i':2,'p':3}
    def ell(s,c,r,k=.1,op='u',R=None,amt=0): 
        r=(r,)*3 if np.isscalar(r) else r
        return s._a(0,s.OPS[op],k,0,c,r,0,amt,0,R)
    def cone(s,a,b,r1,r2=None,k=.1,op='u'): return s._a(1,s.OPS[op],k,0,a,b,r1,r1 if r2 is None else r2)
    def box(s,c,h,rnd=.05,k=.1,op='u',R=None): return s._a(2,s.OPS[op],k,rnd,c,h,0,0,0,R)
    def tor(s,c,r,t,k=.1,op='u',R=None): return s._a(3,s.OPS[op],k,0,c,(r,t,0),0,0,0,R)
    def plane(s,n,d,k=.0,op='i'): return s._a(4,s.OPS[op],k,0,(0,0,0),n,d)
    def cyl(s,c,r,h,rnd=.02,k=.1,op='u',R=None): return s._a(5,s.OPS[op],k,rnd,c,(r,h,0),0,0,0,R)
    def tube(s,pts,rs,k=.05,op='u',k0=None):
        rs=np.broadcast_to(rs,(len(pts),)) if np.ndim(rs)==0 else rs
        for i in range(len(pts)-1): s.cone(pts[i],pts[i+1],rs[i],rs[i+1],k if (k0 is None or i) else k0,op)
        return s
    def push(s): return s._a(0,10,0)
    def pop(s,op='u',k=.1): return s._a(0,{'u':11,'s':12,'i':13}[op],k)
    def sym(s,fn):
        """fn(sx) dibuja un lado; se repite espejado"""
        fn(1); fn(-1); return s
    def arr(s): return A(np.array(s.p,np.float32).reshape(-1,s.NF))
    def ev(s,P):
        P=A(P); o=np.empty(len(P),np.float32); a=s.arr(); L.sdf_points(a,len(a),P,len(P),o); return o
    def grad(s,P,e=.01):
        P=A(P); o=np.empty((len(P),3),np.float32); a=s.arr(); L.sdf_grad(a,len(a),P,len(P),e,o); return o
    def mesh(s,lo,hi,h,disp=None):
        from skimage.measure import marching_cubes
        lo=np.array(lo,np.float32); n=np.ceil((np.array(hi)-lo)/h).astype(int)+1; g=np.empty(tuple(n),np.float32); a=s.arr()
        L.sdf_grid(a,len(a),A(lo),h,*[int(x) for x in n],g)
        v,f_,nn,_=marching_cubes(g,0.0); v=v*h+lo
        f_=f_[:,::-1] if False else f_
        return v.astype(np.float32),f_.astype(np.int32)
def orient(V,F,cx=None):
    """caras CCW hacia afuera segun volumen firmado"""
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]
    vol=np.einsum('ij,ij->i',a,np.cross(b,c)).sum()
    return F if vol>0 else F[:,::-1].copy()
def vnormals(V,F):
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]; fn=np.cross(b-a,c-a); N=np.zeros_like(V,dtype=np.float64)
    for k in range(3): np.add.at(N,F[:,k],fn)
    return (N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-20)).astype(np.float32)
def keep_largest(V,F,minf=0.02):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n=len(V); e=np.concatenate([F[:,[0,1]],F[:,[1,2]]]); _,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False)
    fl=lab[F[:,0]]; cnt=np.bincount(fl); ok=cnt[fl]>=minf*len(F); F=F[ok]; u,inv=np.unique(F,return_inverse=True); return V[u],inv.reshape(-1,3).astype(np.int32)
def decimate(V,F,target):
    import fast_simplification as fs
    r=1-target/len(F)
    if r<=0: return V,F
    v,f_=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_reduction=float(r),agg=4); return v.astype(np.float32),f_.astype(np.int32)
def unwrap(V,F,res=1024,pad=4,maxcost=3.0,normal_w=2.0,seam=.5,rnd=.01):
    import xatlas
    at=xatlas.Atlas(); at.add_mesh(V.astype(np.float32),F.astype(np.uint32),vnormals(V,F))
    c=xatlas.ChartOptions(); c.max_cost=maxcost; c.normal_deviation_weight=normal_w; c.normal_seam_weight=seam; c.roundness_weight=rnd; c.max_iterations=4
    p=xatlas.PackOptions(); p.resolution=res; p.padding=pad; p.bilinear=True; p.rotate_charts=True
    at.generate(c,p); vm,idx,uv=at[0]
    return vm.astype(np.int64),idx.astype(np.int32),uv.astype(np.float32)
def polyseg(polys):
    """lista de polilineas -> segmentos con parametro t en longitud real"""
    s=[];ids=[]
    for q,pl in enumerate(polys):
        pl=np.asarray(pl,float); t=0
        for i in range(len(pl)-1):
            l=np.linalg.norm(pl[i+1]-pl[i]); s.append([*pl[i],*pl[i+1],t,t+l]); ids.append(q); t+=l
    return A(np.array(s)),np.array(ids)
def segdist(P,segs,maxd=1.):
    P=A(P); d=np.empty(len(P),np.float32); t=np.empty(len(P),np.float32); i=np.empty(len(P),np.int32); L.segdist(P,len(P),segs,len(segs),maxd,d,t,i); return d,t,i
