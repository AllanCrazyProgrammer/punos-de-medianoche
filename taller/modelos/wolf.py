import numpy as np, body, gear, wolf_head as wh, hair, trimesh, sys
from char import *
t=body.macro(h=.35,ideal=.7); k='macrodetails/universal-male-young-'; t[k+'maxmuscle-averageweight']=1.75; t[k+'averagemuscle-averageweight']=-.75
t.update({'torso/torso-muscle-dorsi-incr':.9,'torso/torso-muscle-pectoral-incr':.5,'torso/torso-vshape-incr':.7,'neck/measure-neck-circ-incr':.9})
for a in ('arms','legs'):
    for f_,w in ({'lowerarm-muscle-incr':.9,'upperarm-muscle-incr':.6,'upperarm-shoulder-muscle-incr':.8} if a=='arms' else {'lowerleg-muscle-incr':.5,'upperleg-muscle-incr':.4}).items(): t.update(mh.both(f'{a}/{f_}',w))
def sculpt(V,N,s):
    g=lambda c,r:np.exp(-(((V-np.array(c))/np.array(r))**2).sum(1))
    V=V+N*(.42*g((0,8.7,-.9),(2.6,1.3,1.3)))[:,None]+np.array([0,.18,-.25])*g((0,9.0,-.7),(1.8,1.0,1.2))[:,None]   # joroba de lobo
    return V
c=Char('lobo',t,sculpt); J=c.J
HC=np.array([0,J['head'][1]+.62,J['head'][2]+.62]); HS=1.16   # centro y escala de la cabeza
toB=lambda P:np.asarray(P)*HS+HC
c.J['head']=toB((0,-.55,-.45)); c.T['head']=toB((0,.9,-.2)); c.J['jaw']=toB((0,-.26,-.02)); c.T['jaw']=toB((0,-.7,1.3))
for m,q in ((1,'L'),(-1,'R')): c.add_bone('oreja'+q,'head',toB((m*.56,.72,-.24)),toB((m*.86,1.5,-.46)))
print('cabeza',HC,'cuello',J['neck'])
ventral=lambda P,N:sstep(-.1,.75,N[:,2])*np.exp(-(P[:,0]/1.5)**2)*sstep(2.8,4.2,P[:,1])*sstep(9.9,8.6,P[:,1])
DARK,MID,ASH,RUST=[hexc(x) for x in ('#231f1e','#4b4139','#a39684','#6b4a35')]
def furcol(P,N,vent,seed=2):
    n=fbm(P,(.8,.5,.8),4,.5,seed); f_=fbm(P,(9,2.4,9),3,.6,seed+3); col=mix(DARK,MID,np.clip(.5+n*1.3+f_*.5,0,1)); col=mix(col,RUST,.42*sstep(.05,.45,fbm(P,.8,3,.5,seed+9))); col=mix(col,mix(ASH,MID,np.clip(.25+n*.9,0,1)),np.clip(vent*(.80+f_*.25),0,1)); return np.clip(col*(1+.28*f_)[:,None],0,1)
# ---------------- cuerpo
wrist=lambda P,W: W[[BI['handL'],BI['handR']]].sum()>.55
bf=c.faces(lambda P,W: not wrist(P,W) and P[1]<10.0 and not(W[BI['head']]>.8))
bp_,bW,vi=c.sub(bf,body_uv)
def comb_body(P,W,N):
    d=np.zeros_like(P); 
    for b,i in BI.items():
        if b in('head','jaw'): v=np.array([0,-1,-.2])
        elif b[:4] in('uarm','farm','thig','calf','foot'): v=c.T[b]-c.J[b]; v=v/np.linalg.norm(v)+np.array([0,-.35,0])
        elif b[:4]=='clav': v=np.array([np.sign(J[b][0])*.55,-.75,-.25])
        else: v=np.array([0,-1.,0])
        d+=W[:,i:i+1]*v
    d[:,0]+=np.sign(P[:,0])*.18*(W[:,[BI['spine2'],BI['spine3']]].sum(1)); d-=N*(d*N).sum(1,keepdims=True); return d/(np.linalg.norm(d,axis=1,keepdims=True)+1e-6)
