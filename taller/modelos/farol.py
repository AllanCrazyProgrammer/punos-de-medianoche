import numpy as np, body, gear, trimesh, sys, mh, farol_head as fh
from char import *
t=body.macro(h=.45,ideal=.7); k='macrodetails/universal-male-young-'; t[k+'maxmuscle-averageweight']=1.45; t[k+'averagemuscle-averageweight']=-.45
t.update({'torso/torso-muscle-dorsi-incr':1.,'torso/torso-vshape-incr':.8,'neck/measure-neck-circ-incr':1.}); 
for a,w in {'arms/lowerarm-muscle-incr':.8,'arms/upperarm-shoulder-muscle-incr':.9,'arms/lowerarm-scale-vert-incr':.7}.items(): t.update(mh.both(a,w))
def sculpt(V,N,s):
    g=lambda c,r:np.exp(-(((V-np.array(c))/np.array(r))**2).sum(1)); return V+N*(.40*g((0,s.J['neck'][1]-.45,-.8),(2.3,1.2,1.2)))[:,None]
c=Char('farol',t,sculpt); J=c.J; HC=np.array([0,J['head'][1]+.55,J['head'][2]+.42]); HS=1.0; toB=lambda P:np.asarray(P)*HS+HC
c.J['head']=toB((0,-.65,-.45)); c.T['head']=toB((0,.9,-.2)); c.J['jaw']=toB((0,-.50,-.18)); c.T['jaw']=toB((0,-.9,1.2))
LU=[np.array(p) for p in ((0,.80,.62),(0,1.42,.72),(0,1.88,1.10),(0,1.98,1.62),(0,1.72,2.02))]
for i in range(4): c.add_bone('luz%d'%i,'head' if i==0 else 'luz%d'%(i-1),toB(LU[i]),toB(LU[i+1]))
DK,TE,PA,VI=[hexc(x) for x in ('#0a1519','#1c4448','#a9a594','#4a3a52')]
def dots(P,seed=5,f=1.15):
    a,b,i=worley(P,f,seed,.8); r=.10+.09*i; return sstep(r,r*.45,a)*(i>.25),a,r
def scale(P,seed=2,fr=(3.4,2.6,3.4)): a,b,i=worley(P*np.array([1,1,1]),fr,seed,.85); return a,b,i
def shade(vent,lum,seed=1,sc_=1.,dk=None):
    def f_(P,N,ao,p):
        v=vent(P,N); n=fbm(P*sc_,1.0,5,.55,seed); n2=fbm(P*sc_,5,3,.6,seed+3); a,b,i=scale(P*sc_,seed); col=mix(DK,TE,np.clip(.48+n*1.4+.35*(i-.5),0,1)); stripe=sstep(.10,.45,np.sin(P[:,1]*2.6+3*fbm(P*sc_,.8,3,.5,seed+8))*.5+n); col=mix(col,VI,.35*stripe*(1-v)); col=mix(col,PA,np.clip(v*(.85+.5*n2),0,1)); ed=sstep(.16,.02,b-a); col=col*(1-.55*ed)[:,None]; col=col*(1+.35*n2)[:,None]
        L_=lum(P,N,v); col=mix(col,hexc('#0b2b30'),.6*np.clip(L_*2,0,1)); 
        if dk is not None: k=dk(P,N); col=mix(col,hexc('#160a10'),k)
        def height(P,N): a,b,i=scale(P*sc_,seed); return (.030*sstep(.55,.05,a)+.018*(i-.5)*sstep(.0,.15,b-a)-.016*sstep(.10,.0,b-a)+.012*fbm(P*sc_,6,3,.6,seed+5)+.03*fbm(P*sc_,2,2,.5,seed+6))/sc_
        return dict(color=np.clip(col,0,1)*(.30+.70*ao[:,None]),rough=np.clip(.30+.22*n2+.12*i+.15*v,0.12,1),metal=L_,height=height)
    return f_
