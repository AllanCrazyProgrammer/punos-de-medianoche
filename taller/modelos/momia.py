import numpy as np, body, gear, trimesh, sys, mh
from char import *
E2='expression/units/caucasian/'
t=body.macro(age='old',mus='averagemuscle',wt='minweight',h=.55,ideal=.4); ko='macrodetails/universal-male-old-'; t[ko+'averagemuscle-minweight']=.35; t[ko+'maxmuscle-minweight']=.75
t.update({'torso/torso-vshape-incr':.7,'torso/measure-shoulder-dist-incr':.7,'stomach/stomach-tone-incr':.6,'head/head-fat-decr':1.,'neck/neck-double-decr':.6,'forehead/forehead-temple-decr':1.,'nose/nose-volume-decr':1.,'nose/nose-point-up':.6,'nose/nose-scale-depth-decr':.5,'mouth/mouth-upperlip-volume-decr':1.2,'mouth/mouth-lowerlip-volume-decr':1.2,E2+'mouth-open':.30,E2+'mouth-upward-retraction':.9,E2+'mouth-depression-retraction':.9,E2+'eyebrows-left-down':.8,E2+'eyebrows-right-down':.8,E2+'eye-left-opened-up':.8,E2+'eye-right-opened-up':.8})
import os
t={k:w for k,w in t.items() if os.path.exists(mh.D+'targets/'+k+'.target.gz')}
for k,w in {'cheek/cheek-volume-decr':1.5,'cheek/cheek-inner-decr':1.4,'cheek/cheek-bones-incr':1.1,'eyes/eye-bag-decr':.8,'eyes/eye-push1-in':1.,'eyes/eye-push2-in':1.,'arms/lowerarm-scale-vert-incr':.6,'hands/hand-scale-incr':.3}.items(): t.update(mh.both(k,w))
def sculpt(V,N,s):
    g=lambda c,r:np.exp(-(((V-np.array(c))/np.array(r))**2).sum(1)); eL=V[mh.groups()['helper-l-eye']].mean(0); H=np.zeros(len(V)); H[:13380]=1
    s.eye=eL.copy(); Z=np.array([0,0,1.])
    for m in (1,-1):
        e=eL*[m,1,1]; V=V-Z*(H*.20*g(e+[0,-.02,.10],(.26,.17,.40)))[:,None]-Z*(H*.13*g(e+[m*.10,-.62,.0],(.22,.30,.5)))[:,None]; V=V+N*(H*.05*g(e+[m*.12,.24,.1],(.30,.08,.3)))[:,None]
        for k in range(5):  # costillas
            y=s.J['spine3'][1]+1.55-.42*k; a=(H*.055*np.exp(-((V[:,1]-y+.22*np.abs(V[:,0])-.10*V[:,2])/.085)**2)*sstep(.35,.9,np.abs(V[:,0]))*sstep(9.2,8.6,V[:,1])*(np.abs(V[:,0])<2.0)*s.W[:,[BI['spine1'],BI['spine2'],BI['spine3']]].sum(1)); V=V+N*a[:,None]*.5
    return V
c=Char('momia',t,sculpt); J=c.J; EY=c.eye; print({k:np.round(J[k],2) for k in ('head','neck','spine3','pelvis','handL')},'ojo',EY)
SK1,SK2,SK3=[hexc(x) for x in ('#2e1f16','#5c4230','#8a6a4a')]; LI=[hexc(x) for x in ('#c9b68e','#b39c72','#d8c9a6','#9c865f','#a8895a')]
GOLD=hexc('#d9a441'); LAP=hexc('#153a78'); TURQ=hexc('#2a9d8f'); CARN=hexc('#a03a20')
def axisfield(P,W):
    """eje dominante por hueso, origen y t"""
    b=np.argmax(W,1); A=np.zeros_like(P); O=np.zeros_like(P)
    for n,i in BI.items():
        k=b==i
        if not k.any(): continue
        if n[:4] in('uarm','farm','thig','calf','foot'): a=c.T[n]-J[n]; o=J[n]
        elif n[:4]=='hand': a=J[n]-J['farm'+n[4:]]; o=J['farm'+n[4:]]
        elif n[:4]=='clav': a=np.array([0,1.,0]); o=np.array([0,7.5,0])
        elif n[:3]=='toe': a=np.array([0,0,1.]); o=J[n]
        else: a=np.array([0,1.,0]); o=np.array([0,0,0.])
        A[k]=a/np.linalg.norm(a); O[k]=o
    return A,O
def hsh(i,s): 
    x=np.sin(i*12.9898+s*78.233)*43758.5453; return x-np.floor(x)