def len_body(P,W,N):
    w=lambda *b:sum(W[:,BI[x]] for x in b); g=lambda cc,r:np.exp(-(((P-np.array(cc))/np.array(r))**2).sum(1))
    l=.30*w('pelvis','spine1')+.32*w('spine2')+.40*w('spine3','clavL','clavR')+.42*w('uarmL','uarmR')+.50*w('farmL','farmR')+.5*w('neck','head','jaw')+.36*w('thighL','thighR')+.46*w('calfL','calfR')+.2*w('footL','footR','toeL','toeR')+.1*w('handL','handR')
    fr=sstep(.0,.7,N[:,2])*sstep(3,4,P[:,1])*np.exp(-(P[:,0]/2.0)**2); l=l*(1-.55*fr); l=l+.22*g((0,9.1,-.6),(2.3,.9,1.6))+.16*g((0,8.3,1.3),(.7,.9,.9)); l*=1-.8*sstep(1.4,.6,P[:,1]+8.2)*0; return l*(.82+.4*fbm(P,2.2,2,.5,8))
def sh_body(P,N,ao,p):
    v=ventral(P,N); col=furcol(P,N,v); col=col*(.42+.58*ao[:,None])
    fh=lambda P,N:.010*fbm(P,(16,3.5,16),3,.6,12)+.012*fbm(P,(5,1.6,5),2,.5,13)
    return dict(color=col,rough=.78,metal=0.,height=fh)
allsc=c.scene()
n=c.tex('cuerpo',bp_,sh_body,2048,q=78,qn=80,ao_scene=allsc,ao=(32,2.2,4))
MAXL=1.0
Wb=bW; cb=comb_body(bp_.V,Wb,bp_.N); lb=len_body(bp_.V,Wb,bp_.N); 
edge=sstep(.0,.0001,1.)  # reservado
hw=Wb[:,[BI['handL'],BI['handR']]].sum(1); lb=lb*(1-.6*hw)
c.emit('cuerpo',bp_,bW,tex=n,fur=np.c_[cb,lb/MAXL],furmax=MAXL*.1)
# ---------------- cabeza
up=wh.upper(); jw=wh.jaw()
def headpart(sd,lo,hi,tri,res,h=.02):
    V,F=sd.mesh(lo,hi,h); V,F=keep_largest(V,F); F=orient(V,F); v,n_,uv,f_=gear.finish(sd,V,F,tri,res,pad=3); return Part(v,n_,uv,f_,sd,e=.006,projd=.08)
hp=headpart(up,(-1.4,-1.25,-1.6),(1.4,1.75,2.1),8500,1024); jp=headpart(jw,(-.9,-1.2,-.5),(.9,-.2,1.7),2200,512)
nose=S().ell((0,-.02,1.79),(.205,.15,.135),0); eyeS=[S().ell(wh.EYE*[m,1,1],wh.EYER,0) for m in(1,-1)]
mouth=S().ell((0,-.60,1.05),(.29,.235,.84),0).ell((0,-.62,.50),(.42,.19,.62),.08)
earin=S()
for m in (1,-1):
    b=np.array((m*.56,.60,-.22)); tt=np.array((m*.86,1.52,-.46)); ff=np.array((m*.30,.10,.95)); ff/=np.linalg.norm(ff); mid=(b+tt)/2+np.array((m*.09,.02,.04)); earin.tube([b+ff*.27+[0,.10,0],mid+ff*.15,tt+ff*.045],[.30,.175,.010],.02)
def masks(P,N):
    no=sstep(.035,.0,nose.ev(P)); ey=sstep(.085,.03,np.minimum(eyeS[0].ev(P),eyeS[1].ev(P))); mo=sstep(.035,.005,mouth.ev(P))*(P[:,2]>-.2); ei=sstep(.03,.0,earin.ev(P))*(P[:,1]>.45); lip=sstep(.12,.03,np.abs(mouth.ev(P)))*(1-mo)*sstep(-.15,-.3,P[:,1])*(P[:,2]>.35); return no,ey,mo,ei,lip
