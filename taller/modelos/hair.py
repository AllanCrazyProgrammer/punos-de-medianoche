"""Mechones de pelo como tarjetas curvas + textura de mechon."""
import numpy as np, cv2
from sc import *
def sample_surface(V,F,n,weight=None,seed=1):
    r=np.random.default_rng(seed); a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
    w=ar if weight is None else ar*weight[F].mean(1); w=np.maximum(w,0); p=w/w.sum(); f=r.choice(len(F),n,p=p); u,v=r.random(n),r.random(n); k=u+v>1; u[k],v[k]=1-u[k],1-v[k]
    bc=np.stack([1-u-v,u,v],1); return F[f],bc
def cards(P,N,D,Lg,Wd,lift=.5,seg=3,seed=2,curl=.5,droop=0.,cols=None,cross=False,variants=4):
    """P raiz, N normal, D peinado (tangente), Lg largo, Wd ancho -> V,N,UV,F,rootidx"""
    r=np.random.default_rng(seed); n=len(P); D=D+r.normal(0,.22,(n,3)); D-=N*(D*N).sum(1,keepdims=True); D/=np.linalg.norm(D,axis=1,keepdims=True)+1e-9
    lift=lift*(.7+.6*r.random(n)); Vs=[];Ns=[];U=[];F=[];R=[]; base=0; var=r.integers(0,variants,n); flip=r.random(n)<.5
    for c in range(2 if cross else 1):
        ang=r.normal(0,.5,n)+(np.pi/2 if c else 0); S0=np.cross(N,D); Sd=S0*np.cos(ang)[:,None]+N*np.sin(ang)[:,None]
        for k in range(seg+1):
            t=k/seg; h=lift*(t-curl*t*t); c0=P+N*(h*Lg)[:,None]+D*(Lg*(t-.12*t*t))[:,None]-np.array([0,1,0])*(droop*Lg*t*t)[:,None]-N*.03*(1-t)
            w=Wd*(1-.15*t)*(.5)
            for sd in (-1,1):
                Vs.append(c0+Sd*(sd*w)[:,None]); nn=N*.75+D*.15+Sd*sd*.35; Ns.append(nn/np.linalg.norm(nn,axis=1,keepdims=True)); uu=np.where(flip,-sd,sd)*.5+.5; U.append(np.stack([(var+uu*.96+.02)/variants,np.full(n,1-t*.985-.005)],1)); R.append(np.arange(n))
        for k in range(seg):
            a=base+k*2; F+=[(a,a+1,a+2),(a+1,a+3,a+2)]
        base+=2*(seg+1)
    m=len(Vs); V=np.stack(Vs,1).reshape(-1,3); NN=np.stack(Ns,1).reshape(-1,3); UV=np.stack(U,1).reshape(-1,2); RR=np.stack(R,1).reshape(-1); F=np.array(F); FF=(F[None]+(np.arange(n)*m)[:,None,None]).reshape(-1,3); return V,NN,UV,FF.astype(np.int32),RR
def tuft_texture(path,W=512,H=512,variants=4,strands=46,seed=4,root0=0.):
    """R=tono, G=profundidad, A=cobertura -> guardada como RGB: R tono, G alfa, B raiz-punta"""
    r=np.random.default_rng(seed); ss=2; im=np.zeros((H*ss,W*ss,3),np.uint8); vw=W*ss/variants
    for v in range(variants):
        order=np.argsort(r.random(strands))
        for q in order:
            x0=vw*(v+.5+ (r.random()-.5)*.80); L_=(.55+.45*r.random())*(1-.55*abs((x0/vw-v-.5)*2)**1.6); x1=vw*(v+.5)+(x0-vw*(v+.5))*(.25+.5*r.random())+r.normal(0,.05)*vw; tone=int(90+150*r.random()); w0=(5.5+5*r.random())*ss*W/512
            pts=[];t0=root0*r.random(); T=np.linspace(0,1,18); bow=r.normal(0,.05)*vw
            for t in T: pts.append((x0+(x1-x0)*t+bow*np.sin(t*3.1),(t0+t*(1-t0))*L_*H*ss*.985))
            for i in range(17):
                t=T[i]; w=max(1,int(round(w0*(1-t**1.5)))); p=tuple(int(a) for a in pts[i]); s_=tuple(int(a) for a in pts[i+1]); cv2.line(im,p,s_,(tone,255,int(255*t)),w,cv2.LINE_AA)
    im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA); im=np.ascontiguousarray(im); m=(im[...,1]>8).astype(np.uint8); al=im[...,1].copy(); k=m[...,None]; 
    q=im.copy(); mm=np.ascontiguousarray(m.copy()); L.dilate8(q,mm,W,H,3,12); q[...,1]=al; cv2.imwrite(path,q[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
