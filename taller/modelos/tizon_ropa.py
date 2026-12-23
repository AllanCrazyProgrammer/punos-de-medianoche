# ===================== ropa de montar (se ejecuta dentro de tizon.py)
haz=lambda n:(not QUE) or (n in QUE) or ('ropa' in QUE)
def cuero(P,seed=0,base=('#15110f','#33251b'),gast='#7a5638',k=1.):
    """cuero viejo: color, rugosidad y cuanto esta gastado"""
    n=fbm(P,1.3,5,.55,seed+3); n2=fbm(P,6,4,.55,seed+4); g=sstep(.12,.55,fbm(P,(2.2,3.6,2.2),5,.62,seed+9)+.25*n2); ray=sstep(.86,.98,ridged(P,(3.4,1.1,3.4),3,.5,seed+12))*sstep(-.1,.3,fbm(P,1.1,2,.5,seed+15)); col=mix(hexc(base[0]),hexc(base[1]),np.clip(.45+1.1*n+.3*n2,0,1)); col=mix(col,hexc(gast),np.clip(.42*g+.55*ray,0,1)*k); col=mix(col,hexc('#6f675f'),.28*sstep(.25,.6,fbm(P,.9,3,.5,seed+18))*k); return col,np.clip(.52+.18*n-.10*g+.10*n2,.25,.95),g
def hcuero(P,seed=0):
    c1,c2,_=worley(P,11,seed+5); return .016*fbm(P,(2.2,1.0,2.2),4,.55,seed+6)-.012*sstep(.70,.96,ridged(P,(2.0,2.8,2.0),4,.55,seed+7))+.0035*fbm(P,16,3,.5,seed+8)-.0030*sstep(.10,.0,c2-c1)
def costura(d,w,s_,paso=.13):
    """pespunte: d distancia a la linea, s_ avance; devuelve hilo y surco"""
    u=(s_/paso)%1; return np.exp(-((d-w)/.016)**2)*sstep(.10,.18,u)*sstep(.90,.82,u), np.exp(-((d-w)/.030)**2)
def rayo(hm,o,d,far=4.):
    loc,_,_=hm.ray.intersects_location([np.array(o)+np.array(d)*far],[-np.array(d)]); return loc[np.argmax((loc-o)@np.array(d))] if len(loc) else None
# ---------- chaleco de montar: abierto al frente
yb=PY+.55
def abre(P): return P[2]>.15 and abs(P[0])<(.44+.80*np.clip((P[1]-(PY+1.9))/(NY-PY-2.3),0,1)**1.2)
ARM=[BI[x] for x in('uarmL','uarmR','farmL','farmR','handL','handR')]
cf=c.faces(lambda P,W: P[1]>yb-.35 and P[1]<NY-.02 and W[ARM].sum()<.60 and not (P[1]>NY-.75 and np.hypot(P[0],P[2]-.3)<1.02) and not abre(P)); cp,cW=shell_part(c,cf,.13,6,body_uv); cW=sincabeza(cW); XS,_,_=shell(c,cf,.13,6); bv=bnd(cf); Kt=cKDTree(XS[bv]); _otc=cp.texels
def _tx(*a,**k): r=_otc(*a,**k); cp.edge=Kt.query(cp.P)[0]; return r
cp.texels=_tx
def sh_chaleco(P,N,ao,p):
    col,ro_,g=cuero(P,0); e=p.edge; s_=P[:,1]*.9+np.arctan2(P[:,0],P[:,2])*1.3; hi,su=costura(e,.17,s_); hi2,_=costura(e,.24,s_+.06); tr=e<.075; col=mix(col,hexc('#4a2c1a'),.85*tr); col=mix(col,hexc('#a88a5c'),.85*np.clip(hi+hi2,0,1)); col=col*(1-.35*su)[:,None]
    # canesu en hombros y espalda, con su costura
    yc=NY-1.55+.35*np.abs(P[:,0])*.5; dy=np.abs(P[:,1]-yc); can=P[:,1]>yc; col=np.where((can&~tr)[:,None],mix(col,hexc('#3d2416'),.42),col); hc,sc2=costura(dy,.055,P[:,0]*1.2); col=mix(col,hexc('#a88a5c'),.8*hc); col=col*(1-.45*np.exp(-(dy/.03)**2))[:,None]
    # quemado cerca del cuello: agujeros con filo encendido
    h=np.clip(1-np.linalg.norm((P-NC)*[.62,1.,.62],axis=1)/1.55,0,1); q=fbm(P,2.3,5,.62,31)+1.25*h-.55; car=sstep(-.15,.12,q); col=mix(col,hexc('#0a0706'),.85*car); lu=.62*np.exp(-((q-.16)/.035)**2)+.26*sstep(.10,.30,q)*(.5+.5*np.sin(fbm(P,7,2,.5,3)*9))
    return dict(color=np.clip(col,0,1)*(.36+.64*ao[:,None]),rough=np.clip(ro_+.25*car,0,1),metal=np.clip(lu,0,.7),height=lambda P,N:hcuero(P,0)*1.2-.018*np.exp(-((np.abs(P[:,1]-(NY-1.55+.35*np.abs(P[:,0])*.5)))/.03)**2))