def len_head(P,N,jawp=False):
    no,ey,mo,ei,lip=masks(P,N); muz=sstep(.75,1.15,P[:,2]); l=.13*np.ones(len(P)); l+=.20*sstep(.35,-.25,P[:,2])*sstep(.55,-.15,P[:,1]); l+=.20*sstep(-.45,-1.0,P[:,1])*(P[:,2]<.4); l+=.20*sstep(.25,.7,np.abs(P[:,0]))*sstep(.7,.1,P[:,2])*sstep(.35,-.1,P[:,1]); l+=.16*np.exp(-((P-np.array([0,.95,-.45]))/np.array([.35,.5,.7])**1).__pow__(2).sum(1))
    l=l*(1-muz)+.055*muz; l=np.where(P[:,1]>.80,np.minimum(l,.10),l); l=l*(1-no)*(1-ey)*(1-mo)*(1-.85*ei)*(1-.75*lip)
    if jawp: l=l+.16*sstep(-.72,-.9,P[:,1])*sstep(1.2,.6,P[:,2])*(1-mo)
    return np.clip(l,0,1)
def comb_head(P,N):
    d=P-np.array([0,-.05,2.0]); d=d/np.linalg.norm(d,axis=1,keepdims=True); d=d+np.array([0,-.9,-.3])*sstep(.3,-.5,P[:,1])[:,None]*sstep(.8,.2,P[:,2])[:,None]; ear=sstep(.72,.9,P[:,1])*sstep(.35,.5,np.abs(P[:,0])); e=np.stack([np.sign(P[:,0])*.3,np.full(len(P),.9),np.full(len(P),-.25)],1); d=mix(d,e,ear); d-=N*(d*N).sum(1,keepdims=True); return d/(np.linalg.norm(d,axis=1,keepdims=True)+1e-6)
NOSE,LIP,GUM,EARC=[hexc(x) for x in ('#0d0c0d','#1a1314','#5e2226','#6d4a44')]
def sh_head(P,N,ao,p):
    no,ey,mo,ei,lip=masks(P,N); side=sstep(.10,.34,np.abs(P[:,0]))*sstep(.6,1.0,P[:,2]); v=np.clip(.75*side*sstep(.12,-.15,P[:,1])+.8*sstep(-.35,-.6,P[:,1])*sstep(-.2,.3,P[:,2])+.55*sstep(.30,.55,np.abs(P[:,0]))*sstep(.25,-.05,P[:,1])*sstep(.2,.6,P[:,2]),0,1)
    col=furcol(P*1.6+3,N,v,5); br=np.exp(-(P[:,0]/.16)**2)*sstep(.3,.9,P[:,2]); col=col*(1-.45*br)[:,None]; brow=np.exp(-(((np.abs(P[:,0])-.40)/.22)**2+((P[:,1]-.56)/.10)**2))*sstep(.3,.7,P[:,2]); col=mix(col,ASH,.55*brow)
    # cicatriz que cruza el ojo izquierdo
    d,t_,_=segdist(P,polyseg([[(.52,.78,.55),(.44,.45,.93),(.36,.0,1.0),(.34,-.22,1.02)]])[0],.4); sc_=np.exp(-(d/.022)**2); col=mix(col,hexc('#a5776a'),.9*np.exp(-(d/.03)**2))
    col=mix(col,LIP,np.clip(ey+lip*.9,0,1)); col=mix(col,EARC,ei*.9); col=mix(col,GUM,mo); col=mix(col,NOSE,no)
    a=ao[:,None]; col=col*(.35+.65*a)
    ro=.8*np.ones(len(P)); ro=mix(ro,.30,no); ro=mix(ro,.35,mo); ro=mix(ro,.45,np.clip(ey+lip,0,1))
    def hh(P,N):
        no,ey,mo,ei,lip=masks(P,N); f1,f2,_=worley(P,22,3); f3=.0028*fbm(P,(26,26,8),2,.6,3); rug=.006*np.sin(P[:,2]*46+3*fbm(P,3,2))*mo*sstep(-.3,-.45,P[:,1]); dd=segdist(P,polyseg([[(.52,.78,.55),(.44,.45,.93),(.36,.0,1.0),(.34,-.22,1.02)]])[0],.4)[0]; return f3*(1-no)*(1-mo)+no*.010*sstep(.0,.25,f2-f1)+rug-.014*np.exp(-(dd/.02)**2)
    return dict(color=col,rough=ro,metal=0.,height=hh)