PY=J['pelvis'][1]
vb=lambda P,N:sstep(-.05,.65,N[:,2])*np.exp(-(P[:,0]/1.35)**4)*sstep(PY-1,PY+.5,P[:,1])*sstep(J['neck'][1]+.6,J['neck'][1]-.6,P[:,1])
def lumb(P,N,v):
    d,a,r=dots(P,5,1.15); side=sstep(.25,.75,1-np.abs(N[:,2]))*(1-v); limb=np.abs(P[:,0])>2.2; L_=d*np.where(limb,.55*(N[:,2]<.35),side); 
    for m in(1,-1):   # linea lateral de fotoforos
        y=P[:,1]; x0=m*(1.75+.10*np.sin(y)); q=np.abs(np.round((y-PY)/.52)*.52+PY-y); L_=np.maximum(L_,sstep(.13,.05,np.hypot((P[:,0]-x0)*.8,q))*(N[:,2]>.05)*(y>PY+.6)*(y<J['neck'][1]-1.2))
    return np.clip(L_,0,1)
neckY=J['neck'][1]+.95; bf=c.faces(lambda P,W: W[[BI['handL'],BI['handR']]].sum()<.55 and P[1]<neckY and W[BI['head']]<.8); bp_,bW,vi=c.sub(bf,body_uv)
fullsc=c.scene()
LUM=[.10,.85,1.0]
n=c.tex('cuerpo',bp_,shade(vb,lumb),2048,q=80,qn=80,ao_scene=fullsc,ao=(32,2.,4),eps=.010); c.emit('cuerpo',bp_,bW,tex=n,lum=LUM)
def hpart(sd,lo,hi,tri,res,h=.022):
    V,F=sd.mesh(lo,hi,h); V,F=keep_largest(V,F); F=orient(V,F); v,n_,uv,f_=gear.finish(sd,V,F,tri,res,pad=3); return Part(v,n_,uv,f_,sd,e=.008,projd=.08)
hp=hpart(fh.upper(),(-1.5,-1.35,-1.7),(1.5,1.6,1.7),8000,1024); jp=hpart(fh.jaw(),(-1.3,-1.6,-.6),(1.3,.1,1.7),3600,512); hsc=scene_of((hp.V,hp.F),(jp.V,jp.F))
mouth=S().ell((0,-.62,.60),(.75,.52,.75),0)
vh=lambda P,N:np.clip(sstep(-.35,-.85,P[:,1])*sstep(-.4,.3,P[:,2])*.9,0,1)
def lumh(P,N,v): d,a,r=dots(P+4,9,1.9); eye=np.minimum(*[np.linalg.norm(P-fh.EYE*[m,1,1],axis=1) for m in(1,-1)]); return d*(eye>.36)*(P[:,1]>-.35)*(N[:,2]<.75)*.8
dkh=lambda P,N:np.clip(sstep(.03,-.02,mouth.ev(P))+.8*sstep(.33,.20,np.minimum(*[np.linalg.norm(P-fh.EYE*[m,1,1],axis=1) for m in(1,-1)])),0,1)
s1=shade(vh,lumh,31,1.35,dkh); n1=c.tex('cabeza',hp,s1,1024,q=84,qn=84,ao_scene=hsc,ao=(40,1.,2),eps=.008); n2=c.tex('mandibula',jp,s1,512,q=84,qn=84,ao_scene=hsc,ao=(40,1.,2),eps=.008)
W=np.zeros((len(hp.V),len(c.bones))); hd=sstep(-1.2,-.55,hp.V[:,1]+.3*np.clip(hp.V[:,2],-1,.3)); W[:,BI['neck']]=1-hd; W[:,BI['head']]=hd
mv=lambda p:Part(toB(p.V),p.N,p.UV,p.F); c.emit('cabeza',mv(hp),W,tex=n1,lum=LUM); c.emit('mandibula',mv(jp),c.rigidW(len(jp.V),'jaw'),tex=n2,lum=LUM)
U_,L_=fh.teeth()
for nm,sd,bo,lo,hi,yb in (('dientesS',U_,'head',(-1.1,-.95,.1),(1.1,.1,1.6),-.16),('dientesI',L_,'jaw',(-1.2,-1.1,.0),(1.2,.4,1.7),-.70)):
    v,f_=sd.mesh(lo,hi,.016); f_=orient(v,f_); v,f_=decimate(v,f_,2600); f_=orient(v,f_); simple(c,nm,toB(v),f_,c.rigidW(len(v),bo),np.c_[mix(hexc('#5a6a52'),hexc('#e4ead8'),sstep(.0,.22,np.abs(v[:,1]-yb))),np.full(len(v),.18)],N=sd.grad(v,.006),mat='hueso')