def wrap(P,A,O,width=.42,layers=5,cover=.62,seed=1,tilt=.38,mask=None):
    """capas de vendas inclinadas -> altura, cobertura, id de tira, distancia al borde, hilo"""
    n=len(P); H=np.zeros(n,np.float32); C_=np.zeros(n,bool); ID=np.zeros(n,np.float32); ED=np.ones(n,np.float32); TH=np.zeros(n,np.float32); warp=.10*fbm(P,1.1,3,.5,seed+20)+.02*fbm(P,5,2,.5,seed+21); r=np.random.default_rng(seed); Q=P-O; fray=.10*fbm(P,(22,22,22),2,.6,seed+5)
    X=np.cross(A,np.array([.31,.22,.92])); X/=np.linalg.norm(X,axis=1,keepdims=True); Y=np.cross(A,X)
    for l in range(layers):
        th=r.uniform(0,6.28); ti=r.uniform(-1,1)*tilt+(.10 if l%2 else -.10); D=A+X*(np.cos(th)*ti)+Y*(np.sin(th)*ti); s=(Q*D).sum(1)/width+warp/width*1.2+r.uniform(0,9); i=np.floor(s); f_=s-i; 
        on=hsh(i,seed*3+l)<cover+.15*(l==0); 
        if mask is not None: on&=(hsh(i,seed+l*7+.5)<mask)
        e=np.minimum(f_,1-f_)+fray*.35; on&=e>.02; prof=.030+.012*f_+.018*sstep(.0,.10,e)-.010*np.exp(-((f_-.5)/.2)**2)*hsh(i,l); base=np.where(C_,H*.72,0); 
        h=base+prof; H=np.where(on,h,H); ID=np.where(on,i*7.13+l*31.7,ID); ED=np.where(on,e,ED*np.where(on,1,1)); TH=np.where(on,(Q*np.cross(D,X)).sum(1),TH); C_|=on
    return H,C_,ID,ED,TH
def skin(P,N,ao,seed=3):
    n=fbm(P,1.5,5,.55,seed); r=ridged(P,(3.2,3.2,3.2),4,.55,seed+1); f1,f2,_=worley(P,(5.5,3.2,5.5),seed+2); crack=sstep(.10,.0,f2-f1); col=mix(SK1,SK2,np.clip(.5+n*1.3,0,1)); col=mix(col,SK3,.55*sstep(.55,.95,r)); col=mix(col,SK1*.4,crack*.8); return col*(.30+.70*ao[:,None]),crack,r
def hskin(P,N,seed=3):
    r=ridged(P,(3.2,3.2,3.2),4,.55,seed+1); f1,f2,_=worley(P,(5.5,3.2,5.5),seed+2); return .030*r-.030*sstep(.12,.0,f2-f1)+.010*fbm(P,(9,9,9),3,.6,7)
def linen(P,ID,ED,TH,ao):
    k=(hsh(ID,3.3)*5).astype(int)%5; col=np.array(LI)[k]; n=fbm(P,2.2,4,.6,31); st=sstep(.05,.45,fbm(P,1.0,4,.6,33)); col=col*(.80+.45*n+.10*np.sin(TH*95))[:,None]; col=mix(col,hexc('#6b4a26'),.62*st); col=mix(col,hexc('#3b2a18'),.65*sstep(.14,.02,ED)); return np.clip(col,0,1)*(.28+.72*ao[:,None])
# ------------- cuerpo
neckY=J['head'][1]-.75
bf=c.faces(lambda P,W: W[[BI['handL'],BI['handR']]].sum()<.55 and P[1]<neckY); bp_,bW,vi=c.sub(bf,body_uv)
def shade_body(P,N,ao,p):
    W=p.attr(p.VW); A,O=axisfield(P,W); limb=W[:,[BI[b] for b in BI if b[:4] in('uarm','farm','thig','calf','foot','hand')]].sum(1); chest=sstep(-.2,.35,N[:,2])*np.exp(-(((P[:,0]-.75)/1.0)**2+((P[:,1]-7.3)/.95)**2)); m=np.clip(.98-.85*chest-.6*np.exp(-(((P[:,0]+.4)/.7)**2+((P[:,1]-5.1)/.45)**2))*sstep(0,.5,N[:,2]),0,1)
    ha=lambda PP:wrap(PP,A,O,mask=m)
    H,C_,ID,ED,TH=ha(P); sk,crack,r=skin(P,N,ao); ln=linen(P,ID,ED,TH,ao); col=np.where(C_[:,None],ln,sk)
    def height(PP,NN): h,C2,_,_,T2=ha(PP); return np.where(C2,h*1.25+.0016*np.sin(T2*95)+.0016*np.sin((PP*A).sum(1)*95),hskin(PP,NN))
    return dict(color=col,rough=np.where(C_,.92,.62-.15*r),metal=0.,height=height)