def headW(P):
    W=np.zeros((len(P),len(c.bones))); hd=sstep(-1.15,-.45,P[:,1]+.35*np.clip(P[:,2],-1,.3)); er=sstep(.70,1.0,P[:,1])*sstep(.33,.45,np.abs(P[:,0])); W[:,BI['neck']]=1-hd; 
    for m,q in((1,'L'),(-1,'R')): W[:,c.bones.index('oreja'+q)]=hd*er*(P[:,0]*m>0)
    W[:,BI['head']]=hd*(1-er); return W
hsc=scene_of((hp.V,hp.F),(jp.V,jp.F)); n1=c.tex('cabeza',hp,sh_head,1024,q=84,qn=84,ao_scene=hsc,ao=(40,.9,2),eps=.006); n2=c.tex('mandibula',jp,sh_head,512,q=84,qn=84,ao_scene=hsc,ao=(40,.9,2),eps=.006)
fh=np.c_[comb_head(hp.V,hp.N),len_head(hp.V,hp.N)*HS/MAXL]; fj=np.c_[comb_head(jp.V,jp.N),len_head(jp.V,jp.N,True)*HS/MAXL]; hW=headW(hp.V)
def moved(p): q=Part(toB(p.V),p.N,p.UV,p.F); return q
c.emit('cabeza',moved(hp),hW,tex=n1,fur=fh,furmax=MAXL*.1); c.emit('mandibula',moved(jp),c.rigidW(len(jp.V),'jaw'),tex=n2,fur=fj,furmax=MAXL*.1)
# dientes, lengua, ojos
def small(name,sd,lo,hi,h,tri,bone,colf,**k):
    V,F=sd.mesh(lo,hi,h); F=orient(V,F); V,F=decimate(V,F,tri); F=orient(V,F); N=sd.grad(V,.006); simple(c,name,toB(V),F,c.rigidW(len(V),bone),colf(V),N=N,mat='hueso',**k)
bone_=lambda base,top:(lambda V:np.c_[mix(hexc('#7b5f3c'),hexc('#e6dcc3'),sstep(0,.16,np.abs(V[:,1]-base))),np.full(len(V),.28)])
small('dientesS',wh.teeth_u(),(-.5,-.9,.6),(.5,-.2,1.9),.012,1500,'head',bone_(-.38,0)); small('dientesI',wh.teeth_l(),(-.5,-.75,.5),(.5,-.2,1.7),.012,1100,'jaw',bone_(-.56,0))
small('lengua',wh.tongue(),(-.3,-.8,.2),(.3,-.35,1.7),.02,420,'jaw',lambda V:np.c_[mix(hexc('#5a2026'),hexc('#a4484c'),sstep(.5,1.3,V[:,2])),np.full(len(V),.25)])
for m,q in((1,'L'),(-1,'R')):
    e=trimesh.creation.icosphere(2,1.0); v=np.array(e.vertices); f_=np.array(e.faces); keep=v[f_][:,:,2].mean(1)>-.25; f_=f_[keep]; u,inv=np.unique(f_,return_inverse=True); v=v[u]; f_=inv.reshape(-1,3); look=rot(4,m*9,0); vv=v@look.T
    c.pk.part('ojo'+q,c.m(toB(vv*wh.EYER+wh.EYE*[m,1,1])),vv,np.c_[v[:,0]*.5+.5,v[:,1]*.5+.5],f_,c.rigidW(len(v),'head'),mat='ojo',tex='ojo_lobo')