for m,q in((1,'L'),(-1,'R')):
    e=trimesh.creation.icosphere(2,1.); v=np.array(e.vertices); look=rot(-4,m*34,0); vv=v@look.T; c.pk.part('ojo'+q,c.m(toB(vv*fh.EYER+fh.EYE*[m,1,1])),vv,np.c_[v[:,0]*.5+.5,v[:,1]*.5+.5],np.array(e.faces),c.rigidW(len(v),'head'),mat='ojo',tex='ojo_farol',glow=.9)
# señuelo luminoso
s_=S(); from scipy.interpolate import CubicSpline
cs=CubicSpline(np.arange(5),np.array(LU)); xs=np.linspace(0,4,22); P_=cs(xs); s_.tube(P_,np.linspace(.085,.030,22),0); s_.cone(LU[0]-[0,.15,.0],LU[0]+[0,.12,0],.17,.08,.12)
v,f_=s_.mesh((-.4,.4,.2),(.4,2.3,2.3),.018); f_=orient(v,f_); v,f_=decimate(v,f_,900); f_=orient(v,f_)
def lW(X):
    W=np.zeros((len(X),len(c.bones))); from scipy.spatial import cKDTree
    i=xs[cKDTree(P_).query(X)[1]]; 
    for b in range(4): W[:,c.bones.index('luz%d'%b)]=np.clip(1-np.abs(i-(b+.5)),0,1)
    W[:,BI['head']]=np.clip(.5-i,0,1); W/=W.sum(1,keepdims=True); return W
simple(c,'vara',toB(v),f_,lW(v),np.c_[mix(TE*.8,hexc('#6d7a5a'),sstep(.8,2.,v[:,1])),np.full(len(v),.35)],mat='hueso')
b=LU[4]; e=trimesh.creation.icosphere(3,.165); v=np.array(e.vertices); simple(c,'farolillo',toB(v*[1,1.15,1]+b+[0,-.06,.06]),np.array(e.faces),c.rigidW(len(v),'luz3'),np.r_[hexc('#ffc14d'),.2],N=v/.165,mat='brillo',glow=5.,luz=1)
s_=S(); 
for i in range(7): a=i*.9; d=np.array([np.cos(a)*.6,-1,np.sin(a)*.6]); s_.tube([b+[0,-.15,.06],b+[0,-.15,.06]+d*.22,b+[0,-.12,.06]+d*[.32,.50,.32]],[.022,.016,.006],0)
v,f_=s_.mesh(b-[.45,.9,.4],b+[.45,.1,.5],.013); f_=orient(v,f_); v,f_=decimate(v,f_,700); f_=orient(v,f_); simple(c,'filamentos',toB(v),f_,c.rigidW(len(v),'luz3'),np.r_[hexc('#ffb040'),.3],mat='brillo',glow=1.6)
# aletas
fins=[]
def addfin(B,T,W=None,**k): v,f_,cc,nn=fin(B,T,**k); fins.append((v,f_,cc,nn,nearW(c,v) if W is None else W(v)))
for m,q in((1,'L'),(-1,'R')):
    a,b_=J['farm'+q],J['hand'+q]; ax=(b_-a)/np.linalg.norm(b_-a); out=np.array([m*.55,.25,-1.]); out-=ax*(out@ax); out/=np.linalg.norm(out); tt=np.linspace(.02,.72,6); ln=np.array([.5,1.05,1.25,1.1,.8,.4]); addfin([a+(b_-a)*x+out*.42 for x in tt],[a+(b_-a)*x+out*(.42+l)-ax*l*.55 for x,l in zip(tt,ln)],curl=ax*0+np.array([m*.12,0,0]))
    a,b_=J['calf'+q],J['foot'+q]; out=np.array([m*.35,.1,-1.]); out/=np.linalg.norm(out); tt=np.linspace(.12,.75,5); ln=np.array([.35,.75,.9,.7,.35]); addfin([a+(b_-a)*x+out*.52 for x in tt],[a+(b_-a)*x+out*(.52+l)+[0,-l*.5+.2,0] for x,l in zip(tt,ln)])
    # agallas-volante a los lados de la cabeza
    an=np.linspace(-1.15,1.25,7); Bp=[toB((m*1.0,-.05+.72*np.sin(x),-.38-.16*np.cos(x))) for x in an]; ln=np.array([.5,.8,1.0,1.1,1.05,.85,.5]); Tp=[toB((m*(1.0+.62*l),-.05+(.72+.62*l)*np.sin(x),-.50-.42*l)) for x,l in zip(an,ln)]; addfin(Bp,Tp,W=lambda v:c.rigidW(len(v),'head'),scal=.30,sag=.10*m,col0=(.16,.10,.18),col1=(.62,.22,.20),ray=(.09,.06,.08))