bp_.VW=bW; fullsc=c.scene()
n=c.tex('cuerpo',bp_,shade_body,2048,q=80,qn=80,ao_scene=fullsc,ao=(32,1.6,4),eps=.010); c.emit('cuerpo',bp_,bW,tex=n)
# ------------- cabeza
hf=c.faces(lambda P,W: P[1]>=neckY-.02); hp,hW,hvi=c.sub(hf,head_uv); hp.VW=hW
mouthc=np.array([0,EY[1]-1.02,EY[2]+.25])
def shade_head(P,N,ao,p):
    W=p.attr(p.VW); A=np.tile(np.array([0,1.,0]),(len(P),1)); A[:,2]=.35; A/=np.linalg.norm(A,axis=1,keepdims=True); O=np.zeros_like(P); face=np.exp(-((P[:,0]/.62)**2+((P[:,1]-(EY[1]-.42))/.86)**2)**2)*sstep(.55,1.0,P[:,2]); m=np.clip(1.0-1.25*face,0,1)
    ha=lambda PP:wrap(PP,A,O,width=.30,layers=5,cover=.72,seed=9,tilt=.55,mask=m); H,C_,ID,ED,TH=ha(P); sk,crack,r=skin(P*1.5+2,N,ao,5); d=np.minimum(np.linalg.norm(P-EY,axis=1),np.linalg.norm(P-EY*[-1,1,1],axis=1)); sk=sk*(1-.75*sstep(.42,.16,d))[:,None]; mo=np.exp(-(((P-mouthc)/np.array([.40,.20,.5]))**2).sum(1)); sk=sk*(1-.55*mo)[:,None]; ins=(p.UVt[:,0]>.55); sk=np.where(ins[:,None],hexc('#120a08'),sk); C_=C_&~ins
    ln=linen(P*1.3,ID,ED,TH,ao); col=np.where(C_[:,None],ln,sk)
    def height(PP,NN): h,C2,_,_,T2=ha(PP); return np.where(C2,h*1.0+.0014*np.sin(T2*110),hskin(PP*1.5+2,NN,5)*.8)
    return dict(color=col,rough=np.where(C_,.92,.60-.15*r),metal=0.,height=height)
_ot=hp.texels
def tx(*a,**k): r=_ot(*a,**k); hp.UVt=hp.attr(hp.UV); return r
hp.texels=tx
n=c.tex('cabeza',hp,shade_head,1536,q=84,qn=84,ao_scene=fullsc,ao=(40,.9,3),eps=.007); c.emit('cabeza',hp,hW,tex=n)
# ojos hundidos encendidos
for m,q in((1,'L'),(-1,'R')):
    e=trimesh.creation.icosphere(2,.150); v=np.array(e.vertices); simple(c,'ojo'+q,v+EY*[m,1,1]+[0,0,-.13],np.array(e.faces),c.rigidW(len(v),'head'),np.c_[mix(hexc('#04604c'),hexc('#7dffe0'),sstep(.45,.97,v[:,2]/.15)),np.full(len(v),.3)],N=v/.15,mat='brillo',glow=1.9,ojo=1)
# dientes
dentadura(c,h=.19,w=.058,n=11,back=.02)
# ------------- mascara funeraria rota (medio rostro)
def shell(ch,fi,off,lap,extra=None):
    from scipy.sparse import coo_matrix
    fs=[ch.F[i] for i in fi]; V=ch.V.copy(); nV=len(V); e=np.array([(a,b) for f in fs for a,b in zip(f,f[1:]+f[:1])]); M=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nV,nV)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel(); u=d>0
    for _ in range(lap): Q=(M@V)[u]/d[u,None]; V[u]=V[u]*.5+Q*.5
    N=body.smooth_normals(V,fs); dd=((V-ch.V)*N).sum(1); return V+N*(off+np.maximum(0,-dd))[:,None] if np.ndim(off) else V+N*(off+np.maximum(0,-dd))[:,None],N,fs
nz=lambda P:.16*fbm(np.atleast_2d(P),2.4,2,.5,77)
def inmask(P,W):
    if P[2]<.12 or P[1]<EY[1]-1.15: return False
    j=float(nz(P)[0]); return P[0]<-.03+j and np.linalg.norm(P-EY*[-1,1,1])>.21 and P[2]>.12+.4*abs(j)