if haz('chaleco'): c.tex('chaleco',cp,sh_chaleco,1280,q=82,qn=72,ao_scene=fullsc,ao=(24,1.6,4),eps=.011)
c.emit('chaleco',cp,cW,tex='tizon_chaleco',doble=1,lum=LUM)
hm=trimesh.Trimesh(XS,np.array([q for i in cf for q in (c.F[i][:3],[c.F[i][0],c.F[i][2],c.F[i][3]])]),process=False)
bm=trimesh.Trimesh(c.V,np.array([q for i in c.bodyF for q in (c.F[i][:3],[c.F[i][0],c.F[i][2],c.F[i][3]])]),process=False)
def piso(o,d,off=0.):
    """punto exterior de la ropa o de la piel en esa direccion"""
    a,b=rayo(hm,o,d),rayo(bm,o,d); d=np.array(d); p=max([q for q in(a,b) if q is not None],key=lambda q:(q-o)@d); return p+d*off
# ---------- cuello alto y roto, abierto al frente; por dentro lo alumbra la brasa
NU,NVc=72,9; A0=2.62; rn=np.random.default_rng(8); us=np.linspace(-1,1,NU+1); mella=np.interp(us,np.linspace(-1,1,25),np.r_[0,rn.random(23),0]); fino=np.interp(us,np.linspace(-1,1,73),rn.random(73))
def cu_pt(u,v,i,cap):
    a=np.pi+u*A0; d=np.array([np.sin(a),0,np.cos(a)]); f=np.clip((abs(u)-.55)/.45,0,1); y0=NY-.42-.62*f**1.3; o=NC*[0,0,1]+[0,y0,-.02]; r0=np.linalg.norm((piso(o,d)-o)) if (i,'r') not in CR0 else CR0[(i,'r')]; CR0[(i,'r')]=r0
    alto=1.62-.95*f**1.6-.42*mella[i]*(1-.3*f)-.10*fino[i]; ab=.46+.16*np.cos(u*2.4)+.10*np.sin(u*9); h=v*alto; r=min(r0,1.62)-.02+ab*(v**1.35)-.10*np.sin(v*3.14); q=o+d*r; q[1]+=h; q+=np.array([0,0,-.10*v*(1-abs(u))]); return q
CR0={}; ex=np.array([[cu_pt(us[i],j/NVc,i,0) for j in range(NVc+1)] for i in range(NU+1)]); 
Nn=np.cross(np.gradient(ex,axis=0),np.gradient(ex,axis=1)); Nn/=np.linalg.norm(Nn,axis=2,keepdims=True)+1e-9; oc=ex-NC; Nn*=np.sign((Nn[...,0]*oc[...,0]+Nn[...,2]*oc[...,2]).mean()); gr=.085*(1-.45*np.linspace(0,1,NVc+1)**2); inn=ex-Nn*gr[None,:,None]
def malla(G,uv0,uv1,inv):
    n,m=G.shape[:2]; UV=np.stack(np.meshgrid(np.linspace(0,1,n),np.linspace(uv0,uv1,m),indexing='ij'),-1); F=[]
    for i in range(n-1):
        for j in range(m-1): q=i*m+j; w=q+m; F+=[(q,w,q+1),(q+1,w,w+1)] if not inv else [(q,q+1,w),(q+1,w+1,w)]
    return G.reshape(-1,3),UV.reshape(-1,2),np.array(F,np.int32)
