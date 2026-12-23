import numpy as np, body, gear, trimesh, sys, mh, hair
from char import *
t=body.macro(mus='averagemuscle',wt='averageweight',h=1.05,ideal=.9); t.update({'torso/torso-vshape-incr':.7,'torso/measure-shoulder-dist-incr':.8})
def sculpt(V,N,s): s.eye=V[mh.groups()['helper-l-eye']].mean(0).copy(); return V
c=Char('umbra',t,sculpt); J=c.J; EY=c.eye; NY=J['neck'][1]; PY=J['pelvis'][1]; fullsc=c.scene(); print({k:np.round(J[k],2) for k in ('head','neck','spine3','pelvis')},EY)
# cuerpo de sombra (malla sin textura; el humo lo pone el material)
bf=c.faces(lambda P,W: W[[BI['handL'],BI['handR']]].sum()<.55); bp_,bW,_=c.sub(bf,None)
def smooth_body(p): return p
c.pk.part('sombra',c.m(bp_.V-bp_.N*.03),bp_.N,None,bp_.F,bW,mat='sombra')
SIL,VIO,VEL,IVO,GOL=[hexc(x) for x in ('#b9b4c8','#5a3a8c','#14101d','#ece6da','#d3a13c')]
# casaca de director: torso y brazos, abierta en V
def open_(P): return P[2]>.25 and abs(P[0])<(.30+.30*np.clip((P[1]-(PY+1.2))/(NY-PY-1.2),0,1)+.55*np.clip((PY+2.0-P[1])/1.6,0,1))
cf=c.faces(lambda P,W: P[1]>PY+.55 and P[1]<NY+.45 and W[[BI['handL'],BI['handR']]].sum()<.25 and W[BI['head']]<.3 and not open_(P)); cp,cW=shell_part(c,cf,.115,5,body_uv)
def filig(P,f=1.0):
    """bordado de volutas propio"""
    n=np.stack([fbm(P,.9,2,.5,60+i) for i in range(3)],1); Q=P+n*.6; v=np.sin(Q[:,0]*5.2*f+2.1*np.sin(Q[:,1]*2.3*f))+np.sin(Q[:,1]*4.8*f+1.9*np.sin(Q[:,2]*2.9*f+Q[:,0]*2)); return sstep(.13,.04,np.abs(v))
from scipy.spatial import cKDTree
from collections import Counter
def bnd(fi): e=Counter(tuple(sorted(x)) for f in [c.F[i] for i in fi] for x in zip(f,f[1:]+f[:1])); return np.array(sorted({v for k,q in e.items() if q==1 for v in k}))
bv=bnd(cf); XS=shell(c,cf,.115,5)[0]; Kt=cKDTree(XS[bv]); _ot=cp.texels
def tx(*a,**k): r=_ot(*a,**k); cp.edge=Kt.query(cp.P)[0]; return r
cp.texels=tx
def coat(P,N,ao,p,edge=None):
    n=fbm(P,2.0,4,.55,3); col=mix(VEL,hexc('#2c2340'),np.clip(.45+n*1.1,0,1)); f_=filig(P); z=sstep(.75,.35,edge)+.55*sstep(NY-1.6,NY-.6,P[:,1]); em=np.clip(f_*z,0,1); col=mix(col,SIL,.85*em); tr=edge<.10; col=np.where(tr[:,None],mix(GOL,hexc('#6b4a18'),np.clip(.4+n,0,1)),col); wear=sstep(.15,.5,fbm(P,3.2,4,.6,9)); col=mix(col,hexc('#0a070f'),.6*wear*(~tr))
    return dict(color=np.clip(col,0,1)*(.35+.65*ao[:,None]),rough=np.where(tr,.3,np.where(em>.4,.35,.78)),metal=np.where(tr,1.,.85*em),height=lambda P,N:.014*filig(P)+.018*fbm(P,(4,1.2,4),3,.5,7)+.004*fbm(P,20,2,.5,8))