mf=c.faces(inmask); X,NX,fs=shell(c,mf,.075,3); svV,svN=c.V,c.N; c.V,c.N=X,body.smooth_normals(X,fs); mp,mW,_=c.sub(mf,head_uv); c.V,c.N=svV,svN
def shade_mask(P,N,ao,p):
    n=fbm(P,2.0,4,.55,50); str_=np.floor((P[:,1]*1.0-.9*P[:,2])/.17); top=P[:,1]>EY[1]+.36; col=np.where((top&(str_%2==0))[:,None],LAP,GOLD); br=np.exp(-(((np.abs(P[:,0])-.36)/.36)**2+((P[:,1]-EY[1]-.27+.25*(np.abs(P[:,0])-.35)**2)/.055)**2)); eyl=np.abs(np.linalg.norm((P-EY*[-1,1,1])*np.array([.62,1.1,.4]),axis=1)-.19); kohl=sstep(.035,.015,eyl); tail=(np.abs(P[:,1]-EY[1]+.05+.18*(np.abs(P[:,0])-.55))<.035)&(np.abs(P[:,0])>.5)&(np.abs(P[:,0])<.95); col=mix(col,LAP*.6,np.clip(br+kohl+tail,0,1)); f1,f2,_=worley(P,1.9,8); cr=sstep(.055,.0,f2-f1); wear=sstep(.12,.5,fbm(P,4.2,4,.6,51)); col=mix(col,hexc('#4a2f14'),.75*wear); col=mix(col,hexc('#160d06'),cr); inl=np.clip(br+kohl+tail,0,1)>.4
    def height(P,N): f1,f2,_=worley(P,1.9,8); s=((P[:,1]*1.0-.9*P[:,2])/.17); return -.05*sstep(.06,.0,f2-f1)+.006*fbm(P,6,3,.6,51)-.016*np.exp(-((s-np.round(s))/.07)**2)*(P[:,1]>EY[1]+.36)
    return dict(color=np.clip(col*(1+.35*n)[:,None],0,1)*(.4+.6*ao[:,None]),rough=np.clip(.26+.5*wear+.4*cr+.2*inl,0,1),metal=np.clip(1-wear*.7-cr-(col[:,2]>col[:,0])*.6,0,1),height=height)
n=c.tex('mascara',mp,shade_mask,1024,q=84,qn=86,ao_scene=scene_of((mp.V,mp.F)),ao=(24,.6,4),eps=.007); jw=mW.copy(); hh=BI['head']; jw[:,hh]+=jw[:,BI['jaw']]; jw[:,BI['jaw']]=0; c.emit('mascara',mp,jw,tex=n,doble=1)
# ------------- collar ancho usej + escarabajo
cf=c.faces(lambda P,W: 8.05-.42*abs(P[0])*(P[2]>0)+.0<P[1]+.0 and P[1]<neckY-.28 and abs(P[0])<2.35 and W[[BI['uarmL'],BI['uarmR']]].sum()<.45); X,NX,fs=shell(c,cf,.10,6); c.V,c.N=X,body.smooth_normals(X,fs); cp,cW,_=c.sub(cf,body_uv); c.V,c.N=svV,svN
ctr=np.array([0,neckY+.1,.15])
def shade_col(P,N,ao,p):
    r=np.sqrt((P[:,0])**2+((P[:,1]-ctr[1])*1.25)**2+((P[:,2]-ctr[2])*.8)**2); k=np.floor(r/.235).astype(int); f_=r/.235-k; pal=np.array([GOLD,LAP,GOLD,TURQ,GOLD,CARN,GOLD,LAP,GOLD,TURQ,GOLD,GOLD]); col=pal[k%12]; a=np.arctan2(P[:,0],-(P[:,1]-ctr[1])+.001); bead=np.abs(np.sin(a*30)); gold=(k%2==0); col=np.where(gold[:,None],col,col*(.45+.75*bead[:,None])); wear=sstep(.10,.5,fbm(P,3,4,.6,61)); col=mix(col,hexc('#3b2510'),.6*wear); ed=sstep(.10,.0,np.minimum(f_,1-f_)); col=mix(col,hexc('#1d1207'),.7*ed)
    def height(P,N): r=np.sqrt((P[:,0])**2+((P[:,1]-ctr[1])*1.25)**2+((P[:,2]-ctr[2])*.8)**2); k=np.floor(r/.235); f_=r/.235-k; a=np.arctan2(P[:,0],-(P[:,1]-ctr[1])+.001); return .030*np.sin(np.pi*f_)+.020*np.abs(np.sin(a*30))*(k%2==1)+.005*fbm(P,8,3)
    return dict(color=col*(.35+.65*ao[:,None]),rough=np.where(gold,.28+.4*wear,.38),metal=np.where(gold,1-.6*wear,.15),height=height)