ys=np.linspace(J['neck'][1]-.35,PY+1.0,9); surfz=lambda y:c.V[:13380][(np.abs(c.V[:13380,1]-y)<.25)&(np.abs(c.V[:13380,0])<.3)][:,2].min(); Bp=[np.array([0,y,surfz(y)+.06]) for y in ys]; ln=np.array([.5,.9,1.15,1.2,1.1,.95,.75,.5,.25]); addfin(Bp,[p+np.array([0,.45*l,-l*.95]) for p,l in zip(Bp,ln)],scal=.28,sag=.06,col1=(.62,.22,.20),col0=(.10,.14,.18))
Bp=[toB((0,y,z)) for y,z in ((.95,.40),(1.10,.12),(1.14,-.22),(1.08,-.58),(.90,-.90),(.55,-1.16))]; ln=np.array([.25,.55,.75,.80,.65,.35]); addfin(Bp,[p+np.array([0,l*.95,-l*.55]) for p,l in zip(Bp,ln)],W=lambda v:c.rigidW(len(v),'head'),scal=.28,sag=.05,col1=(.62,.22,.20),col0=(.10,.14,.18))
o=0;VV=[];FF=[];CC=[];NN=[];WW=[]
for v,f_,cc,nn,w in fins: VV.append(v);FF.append(f_+o);CC.append(cc);NN.append(nn);WW.append(c.ext(w));o+=len(v)
simple(c,'aletas',np.vstack(VV),np.vstack(FF),np.vstack(WW),np.vstack(CC),N=np.vstack(NN),mat='aleta',doble=1)
# hombrera de caparazon con percebes, cinturon de cuerda y anzuelo
def obj(name,s_,lo,hi,h,tri,W,colf,mat='hueso',**k):
    v,f_=s_.mesh(lo,hi,h); f_=orient(v,f_); v,f_=decimate(v,f_,tri); f_=orient(v,f_); simple(c,name,v,f_,W(v) if callable(W) else c.rigidW(len(v),W),colf(v),N=s_.grad(v,.014),mat=mat,**k)
SH=lambda v:np.c_[mix(mix(hexc('#5a2a22'),hexc('#a8573a'),np.clip(.5+fbm(v,1.6,4,.6,3),0,1)),hexc('#cfc7b0'),.8*sstep(.12,.45,fbm(v,3.2,3,.6,5))),np.full(len(v),.42)]
for m,q in((1,'L'),(-1,'R')):
    U0=J['uarm'+q]+np.array([m*.18,.22,-.05]); s_=S()
    for i,(r,dy) in enumerate(((1.02,.18),(.92,-.22),(.80,-.60))): R=rot(0,0,-m*(18+20*i)); s_.push(); s_.ell(U0+[m*.26*i,dy,0],(r*.82,r*.62,r*.98),0,R=R); s_.ell(U0+[m*.26*i-m*.05,dy-.16,0],(r*.80,r*.60,r*.96),.05,'s',R=R); s_.pop('u',.02)
    r=np.random.default_rng(3+m)
    for i in range(9): a=r.uniform(-1.2,1.2); z=r.uniform(-.7,.7); p0=U0+np.array([m*(.35+.35*np.cos(a)),.48+.12*np.sin(a*2)-.25*abs(z),z]); d=np.array([m*.5,.8,z*.5]); d/=np.linalg.norm(d); h=.12+.16*r.random(); s_.cone(p0-d*.1,p0+d*h,.11,.055,.03); s_.cone(p0+d*h*.7,p0+d*(h+.1),.028,.038,.01,'s')
    for i in range(3): a=-.7+.7*i; p0=U0+np.array([m*.72,.25,a]); d=np.array([m*.9,.55,a*.35]); d/=np.linalg.norm(d); s_.tube([p0,p0+d*.28,p0+d*.52+[0,.10,0]],[.10,.06,.010],.03)
    obj('caparazon'+q,s_,U0-[1.7,1.6,1.4],U0+[1.7,1.5,1.4],.035,2600,'uarm'+q,SH)
