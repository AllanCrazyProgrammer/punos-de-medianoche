"""Horneado de texturas PBR: color, normal (tangente, convencion three.js) y ORM."""
import numpy as np, cv2, ctypes as C
from sc import *
from rutas import ASSETS as OUT
class Part:
    """V,N,UV,F baja resolucion. sdf opcional para normales de alta."""
    def __init__(s,V,N,UV,F,sdf=None,e=.008,projd=.25): s.V,s.N,s.UV,s.F,s.sdf,s.e,s.projd=V.astype(np.float32),N.astype(np.float32),UV.astype(np.float32),F,sdf,e,projd
    def texels(s,W,H=None,pad=3.):
        H=H or W; nf=len(s.F); uv=A(s.UV[s.F].reshape(nf,6)); fid=np.empty(W*H,np.int32); bar=np.zeros((W*H,3),np.float32)
        L.raster_uv.argtypes=[fp,i_,i_,i_,ip,fp,f]; L.raster_uv(uv,nf,W,H,fid,bar.reshape(-1),pad) if False else L.raster_uv(uv,nf,W,H,fid,bar,pad)
        idx=np.nonzero(fid>=0)[0]; fi=s.F[fid[idx]]; b=bar[idx]
        s.W,s.H,s.idx=W,H,idx; s.fi,s.b,s.fid=fi,b,fid[idx]
        P=(s.V[fi]*b[:,:,None]).sum(1); N=(s.N[fi]*b[:,:,None]).sum(1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
        s.Pl,s.Nl=P.astype(np.float32),N.astype(np.float32)
        if s.sdf is not None:
            Q=s.Pl.copy()
            for _ in range(3):
                d=s.sdf.ev(Q); d=np.clip(d,-s.projd/3,s.projd/3); Q=Q-s.Nl*d[:,None]
            bad=np.linalg.norm(Q-s.Pl,axis=1)>s.projd; Q[bad]=s.Pl[bad]; G=s.sdf.grad(Q,s.e); bad|=(G*s.Nl).sum(1)<.1; G[bad]=s.Nl[bad]; s.P,s.Nh=Q.astype(np.float32),G
        else: s.P,s.Nh=s.Pl,s.Nl
        # marco tangente igual que getTangentFrame de three
        p0,p1,p2=[s.V[s.F[:,k]] for k in range(3)]; u0,u1,u2=[s.UV[s.F[:,k]] for k in range(3)]
        q0,q1=(p1-p0)[s.fid],(p2-p0)[s.fid]; st0,st1=(u1-u0)[s.fid],(u2-u0)[s.fid]
        q1p=np.cross(q1,s.Nl); q0p=np.cross(s.Nl,q0); T=q1p*st0[:,:1]+q0p*st1[:,:1]; B=q1p*st0[:,1:]+q0p*st1[:,1:]
        det=np.maximum((T*T).sum(1),(B*B).sum(1)); sc=1/np.sqrt(det+1e-30); s.T,s.B=T*sc[:,None],B*sc[:,None]
        return s
    def attr(s,vals): 
        v=vals[s.fi]; return (v*(s.b if v.ndim==2 else s.b[:,:,None])).sum(1)
    def ao(s,scene,n=48,dist=1.5,sub=2,bias=.01):
        """AO por rayos (embree) en submuestreo y reescalado"""
        W,H=s.W,s.H; yy,xx=np.divmod(s.idx,W); sel=(yy%sub==0)&(xx%sub==0); k=np.nonzero(sel)[0]
        a=ray_ao(scene,s.P[k]+s.Nl[k]*bias,s.Nh[k],n,dist)
        w,h=(W+sub-1)//sub,(H+sub-1)//sub; im=np.zeros((h,w),np.uint8); m=np.zeros((h,w),np.uint8); im[yy[k]//sub,xx[k]//sub]=(a*255).astype(np.uint8); m[yy[k]//sub,xx[k]//sub]=1
        im=np.ascontiguousarray(im[...,None]); L.dilate8(im,m,w,h,1,8); im=cv2.GaussianBlur(im[...,0],(3,3),0); full=cv2.resize(im,(W,H),interpolation=cv2.INTER_LINEAR); return full.reshape(-1)[s.idx].astype(np.float32)/255
    def nmap(s,height=None,eps=.01,strength=1.):
        """altura en unidades del modelo; gradiente por diferencias finitas 3D"""
        N=s.Nh.astype(np.float64)
        if height is not None:
            a=np.where(np.abs(N[:,1:2])<.9,np.array([[0,1.,0]]),np.array([[1.,0,0]])); t=np.cross(a,N); t/=np.linalg.norm(t,axis=1,keepdims=True); b=np.cross(N,t)
            h0=height(s.P,s.Nh); h1=height((s.P+t*eps).astype(np.float32),s.Nh); h2=height((s.P+b*eps).astype(np.float32),s.Nh)
            g=t*((h1-h0)/eps)[:,None]+b*((h2-h0)/eps)[:,None]; N=N-g*strength; N/=np.linalg.norm(N,axis=1,keepdims=True); s.h=h0
        x=(N*s.T).sum(1); y=(N*s.B).sum(1); z=(N*s.Nl).sum(1)
        tt=(s.T*s.T).sum(1)+1e-9; bb=(s.B*s.B).sum(1)+1e-9
        # resolver N = x T + y B + z Nl (T,B casi ortogonales)
        tb=(s.T*s.B).sum(1); D=tt*bb-tb*tb+1e-9; X=(x*bb-y*tb)/D; Y=(y*tt-x*tb)/D; M=np.stack([X,Y,np.maximum(z,.05)],1); M/=np.linalg.norm(M,axis=1,keepdims=True); return M
    def image(s,vals,ch=3,fill=None,dil=24):
        im=np.zeros((s.H*s.W,ch),np.uint8); im[s.idx]=np.round(np.clip(vals,0,1)*255).astype(np.uint8); m=np.zeros(s.H*s.W,np.uint8); m[s.idx]=1
        im=np.ascontiguousarray(im); L.dilate8(im,m,s.W,s.H,ch,dil)
        if fill is not None: im[m==0]=np.round(np.array(fill)*255).astype(np.uint8)
        else: im[m==0]=np.median(im[s.idx[::97]],axis=0).astype(np.uint8)
        return im.reshape(s.H,s.W,ch)
def ray_ao(scene,P,N,n=48,dist=1.5,seed=0):
    from embreex.mesh_construction import TriangleMesh; from embreex import rtcore_scene as rs
    r=np.random.default_rng(seed); u=(np.arange(n)+.5)/n; ph=np.arange(n)*2.39996323; rr=np.sqrt(u); D=np.stack([rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-u)],1)
    a=np.where(np.abs(N[:,1:2])<.9,np.array([[0,1.,0]]),np.array([[1.,0,0]])); t=np.cross(a,N); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-12; b=np.cross(N,t)
    th=r.random(len(P))*6.283; c,sn=np.cos(th)[:,None],np.sin(th)[:,None]; t,b=t*c+b*sn,b*c-t*sn; occ=np.zeros(len(P),np.float32)
    for d in D:
        dr=(t*d[0]+b*d[1]+N*d[2]).astype(np.float32); q=scene.run(P.astype(np.float32),dr,distance=True) if False else scene.run(P.astype(np.float32),dr,query='DISTANCE')
        occ+=np.clip(1-q/dist,0,1)**.7
    return np.clip(1-occ/n,0,1)
def scene_of(*VF):
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    s=rs.EmbreeScene(); 
    for V,F in VF: TriangleMesh(s,V[F].astype(np.float32))
    return s
def srgb(c): 
    c=np.clip(np.asarray(c,float),0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
def save_tex(name,rgb,q=86,lossless=False):
    bgr=cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR); cv2.imwrite(OUT+name+'.webp',bgr,[cv2.IMWRITE_WEBP_QUALITY,101 if lossless else q]); import os; return os.path.getsize(OUT+name+'.webp')
def save_normal(name,M,part,q=90):
    im=part.image(M*.5+.5,3,fill=(.5,.5,1.)); return save_tex(name,im,q)