n=c.tex('casaca',cp,lambda P,N,ao,p:coat(P,N,ao,p,p.edge),1536,q=82,qn=80,ao_scene=fullsc,ao=(24,1.6,4),eps=.012); c.emit('casaca',cp,cW,tex=n,doble=1)
# solapas, faldones, chorrera
def sheet(A,B,nu,nv,wave=0,sag=0,freq=3,taper=None):
    """superficie reglada entre dos polilineas con ondas"""
    A,B=np.array(A,float),np.array(B,float); ta=np.linspace(0,1,len(A)); u=np.linspace(0,1,nu+1); a=np.stack([np.interp(u,ta,A[:,k]) for k in range(3)],1); tb=np.linspace(0,1,len(B)); b=np.stack([np.interp(u,tb,B[:,k]) for k in range(3)],1); V=[];UV=[]
    for i in range(nu+1):
        d=b[i]-a[i]; side=a[min(i+1,nu)]-a[max(i-1,0)]; nr=np.cross(side,d); nr/=np.linalg.norm(nr)+1e-9
        for j in range(nv+1): v=j/nv; V.append(a[i]+d*v+nr*(wave*np.sin(u[i]*6.283*freq+v*1.5)*v+sag*np.sin(v*3.14))); UV.append((u[i],1-v))
    F=[]
    for i in range(nu):
        for j in range(nv): q=i*(nv+1)+j; w=q+nv+1; F+=[(q,w,q+1),(q+1,w,w+1)]
    V=np.array(V); F=np.array(F,np.int32); return V,vnormals(V,F),np.array(UV),F
def ring(y,a0,a1,n,off,z0=.1):
    o=[]
    hm=trimesh.Trimesh(XS,np.array([q for i in cf for q in (c.F[i][:3],[c.F[i][0],c.F[i][2],c.F[i][3]])]),process=False)
    for a in np.linspace(a0,a1,n):
        d=np.array([np.sin(a),0,np.cos(a)]); loc,_,_=hm.ray.intersects_location([np.array([0,y,z0])+d*4],[-d]); p=loc[np.argmax((loc-[0,y,z0])@d)] if len(loc) else np.array([0,y,z0])+d*1.6; o.append(p+d*off)
    return o
Vs=[];Ns=[];Us=[];Fs=[];Ws=[];o=0
def addp(q,W): 
    global o
    v,n_,uv,f_=q; Vs.append(v);Ns.append(n_);Us.append(uv);Fs.append(f_+o);Ws.append(W);o+=len(v)
for m in(1,-1):
    A=ring(PY+.75,m*1.45,m*3.05,9,.03); L_=np.linspace(4.2,7.4,9); B=[p*np.array([1.15,1,1.25])+np.array([m*.25,-l,-.35-.12*l]) for p,l in zip(A,L_)]; q=sheet(A,B,20,14,wave=.16,sag=-.12,freq=2.5); W=np.zeros((len(q[0]),len(c.bones))); h=np.clip((PY+.75-q[0][:,1])/7.4,0,1); th=BI['thighL' if m>0 else 'thighR']; W[:,th]=.55*sstep(.05,.6,h); W[:,BI['pelvis']]=1-W[:,th]; addp(q,W)
fal=Part(np.vstack(Vs),np.vstack(Ns),np.vstack([u*[.49,1]+[.5*i,0] for i,u in enumerate(Us)]),np.vstack(Fs))
def shf(P,N,ao,p):
    uv=p.attr(p.UV); u=(uv[:,0]*2)%1/.98; v=1-uv[:,1]; e=np.minimum(np.minimum(u,1-u)*1.8,(1-v)*2.5); return coat(P,N,ao,p,e*1.4)
n=c.tex('faldon',fal,shf,1024,q=82,qn=80,ao_scene=None,eps=.012); c.emit('faldon',fal,np.vstack(Ws),tex=n,doble=1)
# mascaras de porcelana con grietas de oro
MC=np.array([0,EY[1]-.28,EY[2]-.30])
def mask(kind):
    s=S(); s.ell((0,0,0),(.86,1.14,.66),0); s.ell((0,-.52,.12),(.52,.56,.52),.25)
    for m in(1,-1): s.ell((m*.42,-.12,.42),(.24,.20,.20),.18); s.cone((m*.12,.36,.60),(m*.58,(.50 if kind else .30),.36),.085,.06,.14)
    s.cone((0,.24,.62),(0,-.20,.80),.075,.105,.12); s.ell((0,-.24,.78),(.13,.085,.10),.08); s.ell((0,-1.02,.34),(.20,.16,.20),.14)
    y=-.60; up=1 if kind else -1; xs_=np.linspace(-1,1,9); lip=[(x*.40,y+up*(.16*x*x-.05),.60-.20*x*x) for x in xs_]; s.tube(lip,.085,.08)
    s.push(); s.ell((0,0,-.10),(.78,1.06,.64),0); s.ell((0,-.52,.0),(.46,.52,.50),.25); s.pop('s',.02)
    s.plane((0,0,-1.),.02)
    for m in(1,-1):
        c_=[(m*(.36+.20*x),.12+(.11*(1-x*x)*(1 if kind else -1)*.6)+(.0 if kind else .05)+m*0+(.06*x if kind else -.10*x),.60-.10*(x+1)) for x in np.linspace(-1,1,7)]; s.push(); s.tube(c_,[.030,.055,.072,.080,.072,.050,.022],0); s.tube([p+np.array([0,0,.35]) for p in map(np.array,c_)],[.030,.055,.072,.080,.072,.050,.022],0.0); s.tube([p-np.array([0,0,.35]) for p in map(np.array,c_)],[.030,.055,.072,.080,.072,.050,.022],0.0); s.pop('s',.02)
    mo=[(x*.36,y+up*(.17*x*x-.05),.72-.18*x*x) for x in xs_]; w_=[.008+.050*(1-x*x)*(1.0 if kind else .6) for x in xs_]; s.push(); s.tube(mo,w_,0); s.tube([np.array(p)-[0,0,.25] for p in mo],w_,0); s.pop('s',.015); return s