# ---------------- mechones
def tufts(name,p,W,fur,colfn,n,wf,Ls,Wd,lift,seed,conv=lambda P:P,droop=.12):
    F_,bc=hair.sample_surface(p.V,p.F,n,wf,seed); g=lambda A_:(A_[F_]*bc[:,:,None]).sum(1); P,N,D=g(p.V),g(p.N),g(fur[:,:3]); N/=np.linalg.norm(N,axis=1,keepdims=True); ln=(fur[:,3][F_]*bc).sum(1)*MAXL
    r=np.random.default_rng(seed); Lg=ln*Ls*(.75+.6*r.random(n)); V,NN,UV,F,R=hair.cards(P if conv is None else conv(P),N,D,Lg,Wd*(.7+.6*r.random(n))*(.6+.8*np.clip(ln,0,1)),lift=lift,seed=seed,droop=droop)
    col=colfn(P,N); col=np.c_[np.clip(col*(.9+.35*r.random((n,1))),0,1),np.ones(n)][R]; w=g(c.ext(W)); w=w[R]; c.pk.part(name,c.m(V),NN,UV,F,w,col=col,mat='mechon'); return len(F)
wf=np.clip(lb-.27,0,1)**1.2*(bp_.V[:,1]>-7)*(1-.9*sstep(.25,.75,bp_.N[:,2])*(bp_.V[:,1]>3)*(np.abs(bp_.V[:,0])<2)*(bp_.V[:,1]<8.2)); hide=(bp_.V[:,1]<4.1)&(bp_.V[:,1]>-1.5); wf[hide]*=.0
print('mechones',tufts('mechonC',bp_,bW,np.c_[cb,lb],lambda P,N:furcol(P,N,ventral(P,N)),1500,wf,1.75,.46,.62,11))
lh=len_head(hp.V,hp.N); wh_=np.clip(lh-.13,0,1)*(hp.V[:,1]<.9)
def hcol(P,N):
    v=np.clip(.8*sstep(-.35,-.6,P[:,1])*sstep(-.2,.3,P[:,2])+.55*sstep(.30,.55,np.abs(P[:,0]))*sstep(.25,-.05,P[:,1])*sstep(.1,.6,P[:,2]),0,1); return furcol(P*1.6+3,N,v,5)
print(tufts('mechonK',hp,hW,np.c_[fh[:,:3],lh*HS],hcol,950,wh_,2.0,.42,.60,12,conv=toB))
lj=len_head(jp.V,jp.N,True); print(tufts('mechonJ',jp,c.rigidW(len(jp.V),'jaw'),np.c_[fj[:,:3],lj*HS],hcol,90,np.clip(lj-.12,0,1),1.7,.34,.5,13,conv=toB))
# ---------------- calzon, guantes, garras, grilletes
sp,sW,_=shorts(c,4.35,-.9,off=(.16,.50),folds=.055)
def sh_short(P,N,ao,p):
    n_=fbm(P,1.4,4,.5,4); col=mix(hexc('#4a0f14'),hexc('#7a1a1e'),np.clip(.5+n_,0,1)); band=sstep(3.62,3.66,P[:,1]); st=sstep(.45,.42,np.abs(np.abs(np.arctan2(P[:,2],np.abs(P[:,0])-.9))-0)*1.0)*(1-band); col=mix(col,hexc('#b9b2a4'),st*.85); col=mix(col,hexc('#1b1817'),band); hem=sstep(-.45,-.62,P[:,1]+.12*np.sin(P[:,0]*9)*1.); col=mix(col,hexc('#1f0a0b'),.55*hem)
    dirt=sstep(.1,.5,fbm(P,2.3,4,.6,9)); col=mix(col,col*.45,dirt*.8); col*=(.4+.6*ao[:,None])
    return dict(color=col,rough=.52+.2*dirt+.1*band,metal=0.,height=lambda P,N:.004*np.sin(P[:,1]*70)*(P[:,1]>3.64)+.018*fbm(P,(3,.8,3),3,.5,7)+.0015*np.sin(P[:,0]*150)*np.sin(P[:,1]*150))