V1,U1,F1=malla(ex,.03,.47,0); s0=np.sign(np.einsum('ij,ij->i',np.cross(V1[F1[:,1]]-V1[F1[:,0]],V1[F1[:,2]]-V1[F1[:,0]]),Nn.reshape(-1,3)[F1[:,0]]).mean()); F1=F1 if s0>0 else F1[:,::-1]; V2,U2,F2=malla(inn,.97,.53,0); F2=F2 if s0<0 else F2[:,::-1]
tap=np.stack([ex[:,-1],(ex[:,-1]+inn[:,-1])/2+Nn[:,-1]*0+[0,.03,0],inn[:,-1]],1); V3,U3,F3=malla(tap,.47,.53,0); s3=np.sign((np.cross(V3[F3[:,1]]-V3[F3[:,0]],V3[F3[:,2]]-V3[F3[:,0]])[:,1]).mean()); F3=F3 if s3>0 else F3[:,::-1]
VV=np.vstack([V1,V2,V3]); UU=np.vstack([U1,U2,U3]); FF=np.vstack([F1,F2+len(V1),F3+len(V1)+len(V2)]); NNc=np.vstack([Nn.reshape(-1,3),-Nn.reshape(-1,3),vnormals(V3,F3)]); cu=Part(VV,NNc,UU*[.98,1]+[.01,0],np.ascontiguousarray(FF)); ALT=np.concatenate([np.tile(np.linspace(0,1,NVc+1),NU+1),np.tile(np.linspace(0,1,NVc+1),NU+1),np.ones(len(V3))]); LAD=np.concatenate([np.zeros(len(V1)),np.ones(len(V2)),np.full(len(V3),.5)])
def sh_cuello(P,N,ao,p):
    col,ro_,g=cuero(P,40); v=p.attr(ALT.astype(np.float32)); la=p.attr(LAD.astype(np.float32)); u=p.attr(cu.UV)[:,0]; dn=sstep(.55,.95,la); col=mix(col,hexc('#5a1d12')*(1+.5*fbm(P,3,3,.5,41)[:,None]),.80*dn); s_=u*17; hi,su=costura(1-v,.14,s_,.12); col=mix(col,hexc('#a88a5c'),.75*hi); col=col*(1-.3*su)[:,None]; q=fbm(P,3.1,5,.62,43)+1.35*v**2-.62; car=sstep(.05,.45,q); col=mix(col,hexc('#0a0706'),.9*car); filo=sstep(.90,.995,v)*np.clip(.45+1.6*fbm(P,2.4,3,.6,47),0,1); lu=.66*filo+.40*np.exp(-((q-.46)/.040)**2)*(v>.35)
    luz=dn*np.exp(-(v/.55)**2)*(.62+.6*fbm(P,2.0,3,.5,49)); lu=np.maximum(lu,.50*luz); return dict(color=np.clip(col,0,1)*(.45+.55*ao[:,None]),rough=np.clip(ro_+.2*car,0,1),metal=np.clip(lu,0,.72),height=lambda P,N:hcuero(P,40)*1.3)