def shm(kind):
    def f_(P,N,ao,p):
        a,b,i=worley(P+(3 if kind else 9),1.45,17,1.); cr=sstep(.045,.015,b-a)*(sstep(-.1,.25,fbm(P,1.1,2,.5,5))); col=mix(hexc('#f2ece2'),hexc('#cfc4b8'),np.clip(.35+fbm(P,1.6,4,.5,2),0,1)); 
        for m in(1,-1):
            ex=P-np.array([m*.36,.12,.5]); d=np.hypot(ex[:,0],ex[:,1]*1.6); col=mix(col,VIO*.7,.85*np.exp(-((d-.20)/.10)**2)*(P[:,2]>.1)); 
            tear=np.exp(-((P[:,0]-m*.37)/.035)**2)*sstep(.0,-.12,P[:,1])*sstep(-.75 if kind else -1.0,-.45,P[:,1]); col=mix(col,(GOL if kind else hexc('#1c1030')),.9*tear)
        lip=np.exp(-(((P[:,1]+.60-(1 if kind else -1)*(.16*(P[:,0]/.4)**2-.05))/.085)**2))*(np.abs(P[:,0])<.42)*(P[:,2]>.25); col=mix(col,(hexc('#8c1f3f') if kind else hexc('#2a1a4a')),.85*lip); di=(np.abs(np.abs(P[:,0])+np.abs((P[:,1]-.72)*.8)-.16)<.035)&(P[:,2]>.0); col=np.where(di[:,None],GOL,col); back=(N[:,2]<-.2)|(p.sdfin); col=np.where(back[:,None],hexc('#120d1a'),col); col=mix(col,GOL,cr*(~back)); g=np.clip(cr+di,0,1)*(~back)
        return dict(color=col*(.55+.45*ao[:,None]),rough=np.where(g>.5,.22,.16),metal=g,height=lambda P,N:.012*sstep(.05,.02,worley(P+(3 if kind else 9),1.45,17,1.)[1]-worley(P+(3 if kind else 9),1.45,17,1.)[0]))
    return f_
for kind,nm in ((1,'risa'),(0,'llanto')):
    sd=mask(kind); V,F=sd.mesh((-1.1,-1.35,-.2),(1.1,1.35,1.1),.020); V,F=keep_largest(V,F); F=orient(V,F); v,n_,uv,f_=gear.finish(sd,V,F,5200,1024,pad=3); p=Part(v,n_,uv,f_,sd,e=.006,projd=.05); ot=p.texels
    inn=S().ell((0,0,-.10),(.80,1.08,.66),0)
    def tx2(*a,ot=ot,p=p,**k): r=ot(*a,**k); p.sdfin=(inn.ev(p.P)<.012); return r
    p.texels=tx2; n=c.tex(nm,p,shm(kind),1024,q=88,qn=86,ao_scene=scene_of((v,f_)),ao=(24,.5,2),eps=.006); c.emit('mascara_'+nm,Part(v+MC+[0,0,.12],n_,uv,f_),c.rigidW(len(v),'head'),tex=n,doble=1)
for m,q in((1,'L'),(-1,'R')):
    e=trimesh.creation.icosphere(2,1.); v=np.array(e.vertices); simple(c,'ojo'+q,v*[.24,.14,.05]+MC+np.array([m*.36,.13,.50]),np.array(e.faces),c.rigidW(len(v),'head'),np.c_[mix(hexc('#5a18c8'),hexc('#f0d8ff'),sstep(.75,.0,np.hypot(v[:,0],v[:,1]))),np.full(len(v),.2)],mat='brillo',glow=3.2,ojo=1)
