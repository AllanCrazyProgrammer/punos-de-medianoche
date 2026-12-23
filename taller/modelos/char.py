"""Ensamblado comun de personajes a partir de la base CC0 + esculturas propias."""
import numpy as np, mh, body, gear, pack, cv2, os
from sc import *
from bake import *
BI=body.BI
class Char:
    def __init__(s,name,targets,sculpt=None,wsmooth=2):
        s.name=name; V=mh.morph(targets); s.J,s.T=body.joints(V); s.W=body.weights(len(V)); _,s.UV,s.F,s.FT,s.G=mh.base()
        s.bodyF=[i for i,g in enumerate(s.G) if g=='body']; fs=[s.F[i] for i in s.bodyF]
        if wsmooth: 
            w=body.smooth_weights(s.W,fs,len(V),wsmooth,.5); s.W[:13380]=w[:13380]
        N=body.smooth_normals(V,fs)
        if sculpt: V=sculpt(V,N,s); N=body.smooth_normals(V,fs)
        s.V,s.N=V,N; s.y0=V[:13380,1].min(); s.bones=list(body.BONES); s.par=dict(body.PAR); s.pk=pack.Pack(); s.rep=[]
    def m(s,P): return (np.asarray(P,float)-np.array([0,s.y0,0]))*.1
    def add_bone(s,n,parent,head,tail): s.bones.append(n); s.par[n]=parent; s.J[n]=np.array(head,float); s.T[n]=np.array(tail,float)
    def faces(s,pred):
        """caras del cuerpo cuyo promedio cumple pred(P,W)"""
        o=[]
        for i in s.bodyF:
            f=s.F[i]; 
            if pred(s.V[f].mean(0),s.W[f].mean(0)): o.append(i)
        return o
    def sub(s,fi,uvmap=None):
        fs=[s.F[i] for i in fi]; ft=[s.FT[i] for i in fi]; vi,ti,tri=body.submesh(s.V,fs,ft,s.UV); uv=s.UV[ti]; uv=uvmap(uv) if uvmap else uv
        return Part(s.V[vi],s.N[vi],uv,tri),s.W[vi],vi
    def scene(s):
        p,_,_=s.sub(s.bodyF); return scene_of((p.V,p.F))
    def ext(s,W): 
        """ampliar matriz de pesos a huesos nuevos"""
        if W.shape[1]<len(s.bones): W=np.concatenate([W,np.zeros((len(W),len(s.bones)-W.shape[1]))],1)
        return W
    def rigidW(s,n,b): W=np.zeros((n,len(s.bones))); W[:,s.bones.index(b)]=1; return W
    def emit(s,name,p,W,tex=None,fur=None,**k):
        s.pk.part(name,s.m(p.V),p.N,p.UV,p.F,s.ext(W) if W is not None else None,fur=fur,tex=tex,**k)
    def tex(s,suffix,part,shade,res,q=86,qn=88,ao_scene=None,ao=(40,1.6,3),nstr=1.,nres=None,eps=.012):
        """shade(P,N,ao,part)->dict(color srgb, rough, metal, height fn opcional)"""
        part.texels(res); a=part.ao(ao_scene,*ao) if ao_scene is not None else np.ones(len(part.idx),np.float32)
        d=shade(part.P,part.Nh,a,part); M=part.nmap(d.get('height'),eps,nstr); n=s.name+'_'+suffix
        k=[save_tex(n+'_c',part.image(d['color']),q),save_normal(n+'_n',M,part,qn)]
        o=np.stack([a if 'ao' not in d else d['ao'],np.broadcast_to(d['rough'],a.shape),np.broadcast_to(d.get('metal',0),a.shape)],1); im=part.image(o)
        if res>1024: im=cv2.resize(im,(res//2,res//2),interpolation=cv2.INTER_AREA)
        k.append(save_tex(n+'_o',im,82)); s.rep.append((n,[x//1024 for x in k])); return n
    def gloves(s,shade,scale=1.,res=1024,offs=.0,both=True,flex=.35):
        """guantes en las dos manos. shade igual que tex()"""
        g=gear.glove_part(); n=None
        if shade: n=s.tex('guante',g,shade,res,ao_scene=scene_of((g.V,g.F)),ao=(40,1.2,3),eps=.010)
        for m,q in ((1,'L'),(-1,'R')):
            J=s.J['hand'+q]; d=J-s.J['farm'+q]; d=d/np.linalg.norm(d); out=np.array([m*.75,.55,-.25]) # dorso
            M,_=gear.place_glove(g.V,m,scale,J,d,out)
            Vg=g.V.copy(); Ng=g.N.copy(); F=g.F
            if m<0: Vg[:,0]*=-1; Ng[:,0]*=-1; F=F[:,::-1]
            V=Vg@M.T*scale+J+d*offs; N=Ng@M.T
            p=Part(V,N,g.UV,np.ascontiguousarray(F)); s.emit('guante'+q,p,s.rigidW(len(V),'hand'+q),tex=n,mat='guante')
            s.gm=getattr(s,'gm',{}); s.gm[q]=(M,J+d*offs,scale,m)
    def gl(s,q,P):
        """punto en espacio guante izq -> cuerpo"""
        M,o,sc_,m=s.gm[q]; P=np.array(P,float).reshape(-1,3).copy(); P[:,0]*=m; return P@M.T*sc_+o
    def save(s,**meta):
        s.pk.h['meta']=meta; s.pk.bones(s.bones,s.par,{b:s.m(s.J[b]) for b in s.bones},{b:s.m(s.T[b]) for b in s.bones}); n=s.pk.save(OUT+s.name+'.mon')
        print(s.name,'mon KB',n//1024,'tris',sum(p['idx'][1]//3 for p in s.pk.h['parts'])); [print('  ',*r) for r in s.rep]
def simple(ch,name,V,F,W,color,N=None,**k):
    """parte sin textura con color por vertice (srgb 0..1, a=rugosidad)"""
    N=vnormals(V,F) if N is None else N; col=np.broadcast_to(np.array(color,float),(len(V),4)) if np.ndim(color)==1 else color
    ch.pk.part(name,ch.m(V),N,None,F,ch.ext(W),col=col,**k)
def dentadura(ch,h=.17,w=.060,n=10,irr=.35,miss=.12,seed=5,colores=('#3d2a18','#b89a66'),rough=.45,colm=None,back=.0,gap=.0,prefix='dientes',extra=None):
    """dientes propios colocados sobre el arco de la boca de la base"""
    g=mh.groups()
    for nm,grp,up,bo in ((prefix+'S','helper-upper-teeth',-1,'head'),(prefix+'I','helper-lower-teeth',1,'jaw')):
        T=ch.V[g[grp]]; x=np.abs(T[:,0]).max()*.92; z1=T[:,2].max()-.03-back; z0=T[:,2].min(); yf=T[T[:,2]>z1-.12][:,1]; yc=(yf.max() if up<0 else yf.min())+up*(-.02+gap); s=S(); r=np.random.default_rng(seed+up)
        for i in range(n):
            a=(i-(n-1)/2)/(n/2)*1.22; X=np.sin(a)*x; Z=z1-(1-np.cos(a))*(z1-z0)*.95; hh=h*(1-.15*abs(a))*(1-irr+irr*2*r.random()*.75)
            if r.random()<miss: hh*=.4
            if extra: hh=extra(i,n,up,hh)
            s.cone((X,yc,Z),(X*1.0,yc+up*hh,Z+.004),w*(1-.10*abs(a)),w*.66 if not extra else w*(.66 if hh<h*1.35 else .10),0)
        v,f_=s.mesh((-x-.15,yc-.5,z0-.15),(x+.15,yc+.5,z1+.15),.014); f_=orient(v,f_); v,f_=decimate(v,f_,1300); f_=orient(v,f_); c0,c1=hexc(colores[0]),hexc(colores[1])
        simple(ch,nm,v,f_,ch.rigidW(len(v),bo),np.c_[mix(c0,c1,sstep(.0,.13,np.abs(v[:,1]-yc))),np.full(len(v),rough)],N=s.grad(v,.008),mat='hueso')
def shorts(ch,top,bottom,off=(.14,.42),folds=.05,seed=5,lap=14,flare=1.):
    """calzoncillo a partir de la superficie del cuerpo, suavizado y separado de la piel"""
    from scipy.sparse import coo_matrix
    fi=ch.faces(lambda P,W: bottom<P[1]<top and abs(P[0])<3.6 and W[[BI['uarmL'],BI['uarmR'],BI['farmL'],BI['farmR'],BI['handL'],BI['handR']]].sum()<.1)
    V=ch.V.copy(); fs=[ch.F[i] for i in fi]; n=len(V); e=np.array([(a,b) for f in fs for a,b in zip(f,f[1:]+f[:1])]); M=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel(); u=d>0
    for _ in range(lap): Q=(M@V)[u]/d[u,None]; Q[:,1]=V[u,1]*.7+Q[:,1]*.3; V[u]=V[u]*.45+Q*.55
    N=body.smooth_normals(V,fs); orig=ch.V
    h=np.clip((top-V[:,1])/(top-bottom),0,1); o=off[0]+(off[1]-off[0])*h**1.3*flare
    a=np.arctan2(V[:,2],V[:,0]-np.sign(V[:,0])*1.3*h); o=o+folds*h*(np.sin(a*7+V[:,1]*1.3)+.6*np.sin(a*13-V[:,1]*2+1.3))
    # nunca por dentro de la piel
    dd=((V-orig)*N).sum(1); o=o+np.maximum(0,-dd); X=V+N*o[:,None]; sv,sn=ch.V,ch.N; ch.V=X; ch.N=body.smooth_normals(X,fs); p,W,vi=ch.sub(fi,body_uv); ch.V,ch.N=sv,sn
    return p,W,fi
def body_uv(uv): return np.stack([uv[:,0]/.768,uv[:,1]],1)
def head_uv(uv):
    """isla de cara a la izquierda; boca interior y cuencas a la derecha"""
    u,v=uv[:,0],uv[:,1]; o=np.empty_like(uv); a=(u>.635)&(v>.142); o[a]=np.stack([(u[a]-.638)*1.43+.004,(v[a]-.146)*1.43+.004],1)
    b=(u>.7)&(v<=.142); o[b]=np.stack([(u[b]-.755)*1.9+.60,(v[b]-.008)*1.9+.02],1); c=u<=.635; o[c]=np.stack([(u[c]-.008)*2.0+.60,(v[c]-.54)*2.0+.45],1); return np.clip(o,0,1)

def fin(B,T,scal=.22,sag=.12,nu=5,nv=6,curl=None,col0=(.10,.22,.25),col1=(.25,.55,.55),ray=(.06,.10,.12),rough=.35):
    """aleta: B base (n,3), T puntas (n,3); membrana festoneada con radios. devuelve V,F,col,N"""
    B,T=np.array(B,float),np.array(T,float); n=len(B); U=(n-1)*nu+1; V=np.zeros((U,nv+1,3)); C_=np.zeros((U,nv+1,4)); curl=np.zeros(3) if curl is None else np.array(curl)
    for i in range(U):
        q=min(i//nu,n-2); f_=(i-q*nu)/nu; b=B[q]*(1-f_)+B[q+1]*f_; t=T[q]*(1-f_)+T[q+1]*f_; s_=4*f_*(1-f_); t=t+(b-t)*scal*s_; nr=np.cross(B[q+1]-B[q],T[q]-B[q]); nr/=np.linalg.norm(nr)+1e-9; r=np.exp(-(min(f_,1-f_)/.10)**2)
        for j in range(nv+1):
            v=j/nv; V[i,j]=b+(t-b)*v+nr*(sag*s_*np.sin(v*2.6))+curl*(v*v); m=np.array(col0)*(1-v)+np.array(col1)*v; C_[i,j,:3]=m*(1-r)+np.array(ray)*r; C_[i,j,3]=rough
    F=[]
    for i in range(U-1):
        for j in range(nv): a=i*(nv+1)+j; b_=a+nv+1; F+=[(a,b_,a+1),(a+1,b_,b_+1)]
    V=V.reshape(-1,3); F=np.array(F,np.int32); return V,F,C_.reshape(-1,4),vnormals(V,F)
def nearW(ch,P,k=6):
    from scipy.spatial import cKDTree
    t=cKDTree(ch.V[:13380]); d,i=t.query(P,k=k); w=1/(d+1e-3); w/=w.sum(1,keepdims=True); return (ch.W[i]*w[:,:,None]).sum(1)

def shell(ch,fi,off,lap):
    """capa suavizada sobre un grupo de caras, siempre por fuera de la piel"""
    from scipy.sparse import coo_matrix
    fs=[ch.F[i] for i in fi]; V=ch.V.copy(); nV=len(V); e=np.array([(a,b) for f in fs for a,b in zip(f,f[1:]+f[:1])]); M=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nV,nV)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel(); u=d>0
    for _ in range(lap): Q=(M@V)[u]/d[u,None]; V[u]=V[u]*.5+Q*.5
    N=body.smooth_normals(V,fs); dd=((V-ch.V)*N).sum(1); return V+N*(off+np.maximum(0,-dd))[:,None],N,fs
def shell_part(ch,fi,off,lap,uvm):
    X,N,fs=shell(ch,fi,off,lap); a,b=ch.V,ch.N; ch.V,ch.N=X,body.smooth_normals(X,fs); p,W,_=ch.sub(fi,uvm); ch.V,ch.N=a,b; return p,W
def headuvt(hp):
    o=hp.texels
    def tx(*a,**k): r=o(*a,**k); hp.UVt=hp.attr(hp.UV); return r
    hp.texels=tx

def uvsample(img,uv):
    """muestreo bilineal de una imagen float en coordenadas UV"""
    h,w=img.shape; x=np.clip(uv[:,0]*w-.5,0,w-1.001); y=np.clip((1-uv[:,1])*h-.5,0,h-1.001); i,j=x.astype(int),y.astype(int); a,b=x-i,y-j; return (img[j,i]*(1-a)*(1-b)+img[j,i+1]*a*(1-b)+img[j+1,i]*(1-a)*b+img[j+1,i+1]*a*b).astype(np.float32)