if haz('cuello'): c.tex('cuello',cu,sh_cuello,768,q=84,qn=74,ao_scene=scene_of((VV,FF)),ao=(20,.9,3),eps=.010)
Wc=np.zeros((len(VV),len(c.bones))); Wc[:,BI['spine3']]=1; c.emit('cuello',cu,Wc,tex='tizon_cuello',doble=1,lum=LUM)
# ---------- faldones de la casaca: cuatro paños rotos con forro
def sheet(A,B,nu,nv,wave=0,sag=0,freq=3,fase=0,roto=.0,seed=1):
    A,B=np.array(A,float),np.array(B,float); u=np.linspace(0,1,nu+1); ta=np.linspace(0,1,len(A)); tb=np.linspace(0,1,len(B)); a=np.stack([np.interp(u,ta,A[:,k]) for k in range(3)],1); b=np.stack([np.interp(u,tb,B[:,k]) for k in range(3)],1); r=np.random.default_rng(seed); cort=1-roto*np.interp(u,np.linspace(0,1,nu//2+1),r.random(nu//2+1)**1.6); V=[];UV=[]
    for i in range(nu+1):
        d=(b[i]-a[i])*cort[i]; side=a[min(i+1,nu)]-a[max(i-1,0)]; nr=np.cross(side,d); nr/=np.linalg.norm(nr)+1e-9
        for j in range(nv+1): v=j/nv; V.append(a[i]+d*v+nr*(wave*np.sin(u[i]*6.283*freq+fase+v*1.5)*v**1.2+sag*np.sin(v*3.14))); UV.append((u[i],1-v))
    F=[]
    for i in range(nu):
        for j in range(nv): q=i*(nv+1)+j; w=q+nv+1; F+=[(q,w,q+1),(q+1,w,w+1)]
    V=np.array(V); F=np.array(F,np.int32); return V,vnormals(V,F),np.array(UV),F
yc_=PY+1.02; Vs=[];Ns=[];Us=[];Fs=[];Ws=[];oo=0; pan=0
def afuera(V,off,yb=-2.4):
    """empuja cada punto fuera de la cadera y del muslo"""
    o=np.stack([np.zeros(len(V)),V[:,1],np.full(len(V),.30)],1); d=V-o; r=np.linalg.norm(d,axis=1)+1e-9; d=d/r[:,None]; loc,ir,_=bm.ray.intersects_location(o+d*6,-d,multiple_hits=False); rb=np.zeros(len(V)); rb[ir]=np.linalg.norm(loc-o[ir],axis=1); k=sstep(yb-1.2,yb,V[:,1]); return V+d*(np.maximum(rb+off-r,0)*k)[:,None]
for m in(1,-1):
    for (a0,a1),L0,L1,sd in (((.50,1.16),3.9,5.6,0),((1.08,2.08),5.9,7.0,1),((2.00,3.06),7.0,7.7,2)):
        A=[piso(np.array([0,yc_,.35]),np.array([np.sin(m*a),0,np.cos(m*a)]),.05) for a in np.linspace(a0,a1,8)]; L_=np.linspace(L0,L1,8); B=[p+np.array([(p[0])*.34,-l,(p[2]-.3)*.45-.10*(a0>1.5)]) for p,l in zip(A,L_)]
        q=sheet(A,B,20 if sd else 14,15,wave=.15,sag=-.06,freq=1.6,fase=m+sd,roto=.24,seed=int(20+sd+5*(m>0)))
        out=q[0]-np.array([0,0,.35]); si=np.sign((q[1][:,0]*out[:,0]+q[1][:,2]*out[:,2]).mean()); q0=afuera(q[0],.30+.05*sd)
        for _ in range(2): G=q0.reshape(-1,16,3); G[1:-1]=G[1:-1]*.5+(G[2:]+G[:-2])*.25; G[:,1:-1]=G[:,1:-1]*.6+(G[:,2:]+G[:,:-2])*.2; q0=afuera(G.reshape(-1,3),.24+.05*sd)
        nq=vnormals(q0,q[3])
        for capa in (0,1):
            V=q0-(nq*si*.045 if capa else 0); Nq=nq*si*(-1 if capa else 1); Fq=q[3] if (si>0)!=(capa==1) else q[3][:,::-1]; h=np.clip((yc_-V[:,1])/7.6,0,1); th=BI['thighL' if m>0 else 'thighR']; W=np.zeros((len(V),len(c.bones))); W[:,th]=(.96*sstep(-.02,.16,h),.90*sstep(-.02,.24,h),.55*sstep(.05,.45,h))[sd]; W[:,BI['pelvis']]=1-W[:,th]
            Vs.append(V);Ns.append(Nq);Us.append(np.stack([q[2][:,0]*.155+.0055+pan/6,q[2][:,1]*.48+.01+.5*capa],1));Fs.append(Fq+oo);Ws.append(W);oo+=len(V)
        pan+=1
fal=Part(np.vstack(Vs),np.vstack(Ns),np.vstack(Us),np.ascontiguousarray(np.vstack(Fs)))
def sh_faldon(P,N,ao,p):
    uv=p.attr(p.UV); fo=(uv[:,1]>.5); u=np.clip(((uv[:,0]*6)%1-.033)/.93,0,1); v=np.clip(1-((uv[:,1]%.5)-.01)/.48,0,1); col,ro_,g=cuero(P,60); fr=mix(hexc('#5c1a12'),hexc('#2b0c0a'),np.clip(.45+fbm(P,1.8,4,.55,61),0,1)); col=np.where(fo[:,None],fr,col); e=np.minimum(u,1-u)*2.2; hi,su=costura(e,.15,P[:,1]); col=mix(col,hexc('#a88a5c'),.7*hi*(~fo)); col=col*(1-.3*su*(~fo))[:,None]; q=fbm(P,(2.1,1.2,2.1),5,.62,63)+1.2*v**3-.62; car=sstep(-.05,.35,q); col=mix(col,hexc('#0b0807'),.88*car); pol=sstep(.35,.9,v)*sstep(-.1,.4,fbm(P,1.4,4,.55,65)); col=mix(col,hexc('#5d5247'),.35*pol*(1-car)); lu=.58*np.exp(-((q-.42)/.035)**2)+.60*sstep(.965,1.,v)*np.clip(.35+1.8*fbm(P,2.2,3,.6,67),0,1)
    return dict(color=np.clip(col,0,1),rough=np.clip(np.where(fo,.88,ro_)+.2*car,0,1),metal=np.clip(lu,0,.68),height=lambda P,N:hcuero(P,60)*1.4+.030*fbm(P,(1.6,.4,1.6),3,.5,69))
if haz('faldon'): c.tex('faldon',fal,sh_faldon,1024,q=82,qn=66,eps=.012)
c.emit('faldon',fal,np.vstack(Ws),tex='tizon_faldon',doble=1,lum=LUM)
# ---------- cinturon con hebilla de herradura
def obj(name,s_,lo,hi,h,tri,W,colf,mat,M=np.eye(3),o=(0,0,0),**k):
    v,f_=s_.mesh(lo,hi,h); f_=orient(v,f_); v,f_=decimate(v,f_,tri); f_=orient(v,f_); N=s_.grad(v,.012); X=v@np.asarray(M).T+np.array(o); W=c.rigidW(len(v),W) if isinstance(W,str) else W(X); simple(c,name,X,f_ if np.linalg.det(M)>0 else f_[:,::-1].copy(),W,colf(v),N=N@np.asarray(M).T,mat=mat,**k); return X
FE=lambda v:np.c_[mix(hexc('#4d4845'),hexc('#6a3a20'),np.clip(sstep(-.05,.42,fbm(v,3,4,.6,8)),0,.85)),.42+.32*sstep(.0,.5,fbm(v,4,4,.6,5))]
FEC=lambda v:np.c_[mix(hexc('#77716b'),hexc('#5a3320'),np.clip(sstep(.05,.5,fbm(v,3,4,.6,8)),0,.75)),.34+.30*sstep(.0,.5,fbm(v,4,4,.6,5))]
def herradura(s,R,t,alt=1.,k=.0,cl=1,a0=.62):
    """herradura en el plano XY, abierta hacia abajo; t medio ancho"""
    A=np.linspace(-np.pi/2+a0,1.5*np.pi-a0,19); P_=[(R*np.cos(a)*.92,R*np.sin(a)*1.08*alt,0) for a in A]; s.tube(P_,[t*(1.25-.35*abs(i-9)/9) for i in range(19)],k)
    if cl:
        for i in (2,4,6,8,10,12,14,16): p=np.array(P_[i]); s.ell(p+[0,0,t*.95],t*.34,.01)
    return s
aa=np.linspace(-np.pi,np.pi,73)[:-1]; oc_=np.array([0,yc_-.02,.35]); an=[piso(oc_,np.array([np.sin(a),0,np.cos(a)]),.07) for a in aa]; an=np.array(an); 
for _ in range(3): an=(np.roll(an,1,0)+an*2+np.roll(an,-1,0))/4
s_=S(); 
for i in range(72):
    for y in (-.17,-.06,.06,.17): s_.cone(an[i]+[0,y,0],an[(i+1)%72]+[0,y,0],.085,.085,.05)
fr=an[np.argmax(an[:,2]*(np.abs(an[:,0])<.4))]; LE=lambda v:np.c_[cuero(v,80,('#20140d','#4a2d1b'),'#8a5f3a')[0]*(1-.35*np.exp(-((np.abs(v[:,1]-an[0][1])-.19)/.03)**2))[:,None],np.full(len(v),.55)]
wcin=lambda X:(lambda w:w/w.sum(1,keepdims=True))(np.stack([sstep(PY+.7,PY+1.5,X[:,1])*(1 if b=='spine1' else 0)+(1-sstep(PY+.7,PY+1.5,X[:,1]))*(1 if b=='pelvis' else 0) for b in c.bones],1)+1e-9)
obj('cinto',s_,an.min(0)-.4,an.max(0)+.4,.040,1700,wcin,LE,'hueso')
s_=S(); herradura(s_,.40,.085); s_.cone((-.44,.02,-.03),(.44,.02,-.03),.05,.05,.01); X=obj('hebilla',s_,(-.62,-.62,-.2),(.62,.68,.25),.018,900,lambda X:wcin(X),FEC,'hierro',o=fr+[0,-.02,.10])
# ---------- calzon de montar metido en las botas
sp,sW,_=shorts(c,PY+1.0,-2.75,off=(.12,.30),folds=.075,lap=13)
sp.V=(sp.V-sp.N*(.27*sstep(-.7,-1.75,sp.V[:,1]))[:,None]).astype(np.float32)
def sh_cal(P,N,ao,p):
    n_=fbm(P,1.4,5,.55,4); n2=fbm(P,7,3,.55,5); col=mix(hexc('#6f6454'),hexc('#9a8d76'),np.clip(.45+1.1*n_,0,1)); col=mix(col,hexc('#4a3c2e'),.75*sstep(.05,.5,fbm(P,1.1,4,.6,9)+.35*sstep(1.,-2.6,P[:,1])-.05)); a=np.arctan2(P[:,2],np.abs(P[:,0])-1.4); st=np.abs(a)<.045; col=np.where(st[:,None],col*.45,col); re=(np.abs(np.arctan2(P[:,2]-.1,-(np.abs(P[:,0])-1.7)))<.95)&(P[:,1]<2.6); col=np.where(re[:,None],mix(cuero(P,90,('#2a1b12','#4d3322'))[0],col,.12),col); tej=.97+.03*fbm(P,14,2,.5,95); q=fbm(P,2.6,5,.62,91)-.36; car=sstep(-.12,.10,q); col=mix(col*tej[:,None],hexc('#0e0a08'),.85*car); return dict(color=np.clip(col,0,1)*(.34+.66*ao[:,None]),rough=np.where(re,.60,.90),metal=np.clip(.55*np.exp(-((q-.12)/.030)**2),0,.6),height=lambda P,N:.030*fbm(P,(2.6,.9,2.6),4,.55,7)+.0030*fbm(P,20,2,.5,96)+.020*ridged(P,(1.5,2.6,1.5),3,.5,8))
if haz('calzon'): c.tex('calzon',sp,sh_cal,1024,qn=78,ao_scene=fullsc,ao=(24,1.4,4),eps=.013)
c.emit('calzon',sp,sW,tex='tizon_calzon',doble=1,lum=LUM)
# ---------- botas altas (izquierda; la otra es su espejo)
def bota():
    s=S(); s.tube([(2.06,-2.05,.02),(2.13,-2.7,-.02),(2.24,-3.6,-.05),(2.34,-4.6,-.06),(2.44,-5.6,-.09),(2.53,-6.5,-.10),(2.55,-7.1,-.02)],[.98,.98,.95,.86,.70,.60,.60],.12)
    s.cone((2.55,-7.32,-.24),(2.58,-7.42,.75),.60,.60,.22); s.cone((2.58,-7.45,.7),(2.63,-7.62,1.75),.58,.55,.25); s.ell((2.65,-7.72,2.18),(.60,.42,.82),.22); s.cone((2.55,-6.9,-.05),(2.60,-7.35,1.0),.55,.45,.3)
    s.plane((0,-1.,0),7.93,.05)                                             # aplana abajo
    s.push(); s.cone((2.60,-8.02,-.30),(2.64,-8.02,2.45),.64,.70,0); s.ell((2.62,-8.02,1.0),(.60,.3,1.6),.2); s.plane((0,1.,0),-7.90,.02); s.plane((0,-1.,0),8.085,.02); s.pop('u',.015)
    s.push(); s.cyl((2.57,-8.03,-.30),.60,.19,.03,0); s.pop('u',.015)
    s.cone((2.03,-1.62,.05),(2.10,-2.35,.02),1.26,1.06,.05); s.tor((2.03,-1.66,.05),1.22,.075,.03)     # vuelta de la bota
    s.cone((2.00,-1.2,.06),(2.10,-2.5,.02),1.12,.93,.03,'s')
    for y,x,z,r in((-3.05,2.18,-.03,1.00),(-6.72,2.545,-.06,.655)): s.tor((x,y,z),r-.02,.085,.02)
    return s
sb=bota(); V,F=sb.mesh((.55,-8.35,-1.45),(3.75,-1.35,3.25),.052); V,F=keep_largest(V,F,.02); F=orient(V,F); v2,n2,uv,idx=gear.finish(sb,V,F,3500,1024,pad=4); bo=Part(v2,n2,uv,idx,sb,e=.012,projd=.10)
def sh_bota(P,N,ao,p):
    col,ro_,g=cuero(P,100,('#1c1410','#452f1f'),'#8a6040'); sue=P[:,1]<-7.90; col=np.where(sue[:,None],mix(hexc('#1a1411'),hexc('#3c2f25'),np.clip(.5+fbm(P,3,4,.6,101),0,1)),col); vu=(P[:,1]>-2.42)&(sb.ev(P)>-1); col=np.where((P[:,1]>-2.30)[:,None],mix(col,hexc('#4a2c1a'),.65),col); cin=np.minimum(np.abs(P[:,1]+3.05),np.abs(P[:,1]+6.72))<.10; col=np.where(cin[:,None],mix(col,hexc('#5a3a22'),.7),col); lod=sstep(-7.05,-8.0,P[:,1]+.9*fbm(P,2.2,4,.6,102)); col=mix(col,mix(hexc('#54483a'),hexc('#2e261f'),np.clip(.5+fbm(P,4,4,.6,103),0,1)),.70*lod); a=np.arctan2(P[:,2]+.02,P[:,0]-2.3); hi,su=costura(np.abs(wrapa(a-0.0))*.95,.05,P[:,1]); k_=(P[:,1]<-2.4)&(P[:,1]>-6.9); col=mix(col,hexc('#9a7a4c'),.65*hi*k_); return dict(color=np.clip(col,0,1)*(.34+.66*ao[:,None]),rough=np.clip(np.where(sue,.92,ro_)+.25*lod,0,1),metal=0.,height=lambda P,N:hcuero(P,100)*1.3+.045*np.sin(P[:,1]*7.5+2.2*fbm(P,1.2,3,.5,104)*2)*np.exp(-((P[:,1]+6.55)/.75)**2)-.020*np.exp(-(np.abs(wrapa(np.arctan2(P[:,2]+.02,P[:,0]-2.3)))*.95/.03)**2)*(P[:,1]<-2.4)*(P[:,1]>-6.9))
wrapa=lambda a:(a+np.pi)%(2*np.pi)-np.pi
if haz('bota'): c.tex('bota',bo,sh_bota,768,q=84,qn=76,ao_scene=scene_of((bo.V,bo.F)),ao=(24,1.2,3),eps=.013)
def Wbota(V,q):
    W=np.zeros((len(V),len(c.bones))); f_=sstep(-6.55,-7.35,V[:,1]); to=sstep(1.35,2.05,V[:,2])*f_; W[:,BI['toe'+q]]=to; W[:,BI['foot'+q]]=f_-to; W[:,BI['calf'+q]]=1-f_; return W
for m,q in((1,'L'),(-1,'R')): c.emit('bota'+q,Part(bo.V*[m,1,1],bo.N*[m,1,1],bo.UV,bo.F if m>0 else np.ascontiguousarray(bo.F[:,::-1])),Wbota(bo.V,q),tex='tizon_bota',mat='bota')
# espuelas y hebillas de las botas
s_=S(); s_.tube([(2.02,-7.18,.30),(1.98,-7.20,-.20),(2.18,-7.20,-.68),(2.56,-7.20,-.88),(2.94,-7.20,-.68),(3.14,-7.20,-.20),(3.10,-7.18,.30)],.058,.02); s_.cone((2.56,-7.20,-.86),(2.56,-7.06,-1.32),.062,.050,.02); s_.cyl((2.56,-7.04,-1.40),.06,.05,.01,.0,R=rot(0,0,90))
for i in range(8): a=i*.7854; d=np.array([0,np.sin(a),np.cos(a)]); s_.cone(np.array([2.56,-7.04,-1.42]),np.array([2.56,-7.04,-1.42])+d*.24,.050,.012,.01)
s_.box((2.30,-3.05,.98),(.13,.12,.035),.02,.0,R=rot(0,6,0)); s_.box((2.62,-6.72,.60),(.11,.11,.035),.02,.0)
for m,q in((1,'L'),(-1,'R')): obj('espuela'+q,s_,(1.7,-7.45,-1.8),(3.4,-2.8,1.25),.024,900,lambda X,m=m,q=q:Wbota(X*[m,1,1],q),FEC,'hierro',M=np.diag([m,1.,1.]))
# ---------- guantes de cuero con herradura en la cara de pegar
def sh_guante(P,N,ao,p):
    col,ro_,g=cuero(P,120,('#2a1009','#571f10'),'#8f5030'); st=np.abs(P[:,1]+.32)<.235; cu_=P[:,1]<-.72; col=np.where((st|cu_)[:,None],mix(cuero(P,130)[0],hexc('#1b1410'),.35),col); q=fbm(P,2.2,5,.62,131)+.30*sstep(.9,2.1,P[:,1])-.38; col=mix(col,hexc('#0d0908'),.8*sstep(-.10,.15,q)); return dict(color=np.clip(col,0,1)*(.36+.64*ao[:,None]),rough=np.clip(ro_+.1,0,1),metal=0.,height=lambda P,N:gear.glove_height(P,N)+hcuero(P,120)*.6)
if haz('guante'): c.gloves(sh_guante,scale=1.17,offs=-.02,res=768)
else:
    _t=c.tex; c.tex=lambda *a,**k:'tizon_guante'; c.gloves(sh_guante,scale=1.17,offs=-.02); c.tex=_t
s_=S(); GS=gear.glove_sdf(1); H_=[]
for i,a in enumerate(np.linspace(-np.pi/2+.60,1.5*np.pi-.60,21)):
    x,z=.47*np.cos(a),.02+.44*np.sin(a); o=np.array([x,.9,z]); y=.9
    for _ in range(60):
        d=GS.ev(np.array([[x,y,z]],np.float32))[0]; y+=max(.004,-d*.7) if d<0 else 0
        if d>=0: break
    H_.append((x,y+.035,z))
H_=np.array(H_); H_[:,1]=np.convolve(np.r_[H_[:3,1][::-1],H_[:,1],H_[-3:,1][::-1]],np.ones(7)/7,'valid'); s_.tube(H_,[.105*(1.2-.3*abs(i-10)/10) for i in range(21)],.0)
for i in(2,5,8,12,15,18): s_.ell(H_[i]+[0,.085,0],.036,.008)
v,f_=s_.mesh((-.75,.9,-.65),(.75,2.75,.72),.020); f_=orient(v,f_); v,f_=decimate(v,f_,850); f_=orient(v,f_); nh=s_.grad(v,.012)
for q in 'LR': M_,o_,sc__,m_=c.gm[q]; X=c.gl(q,v); Nh=(nh*[m_,1,1])@M_.T; simple(c,'herradura'+q,X,f_ if m_>0 else np.ascontiguousarray(f_[:,::-1]),c.rigidW(len(v),'hand'+q),FEC(v),N=Nh,mat='hierro')

# ---------- hombrera de hierro en su derecha, con correa que cruza el pecho
U_=J['uarmR']; s_=S(); O_=np.array([0,0,0.])
for i,(y,rx,ry,rz) in enumerate(((.10,1.34,1.10,1.36),(-.42,1.42,1.02,1.42),(-.92,1.46,.94,1.44))):
    s_.push(); s_.ell((0,y,0),(rx,ry,rz),0); s_.ell((.10,y-.06,0),(rx-.12,ry-.10,rz-.12),.02,'s'); s_.plane((0,-1.,0),-(y+.02-.10*i)-.0,.02); s_.plane((1.,0,0),.62,.03); s_.pop('u' if i else 'u',.0)
for a in np.linspace(-1.9,1.9,9):
    d=np.array([-np.cos(a*.62),0,np.sin(a*.62)]); s_.ell(np.array([0,.20,0])+d*[1.33,0,1.35],.060,.01)
MH=rot(0,0,-24); oh=U_+np.array([-.10,-.05,-.03]); v,f_=s_.mesh((-1.75,-1.05,-1.75),(.80,1.45,1.75),.038); f_=orient(v,f_); v,f_=keep_largest(v,f_,.05); v,f_=decimate(v,f_,2300); f_=orient(v,f_); N=s_.grad(v,.015); X=v@MH.T+oh; W=np.zeros((len(v),len(c.bones))); W[:,BI['clavR']]=.48; W[:,BI['uarmR']]=.52
rib=np.exp(-((np.minimum(np.abs(v[:,1]-.02+.10),np.minimum(np.abs(v[:,1]+.44),np.abs(v[:,1]+.84)))-.02)/.05)**2); HI=FE(v); HI[:,:3]=mix(HI[:,:3],hexc('#8d857c'),.55*rib); simple(c,'hombrera',X,f_,W,HI,N=N@MH.T,mat='hierro')