n=c.tex('collar',cp,shade_col,1024,ao_scene=scene_of((cp.V,cp.F)),ao=(24,.6,4),eps=.010); c.emit('collar',cp,cW,tex=n,doble=1)
# ------------- faldellin con paño dorado
sp,sW,_=shorts(c,4.15,-.7,off=(.16,.46),folds=.04)
def shade_k(P,N,ao,p):
    n_=fbm(P,1.6,4,.55,4); pl=np.arctan2(P[:,2],np.abs(P[:,0])-1.1)*16; col=mix(hexc('#a58d61'),hexc('#d3c096'),np.clip(.5+n_+.25*np.sin(pl),0,1)); band=P[:,1]>3.55; fr=(np.abs(P[:,0])<.52)&(P[:,2]>0)&~band; ck=(np.floor(P[:,1]/.22)%2==0); col=np.where(band[:,None],GOLD,col); col=np.where(fr[:,None],np.where(ck[:,None],LAP,GOLD),col); st=sstep(.05,.5,fbm(P,1.8,4,.6,9)); col=mix(col,hexc('#4a3319'),.6*st); go=band|(fr&~ck); hem=sstep(-.35,-.55,P[:,1]); col=mix(col,LAP,.7*hem*(~fr))
    return dict(color=col*(.35+.65*ao[:,None]),rough=np.where(go,.32+.3*st,.88),metal=np.where(go,1-.6*st,0),height=lambda P,N:np.where((np.abs(P[:,0])<.52)&(P[:,2]>0),.02*np.abs(np.sin(P[:,1]*14.3)),.022*np.sin(np.arctan2(P[:,2],np.abs(P[:,0])-1.1)*16))+.004*fbm(P,8,3)+.03*(P[:,1]>3.55))
n=c.tex('calzon',sp,shade_k,1024,ao_scene=fullsc,ao=(24,1.5,4),eps=.015); c.emit('calzon',sp,sW,tex=n,doble=1)
# ------------- guantes de lino y oro
def shade_g(P,N,ao,p):
    A=np.tile(np.array([0,1.,0]),(len(P),1)); O=np.zeros_like(P); ha=lambda PP:wrap(PP,A,O,width=.36,layers=5,cover=.8,seed=14,tilt=.7); H,C_,ID,ED,TH=ha(P); ln=linen(P,ID,ED,TH,ao); kn=(P[:,1]>1.28)&(P[:,2]>.10)&(np.abs(P[:,0])<.60); ring=(np.abs(P[:,1]+.32)<.235)|(P[:,1]<-.86); go=ring|(kn&(np.abs(np.sin(P[:,0]*7.8))>.18)); wear=sstep(.1,.5,fbm(P,4,4,.6,3)); col=np.where(C_[:,None],ln,hexc('#6a4a2a')*(.4+.6*ao[:,None])); col=np.where(go[:,None],mix(GOLD,hexc('#4a2f14'),.7*wear)*(.35+.65*ao[:,None]),col)
    def height(PP,NN): h,C2,_,_,T2=ha(PP); kn=sstep(1.24,1.34,PP[:,1])*sstep(.06,.16,PP[:,2])*sstep(.63,.55,np.abs(PP[:,0]))*sstep(.10,.30,np.abs(np.sin(PP[:,0]*7.8))); return np.where(kn>.02,.09*kn,h*1.1+.0016*np.sin(T2*95))
    return dict(color=col,rough=np.where(go,.28+.35*wear,.9),metal=np.where(go,1-.6*wear,0.),height=height)
c.gloves(shade_g,scale=1.10,offs=-.02)
c.save(alto=2.05,cabeza=[float(x) for x in c.m(EY*[0,1,1])],cintas=[dict(h='farmL',p=[float(x) for x in c.m(J['handL']*.75+J['farmL']*.25+np.array([.1,-.45,-.2]))],l=.62),dict(h='farmR',p=[float(x) for x in c.m(J['handR']*.75+J['farmR']*.25+np.array([-.1,-.45,-.2]))],l=.55),dict(h='head',p=[float(x) for x in c.m([.35,EY[1]+.1,-.95])],l=.60),dict(h='head',p=[float(x) for x in c.m([-.1,EY[1]-.3,-1.0])],l=.45),dict(h='uarmL',p=[float(x) for x in c.m(J['farmL']*.6+J['uarmL']*.4+np.array([.2,-.4,-.4]))],l=.42),dict(h='pelvis',p=[float(x) for x in c.m([-1.5,3.4,-.6])],l=.7)])