n=c.tex('calzon',sp,sh_short,1024,ao_scene=allsc,ao=(24,1.5,4),eps=.015); c.emit('calzon',sp,sW,tex=n,doble=1)
def sh_glove(P,N,ao,p):
    n_=fbm(P,2.2,4,.55,6); wear=np.clip(sstep(.35,.0,ao)*.3+sstep(.12,.5,fbm(P,4.5,4,.6,3)+.25*np.clip(P[:,1]-1.5,0,1)),0,1); col=mix(hexc('#5d0d12'),hexc('#8f161b'),np.clip(.5+n_,0,1)); col=mix(col,hexc('#3a1a14'),wear*.75); st=(np.abs(P[:,1]+.32)<.235); cuff=P[:,1]<-.56; col=np.where((st|cuff)[:,None],mix(hexc('#1d1614'),hexc('#32251f'),np.clip(.5+n_,0,1)),col); buck=(P[:,2]<-.63)&(np.abs(P[:,0])<.18)&(np.abs(P[:,1]+.32)<.16); col=np.where(buck[:,None],hexc('#8f8a80'),col)
    return dict(color=col*(.35+.65*ao[:,None]),rough=np.where(buck,.35,np.clip(.36+.32*wear+.08*n_,.2,.9)),metal=np.where(buck,1.,0.),height=lambda P,N:gear.glove_height(P,N))
c.gloves(sh_glove,scale=1.12,offs=-.02)
for q in 'LR':
    V=[];F=[];cc=[];o=0
    for x,ln_ in ((-.44,.50),(-.15,.62),(.15,.62),(.42,.52)):
        s_=S(); s_.tube([(x,1.98,.22),(x*1.05,2.22,.24),(x*1.08,2.40+ln_*.35,.12),(x*1.08,2.40+ln_*.62,-.10)],[.115,.10,.062,.008],0); v,f_=s_.mesh((x-.3,1.7,-.4),(x+.3,3.1,.6),.03); f_=orient(v,f_); v,f_=decimate(v,f_,150); f_=orient(v,f_); V.append(c.gl(q,v)); F.append((f_ if q=='L' else f_[:,::-1])+o); o+=len(v); cc.append(np.c_[mix(hexc('#5b4a38'),hexc('#15100d'),sstep(2.1,2.7,v[:,1])),np.full(len(v),.25)])
    V=np.vstack(V); F=np.vstack(F).astype(np.int32); simple(c,'garras'+q,V,F,c.rigidW(len(V),'hand'+q),np.vstack(cc),mat='hueso')
    # grillete roto con eslabones
    a,b=J['farm'+q],J['hand'+q]; ax=(b-a)/np.linalg.norm(b-a); ce=b-ax*1.62; up_=np.array([0,1.,0]); x_=np.cross(ax,up_); x_/=np.linalg.norm(x_); z_=np.cross(x_,ax); R=np.stack([x_,ax,z_],1)
    s_=S(); s_.cyl((0,0,0),.80,.26,.05,0); s_.cyl((0,0,0),.67,.4,.0,.02,'s'); s_.tor((0,.24,0),.77,.055,.02); s_.tor((0,-.24,0),.77,.055,.02)
    for an in (0,2.1,4.2): s_.ell((np.cos(an)*.80,0,np.sin(an)*.80),.075,.02)
    s_.tor((0,0,-.92),.17,.05,.02,R=rot(90,0,0)); s_.tor((0,-.24,-1.02),.17,.05,0,R=rot(0,0,90)); s_.tor((0.0,-.50,-1.06),.17,.05,0,R=rot(90,0,0))
    v,f_=s_.mesh((-1.1,-.85,-1.4),(1.1,.5,1.1),.035); f_=orient(v,f_); v,f_=decimate(v,f_,1100); f_=orient(v,f_); N=s_.grad(v,.02); n_=fbm(v,5,3,.5,3); simple(c,'grillete'+q,v@R.T+ce,f_,c.rigidW(len(v),'farm'+q),np.c_[mix(hexc('#3a3532'),hexc('#6e4a30'),sstep(.0,.4,n_)),np.full(len(v),.5)],N=N@R.T,mat='hierro')
c.save(alto=2.05,cabeza=[float(x) for x in c.m(toB((0,.1,.6)))])