sp,sW,_=shorts(c,PY+.95,PY-3.9,off=(.15,.46),folds=.06); y1=PY+.95
def shk(P,N,ao,p):
    n_=fbm(P,1.5,4,.55,4); band=P[:,1]>y1-.5; col=mix(hexc('#10262b'),hexc('#1f4a4d'),np.clip(.5+n_,0,1)); a=np.arctan2(P[:,2],np.abs(P[:,0])-1.1); wv=sstep(.0,.06,np.sin(P[:,1]*5.2+1.4*np.sin(a*3))-.55)*(np.abs(a)<.5)*(~band); col=mix(col,hexc('#c96a3a'),.8*wv); alg=sstep(.1,.5,fbm(P,2.0,4,.6,9)); col=mix(col,hexc('#2e3a1c'),.7*alg); tw=np.sin((P[:,1]*3.2+np.arctan2(P[:,2],P[:,0])*4.2)*3.6); col=np.where(band[:,None],mix(hexc('#6b5636'),hexc('#a98f60'),np.clip(.5+.5*tw,0,1)),col); return dict(color=np.clip(col,0,1)*(.35+.65*ao[:,None]),rough=np.where(band,.9,.38+.3*alg),metal=0.,height=lambda P,N:.022*fbm(P,(3,.8,3),3,.5,7)+(P[:,1]>y1-.5)*.045*(1+np.sin((P[:,1]*3.2+np.arctan2(P[:,2],P[:,0])*4.2)*3.6)))
n=c.tex('calzon',sp,shk,1024,ao_scene=fullsc,ao=(24,1.5,4),eps=.015); c.emit('calzon',sp,sW,tex=n,doble=1)
def shg(P,N,ao,p):
    n_=fbm(P,2.2,4,.55,6); a,b,i=worley(P,(4.2,3.4,4.2),4,.85); col=mix(hexc('#122a30'),hexc('#2d5a5a'),np.clip(.4+n_+.4*(i-.5),0,1)); col*=(1-.5*sstep(.14,.0,b-a))[:,None]; kn=sstep(.80,.60,np.hypot(P[:,0],(P[:,1]-1.62)))*(P[:,2]>.0); sh=mix(hexc('#6a2f24'),hexc('#b4633f'),np.clip(.5+n_*1.4,0,1)); col=mix(col,sh,kn); cuff=(np.abs(P[:,1]+.32)<.235)|(P[:,1]<-.86); tw=np.sin((P[:,1]*3.5+np.arctan2(P[:,2],P[:,0])*1.6)*9); col=np.where(cuff[:,None],mix(hexc('#5d4a2f'),hexc('#a08658'),np.clip(.5+.5*tw,0,1)),col); perc=sstep(.12,.4,fbm(P,3.4,3,.6,15))*(1-cuff); col=mix(col,hexc('#c8c2ae'),.6*perc)
    return dict(color=np.clip(col,0,1)*(.35+.65*ao[:,None]),rough=np.where(cuff,.9,.30+.25*perc+.1*i),metal=0.,height=lambda P,N:.035*sstep(.5,.05,worley(P,(4.2,3.4,4.2),4,.85)[0])+.05*sstep(.80,.66,np.hypot(P[:,0],(P[:,1]-1.62)))*(P[:,2]>.0)+.03*sstep(.12,.4,fbm(P,3.4,3,.6,15))+((np.abs(P[:,1]+.32)<.235)|(P[:,1]<-.86))*.03*np.sin((P[:,1]*3.5+np.arctan2(P[:,2],P[:,0])*1.6)*9))
c.gloves(shg,scale=1.14,offs=-.02)
for q in 'LR':
    s_=S(); 
    for x,h in((-.42,.34),(-.14,.46),(.14,.46),(.40,.34)): s_.tube([(x,1.95,.34),(x*1.05,2.22,.44),(x*1.1,2.22+h,.34)],[.12,.075,.010],0)
    v,f_=s_.mesh((-.75,1.7,.05),(.75,2.95,.75),.024); f_=orient(v,f_); v,f_=decimate(v,f_,700); f_=orient(v,f_); f2=f_ if q=='L' else f_[:,::-1]; simple(c,'puas'+q,c.gl(q,v),np.ascontiguousarray(f2),c.rigidW(len(v),'hand'+q),np.c_[mix(hexc('#8a4630'),hexc('#efe6cc'),sstep(2.05,2.6,v[:,1])),np.full(len(v),.3)],mat='hueso')
c.save(alto=2.08,cabeza=[float(x) for x in c.m(toB((0,.1,.5)))])