# cabellera de sombra: mechones hacia arriba
hf=c.faces(lambda P,W: W[BI['head']]>.7 and P[1]>EY[1]-.2 and (P[2]<.55 or P[1]>EY[1]+.75)); p,W,_=c.sub(hf,None); F_,bc=hair.sample_surface(p.V,p.F,230,None,4); g=lambda A_:(A_[F_]*bc[:,:,None]).sum(1); P,N=g(p.V),g(p.N); r=np.random.default_rng(2); D=np.array([0,1.,-.55])+N*np.array([.5,.1,.3]); Lg=1.3+1.5*r.random(230)*np.clip(1.2-np.abs(P[:,0]),.4,1); V,NN,UV,F,R=hair.cards(P-N*.05,N,D,Lg,.42*(.7+.6*r.random(230)),lift=.55,seg=6,seed=6,curl=.35,droop=-.25); h=1-UV[:,1]; col=np.c_[mix(hexc('#120a1e'),hexc('#7c4fd0'),h**1.6),np.ones(len(V))]; c.pk.part('melena',c.m(V),NN,UV,F,c.rigidW(len(V),'head'),col=col,mat='mechon',tex='mechon_largo')
# chorrera y broche
q=[];A=[(x,NY-.35,1.35-.25*x*x) for x in np.linspace(-.36,.36,5)]
fV=[];fF=[];fC=[];k=0
for i in range(5):
    y=NY-.30-.52*i; w=.34+.10*i; hm2=c.V[:13380]; z=hm2[(np.abs(hm2[:,0])<.4)&(np.abs(hm2[:,1]-y)<.3)][:,2].max()+.14; A=[(x*w,y,z-.18*x*x) for x in np.linspace(-1,1,7)]; B=[(x*w*1.35,y-.62,z+.16-.15*x*x) for x in np.linspace(-1,1,7)]; v,n_,uv,f_=sheet(A,B,24,5,wave=.13,freq=4); fV.append(v);fF.append(f_+k);k+=len(v);fC.append(np.c_[np.tile(IVO,(len(v),1))*(.55+.45*uv[:,1:2]*0+.45*(1-uv[:,1:2])),np.full(len(v),.75)])
v=np.vstack(fV); simple(c,'chorrera',v,np.vstack(fF),nearW(c,v),np.vstack(fC),mat='tela',doble=1)
e=trimesh.creation.icosphere(2,1.); v=np.array(e.vertices)*[.17,.21,.10]+[0,NY-.22,fV[0][:,2].max()-.02]; simple(c,'broche',v,np.array(e.faces),nearW(c,v),np.r_[hexc('#8a3cff'),.05],mat='brillo',glow=1.2)
# pantalon corto
sp,sW,_=shorts(c,PY+.95,PY-4.0,off=(.14,.40),folds=.05)
def shk(P,N,ao,p):
    n_=fbm(P,1.6,4,.55,4); a=np.arctan2(P[:,2],np.abs(P[:,0])-1.1); band=P[:,1]>PY+.45; st=np.abs(a)<.34; f_=filig(P,1.2); col=mix(hexc('#1c1430'),hexc('#3c2a66'),np.clip(.5+n_,0,1)); col=np.where((st&~band)[:,None],mix(VEL,SIL,f_),col); col=np.where(band[:,None],GOL,col); return dict(color=col*(.35+.65*ao[:,None]),rough=np.where(band,.3,.40),metal=np.where(band,1.,np.where(st,.8*f_,0)),height=lambda P,N:.020*fbm(P,(3,.8,3),3,.5,7)+.03*(P[:,1]>PY+.45))
n=c.tex('calzon',sp,shk,1024,ao_scene=fullsc,ao=(24,1.5,4),eps=.015); c.emit('calzon',sp,sW,tex=n,doble=1)
def shg(P,N,ao,p):
    n_=fbm(P,2.2,4,.55,6); a,b,i=worley(P+4,1.25,17,1.); cr=sstep(.055,.02,b-a)*(P[:,1]>.0)*sstep(-.15,.2,fbm(P,1.1,2,.5,5)); st=np.abs(P[:,1]+.32)<.235; cu=P[:,1]<-.72; col=mix(hexc('#efe8dc'),hexc('#bfb3aa'),np.clip(.4+n_,0,1)); col=np.where((st|cu)[:,None],np.where(cu[:,None],GOL,mix(VIO*.5,SIL,filig(P,1.6))),col); col=mix(col,GOL,cr); me=np.clip(cr+cu,0,1); return dict(color=col*(.40+.60*ao[:,None]),rough=np.where(me>.5,.25,.30),metal=me,height=lambda P,N:gear.glove_height(P,N,crease=.7)+.014*sstep(.055,.02,(lambda w:w[1]-w[0])(worley(P+4,1.25,17,1.)))*(P[:,1]>0))
c.gloves(shg,scale=1.10,offs=-.02)
c.save(alto=2.12,cabeza=[float(x) for x in c.m(MC+[0,.1,.3])])
