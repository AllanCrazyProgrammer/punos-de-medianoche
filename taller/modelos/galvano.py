import numpy as np, body, gear, trimesh, sys, mh, os
from char import *
E2='expression/units/caucasian/'
t=body.macro(mus='maxmuscle',wt='maxweight',h=.6); k='macrodetails/universal-male-young-'; t[k+'maxmuscle-maxweight']=.75; t[k+'maxmuscle-averageweight']=.75; t[k+'averagemuscle-averageweight']=-.45
t.update({'head/head-square':.8,'head/head-rectangular':.4,'chin/chin-width-incr':1.,'chin/chin-prognathism-incr':.8,'chin/chin-prominent-incr':.7,'chin/chin-bones-incr':1.,'forehead/forehead-nubian-decr':.5,'nose/nose-width2-incr':.9,'nose/nose-hump-incr':1.,'nose/nose-scale-horiz-incr':.6,'neck/measure-neck-circ-incr':1.3,E2+'eyebrows-left-down':1.2,E2+'eyebrows-right-down':1.,E2+'mouth-open':.22,E2+'mouth-depression-retraction':.7,E2+'mouth-upward-retraction':.25,'mouth/mouth-angles-down':.7,'torso/torso-muscle-dorsi-incr':1.,'torso/torso-muscle-pectoral-incr':1.,'torso/measure-shoulder-dist-incr':1.,'torso/torso-vshape-incr':.5})
for a,w in {'cheek/cheek-bones-incr':.9,'eyes/eye-push1-in':.6,'eyes/eye-push2-in':.6,'arms/upperarm-muscle-incr':.8,'arms/upperarm-shoulder-muscle-incr':1.,'arms/lowerarm-muscle-incr':1.,'legs/upperleg-muscle-incr':.5}.items(): t.update(mh.both(a,w))
def sculpt(V,N,s):
    g=lambda c,r:np.exp(-(((V-np.array(c))/np.array(r))**2).sum(1)); s.eye=V[mh.groups()['helper-l-eye']].mean(0).copy(); H=np.zeros(len(V)); H[:13380]=1; J=s.J
    V=V+N*(H*.55*g((0,J['neck'][1]-.35,-.7),(2.2,1.0,1.2)))[:,None]
    # brazo derecho (x<0) mas grande: injerto
    w=s.W[:,[BI['farmR'],BI['uarmR']]]; c_=J['farmR']; V=V+N*(H*(.24*w[:,0]+.16*w[:,1]))[:,None]
    for m in (1,-1): V=V-np.array([0,0,1.])*(H*.12*g(s.eye*[m,1,1]+[0,0,.1],(.28,.18,.4)))[:,None]+N*(H*.09*g(s.eye*[m,1,1]+[0,.25,.2],(.36,.11,.3)))[:,None]
    return V
c=Char('galvano',t,sculpt); J=c.J; EY=c.eye; print({k:np.round(J[k],2) for k in ('head','neck','spine3','pelvis','handL','uarmL')},'ojo',EY)
# ---------- parches de piel: voronoi con semillas propias
TON=[hexc(x) for x in ('#8d8a86','#7f8a91','#a08c78','#8a7a86','#94907c','#6f7780','#a5937f','#85807d','#7a6a70')]
SEED=[((0,J['neck'][1]-2.2,1.6),0),((1.9,J['neck'][1]-1.7,1.2),2),((-2.0,J['neck'][1]-2.3,1.0),1),((.3,J['pelvis'][1]+1.6,1.5),4),((-1.3,J['pelvis'][1]+2.7,1.0),3),((1.6,J['pelvis'][1]+2.6,.6),5),
 ((0,J['neck'][1]-1.2,-1.6),7),((1.7,J['neck'][1]-2.4,-1.4),1),((-1.7,J['neck'][1]-2.6,-1.4),6),((0,J['pelvis'][1]+1.8,-1.2),0),
 (J['uarmL'],0),(J['uarmL']*.35+J['farmL']*.65,6),(J['farmL']*.55+J['handL']*.45,3),(J['uarmR']+[-.2,0,0],2),(J['uarmR']*.25+J['farmR']*.75,8),(J['farmR']*.4+J['handR']*.6,8),
 (J['thighL']+[.3,-2.2,.5],2),(J['calfL']+[.1,-1.6,0],5),(J['thighR']+[-.3,-2.5,.5],1),(J['calfR']+[-.1,-1.2,0],0),(J['footR'],3),(J['footL'],4)]
def patch(P,seeds,seed=1,warp=.30,wf=.55):
    Q=P+warp*np.stack([fbm(P,wf,3,.5,seed+i) for i in range(3)],1)*2; S_=np.array([s[0] for s in seeds],np.float32); T_=np.array([s[1] for s in seeds]); d=np.stack([((Q-s)**2).sum(1) for s in S_],1); o=np.argpartition(d,1,axis=1)[:,:2]; r=np.arange(len(P)); a,b=o[:,0],o[:,1]; sw=d[r,a]>d[r,b]; a,b=np.where(sw,b,a),np.where(sw,a,b)
    D=S_[b]-S_[a]; L_=np.linalg.norm(D,axis=1)+1e-6; bd=(d[r,b]-d[r,a])/(2*L_); return T_[a],bd,D/L_[:,None],a,b
def stitch(P,N,bd,D,a,b,pitch=.17,ln=.115,wd=.020):
    """puntadas perpendiculares a la costura"""
    T=np.cross(N,D); k=np.linalg.norm(T,axis=1,keepdims=True); T=T/(k+1e-6); Dt=np.cross(T,N); sgn=np.where(a<b,1.,-1.); u=(P*T).sum(1)*sgn/pitch; i=np.floor(u); f_=(u-i-.5)*pitch; x=bd*sgn; sl=.18*x*np.sign(hsh2(i)-.5); w=np.abs(f_-sl); on=(np.abs(x)<ln*(.75+.5*hsh2(i+3))); m=on*sstep(wd*1.5,wd*.6,w); hole=np.exp(-(((np.abs(x)-ln)/.022)**2+(w/.024)**2)); return m,hole
def hsh2(i): x=np.sin(i*12.9898+4.1)*43758.5453; return x-np.floor(x)
def skin(P,N,ao,seeds,seed=1,warp=.3,wf=.55,sc_=1.):
    tone,bd,D,a,b=patch(P,seeds,seed,warp,wf); col=np.array(TON)[tone]; n=fbm(P*sc_,1.2,5,.55,seed+7); n2=fbm(P*sc_,5,4,.55,seed+9); col=col*(1+.22*n+.18*n2)[:,None]
    ve=ridged(P*sc_+.25*np.stack([fbm(P*sc_,1.6,2,.5,40+i) for i in range(3)],1),(.95,.7,.95),3,.5,seed+11); vein=sstep(.80,.97,ve); col=mix(col,hexc('#4a5670'),.42*vein); br=sstep(.12,.55,fbm(P*sc_,.75,3,.5,seed+15)); col=mix(col,hexc('#5b4058'),.45*br); red=sstep(.26,.0,bd); col=mix(col,hexc('#7a3a38'),.55*red); col=mix(col,hexc('#2a1012'),.85*sstep(.028,.008,bd)); st,ho=stitch(P,N,bd,D,a,b); col=mix(col,hexc('#120e0d'),np.clip(st+.8*ho,0,1)); return np.clip(col,0,1)*(np.array([.42,.36,.36])+np.array([.58,.64,.64])*ao[:,None]),bd,st,vein
def hskin(P,N,seeds,seed=1,warp=.3,wf=.55,sc_=1.):
    tone,bd,D,a,b=patch(P,seeds,seed,warp,wf); st,ho=stitch(P,N,bd,D,a,b); ve=ridged(P*sc_+.25*np.stack([fbm(P*sc_,1.6,2,.5,40+i) for i in range(3)],1),(.95,.7,.95),3,.5,seed+11); f1,f2,_=worley(P*sc_,13,seed); puck=.018*np.sin(fbm(P,2,2,.5,3)*8+bd*30)*sstep(.24,.03,bd)
    return .045*sstep(.03,.16,bd)*0+.030*np.exp(-((bd-.06)/.04)**2)-.050*sstep(.030,.0,bd)+.034*st-.03*ho+.016*sstep(.80,.98,ve)+puck+.006*sstep(.0,.30,f2-f1)/sc_+.010*fbm(P,2.6,3,.5,6)
neckY=J['head'][1]-.75; bf=c.faces(lambda P,W: W[[BI['handL'],BI['handR']]].sum()<.55 and P[1]<neckY); bp_,bW,vi=c.sub(bf,body_uv)
fullsc=c.scene()
NIP=[(m*1.05,J['spine3'][1]+1.35,1.6) for m in(1,-1)]
CY=J['spine3'][1]+1.0
def strap(P):
    """correas cruzadas: distancia al eje y parametro"""
    a=(P[:,0]-(P[:,1]-CY)*.62)*.85; b=(P[:,0]+(P[:,1]-CY)*.62)*.85; ok=(P[:,1]>CY-2.6)&(P[:,1]<J['neck'][1]-.15)&(np.abs(P[:,0])<2.1); belt=(P[:,1]-(CY-.05))*1.0; d=np.where(ok,np.minimum(np.abs(a),np.abs(b)),9.); return d
def shade_body(P,N,ao,p):
    W=p.attr(bW); arm=W[:,[BI['uarmL'],BI['uarmR'],BI['farmL'],BI['farmR']]].sum(1)>.55
    col,bd,st,ve=skin(P,N,ao,SEED); f_=fbm(P,3,3,.5,2); d=np.where(arm,9.,strap(P)); s=sstep(.235,.215,d); lt=mix(hexc('#2a1a12'),hexc('#4e3322'),np.clip(.5+fbm(P,2.5,4,.6,70),0,1)); lt=lt*(1-.45*sstep(.15,.21,d))[:,None]; sh=sstep(.36,.22,d)*(1-s); col=col*(1-.65*sh)[:,None]; col=mix(col,lt*(.45+.55*ao[:,None]),s); u=P[:,1]/.42; rv=np.hypot((u-np.round(u))*.42,d)<.055; col=np.where((rv&(s>.5))[:,None],hexc('#8c8478'),col)
    def height(P,N): d=np.where(arm,9.,strap(P)); s=sstep(.24,.20,d); u=P[:,1]/.42; r=np.hypot((u-np.round(u))*.42,d); return hskin(P,N,SEED)*(1-s)+s*(.075+.008*fbm(P,9,3,.6,71)-.012*np.exp(-((d-.17)/.012)**2)+.03*np.sqrt(np.clip(1-(r/.06)**2,0,1)))
    return dict(color=col,rough=np.clip(np.where(s>.5,.55,.50+.16*f_+.2*st-.06*ve),0,1),metal=np.where(rv&(s>.5),1.,0.),height=height)
n=c.tex('cuerpo',bp_,shade_body,2048,q=80,qn=82,ao_scene=fullsc,ao=(32,2.0,4),eps=.010); c.emit('cuerpo',bp_,bW,tex=n,sss=.8)
# ---------- cabeza
hf=c.faces(lambda P,W: P[1]>=neckY-.02); hp,hW,_=c.sub(hf,head_uv); HS_=[((.5,EY[1]+.9,.9),0),((-.55,EY[1]+.95,.8),2),((.55,EY[1]-.55,1.0),5),((-.5,EY[1]-.7,1.1),0),((0,EY[1]+.5,-.9),1),((.7,EY[1]-.4,-.2),7),((-.7,EY[1]-.4,-.2),3),((0,EY[1]-1.7,.6),6),((0,EY[1]-1.6,-.6),0)]
_ot=hp.texels
def tx(*a,**k): r=_ot(*a,**k); hp.UVt=hp.attr(hp.UV); return r
hp.texels=tx
lipc=c.V[mh.groups()['helper-upper-teeth']].mean(0)
def shade_head(P,N,ao,p):
    col,bd,st,ve=skin(P,N,ao,HS_,21,.22,1.0,1.7); d=np.minimum(np.linalg.norm((P-EY)*[1,1.3,1],axis=1),np.linalg.norm((P-EY*[-1,1,1])*[1,1.3,1],axis=1)); col=mix(col,hexc('#3a2530'),.75*sstep(.40,.17,d)); lp=np.exp(-(((P[:,1]-lipc[1]+.02)/.17)**2+(P[:,0]/.42)**2)**2)*sstep(.9,1.3,P[:,2]); col=mix(col,hexc('#4a3238'),.7*lp); ins=(p.UVt[:,0]>.55); col=np.where(ins[:,None],hexc('#1a0d0f'),col); stb=sstep(-.2,.5,fbm(P,(18,18,18),2,.6,5))*np.exp(-(((P[:,1]-lipc[1])/.75)**2))*sstep(.3,.9,P[:,2]); col=mix(col,hexc('#3d3b3c'),.22*stb)
    kb=sstep(neckY+.62,neckY+.12,P[:,1])*(~ins); cb,_,_,_=skin(P,N,ao,SEED); col=mix(col,cb,kb)
    def height(P,N): k=sstep(neckY+.62,neckY+.12,P[:,1]); return hskin(P,N,HS_,21,.22,1.0,1.7)*.62*(1-k)+hskin(P,N,SEED)*k
    return dict(color=col,rough=np.where(ins,.35,np.clip(.48+.2*st-.10*lp,0,1)),metal=0.,height=height)
n=c.tex('cabeza',hp,shade_head,1536,q=85,qn=85,ao_scene=fullsc,ao=(40,1.0,3),eps=.007); c.emit('cabeza',hp,hW,tex=n,sss=.8)
dentadura(c,h=.17,w=.066,n=10,miss=.2,colores=('#4a3a22','#b5a375'))
# ojo derecho lechoso + monoculo de laton con filamento
def orb(m,colf,r,off=0,**k):
    e=trimesh.creation.icosphere(3,r); v=np.array(e.vertices); simple(c,'ojo'+('L' if m>0 else 'R'),v+EY*[m,1,1]+[0,0,off],np.array(e.faces),c.rigidW(len(v),'head'),colf(v/r),N=v/r,**k)
def milk(v): r=np.hypot(v[:,0],v[:,1]); col=mix(hexc('#c9c4b4'),hexc('#8fa3ad'),sstep(.48,.42,r)*(v[:,2]>0)); col=mix(col,hexc('#5d6f7c'),sstep(.20,.14,r)*(v[:,2]>0)); col=mix(col,hexc('#8a3a34'),.5*sstep(.6,.95,r)); return np.c_[col,np.full(len(v),.10)]
orb(-1,milk,.185,-.045,mat='hueso')
def obj(name,s_,lo,hi,h,tri,bone,colf,mat,M=np.eye(3),o=(0,0,0),W=None,**k):
    v,f_=s_.mesh(lo,hi,h); f_=orient(v,f_); v,f_=decimate(v,f_,tri); f_=orient(v,f_); N=s_.grad(v,.012); cc=colf(v); X=v@np.asarray(M).T+np.array(o); simple(c,name,X,f_,c.rigidW(len(v),bone) if W is None else W(X),cc,N=N@np.asarray(M).T,mat=mat,**k)
BR=lambda v:np.c_[mix(hexc('#b8823a'),hexc('#3f5a48'),np.clip(sstep(.02,.45,fbm(v,3.5,4,.6,4)),0,.75)),.34+.35*sstep(.0,.5,fbm(v,4,4,.6,5))]
IR=lambda v:np.c_[mix(hexc('#55504c'),hexc('#6b3f26'),np.clip(sstep(-.05,.4,fbm(v,3,4,.6,8)),0,.9)),.45+.3*sstep(.0,.5,fbm(v,4,4,.6,5))]
R90=rot(90,0,0) # eje Y -> Z
e=EY+np.array([.015,.0,.10]); s_=S(); s_.cyl(e+[0,0,.06],.285,.13,.03,0,R=R90); s_.cyl(e+[0,0,.16],.215,.2,.02,.01,'s',R=R90); s_.tor(e+[0,0,.18],.262,.035,.01,R=R90); s_.tor(e+[0,0,-.02],.300,.040,.02,R=R90)
for i in range(6): a=i*1.047; s_.ell(e+[np.cos(a)*.285,np.sin(a)*.285,.03],.035,.01)
s_.tube([e+[.24,.10,-.02],e+[.45,.30,-.35],e+[.52,.42,-1.0]],[.045,.05,.05],.02); obj('monoculo',s_,e+[-.45,-.45,-1.4],e+[.85,.75,.45],.016,2600,'head',BR,'hierro')
e2=trimesh.creation.icosphere(2,.205); v=np.array(e2.vertices)*[1,1,.35]; simple(c,'ojoL',v+e+[0,0,.06],np.array(e2.faces),c.rigidW(len(v),'head'),np.c_[mix(hexc('#0d4a8a'),hexc('#d8f4ff'),sstep(.17,.03,np.hypot(v[:,0],v[:,1]))),np.full(len(v),.1)],mat='brillo',glow=2.4,ojo=1)
# corona de cobre atornillada al craneo con electrodos
top=c.V[:13380][c.V[:13380,1].argmax()]; cr=np.array([0,EY[1]+.62,.18]); s_=S(); ring=[]
for i in range(41):
    a=i/40*6.2832; x,z=np.sin(a),np.cos(a); # apoyar en la piel
    lo_,hi_=.3,2.0; ring.append((x,z))
import trimesh as tm
hm=tm.Trimesh(c.V,np.array([q for i in hf for q in (c.F[i][:3],[c.F[i][0],c.F[i][2],c.F[i][3]])]),process=False)
def surf(o,d): 
    loc,_,_=hm.ray.intersects_location([np.array(o)+np.array(d)*3.],[-np.array(d)]); return loc[np.argmax((loc-o)@np.array(d))] if len(loc) else np.array(o)
pts=[surf(cr+[0,.12*z,0],[x,0,z])+np.array([x,0,z])*.03 for x,z in ring]; s_.tube(pts,.062,.0); s_.tube([p+[0,.12,0] for p in pts],.030,.0); s_.tube([p-[0,.10,0] for p in pts],.026,.0)
tips=[]
for a,h,ti in ((.0,.0,.55),(1.05,.55,.8),(-1.05,.55,.8),(2.3,.7,.7),(-2.3,.7,.7)):
    d=np.array([np.sin(a)*np.cos(.75),np.sin(.75),np.cos(a)*np.cos(.75)]); p0=surf([0,EY[1]+.35,.1],d); s_.cone(p0-d*.05,p0+d*.13,.115,.085,.0); s_.cone(p0,p0+d*.40,.040,.034,.02); s_.ell(p0+d*.42,.075,.02); s_.tor(p0+d*.22,.075,.022,.01,R=np.stack([np.cross(d,[0,0,1.])/np.linalg.norm(np.cross(d,[0,0,1.])),d,np.cross(np.cross(d,[0,0,1.])/np.linalg.norm(np.cross(d,[0,0,1.])),d)],1)); tips.append(p0+d*.42)
obj('corona',s_,(-1.6,EY[1]+.1,-1.6),(1.6,EY[1]+2.4,2.1),.022,5200,'head',BR,'hierro')
# grapas de hierro en frente y menton
s_=S()
for (x,y),an in (((-.30,EY[1]+.62),20),((-.36,EY[1]+.80),15),((.62,EY[1]-.62),-60),((.55,EY[1]-.80),-55),((-.1,lipc[1]-.62),80)):
    p0=surf([0,y,.2],np.array([x,0,1.])/np.linalg.norm([x,0,1.])); R=rot(0,np.degrees(np.arctan2(x,1.2)),an); a_,b_=p0+R@np.array([-.10,0,.03]),p0+R@np.array([.10,0,.03]); s_.tube([a_-R@np.array([0,0,.08]),a_,b_,b_-R@np.array([0,0,.08])],.020,.0)
obj('grapas',s_,(-1.1,lipc[1]-1.,.2),(1.1,EY[1]+1.1,2.3),.014,900,'head',IR,'hierro')
# ---------- espalda: bobina, valvulas y arnes
bk=np.array([0,J['spine3'][1]+1.9,-2.05]); s_=S(); s_.box(bk+[0,0,.05],(1.05,.95,.22),.10,0); s_.box(bk+[0,0,-.12],(.85,.75,.16),.05,.02); 
for m in(1,-1):
    s_.cyl(bk+[m*.62,.05,-.36],.27,.62,.03,.02); 
    for j in range(7): s_.tor(bk+[m*.62,-.42+.16*j,-.36],.285,.045,.0)
    s_.ell(bk+[m*.62,1.0,-.36],.19,.03); s_.cone(bk+[m*.62,.6,-.36],bk+[m*.62,1.0,-.36],.07,.05,.02)
for i in range(4):
    for j in (0,1): s_.ell(bk+[-.75+.5*i,-.78+1.6*j,-.16],.05,.0)
obj('bobina',s_,bk+[-1.4,-1.3,-.95],bk+[1.4,1.5,.5],.030,5600,'spine3',BR,'hierro')
s_=S()
for m in(1,-1): s_.cyl(bk+[m*.18,.0,-.33],.125,.42,.06,0)
v,f_=s_.mesh(bk+[-.5,-.7,-.6],bk+[.5,.7,.0],.02); f_=orient(v,f_); v,f_=decimate(v,f_,700); f_=orient(v,f_); q_=(v-bk)[:,1]; simple(c,'valvulas',v,f_,c.rigidW(len(v),'spine3'),np.c_[mix(hexc('#123a66'),hexc('#bfeaff'),np.exp(-((np.abs(np.sin(q_*22)))/.45)**2)),np.full(len(v),.1)],mat='brillo',glow=2.0)
# cables de cobre a los hombros y brazos
s_=S()
def Wc(X):
    W=np.zeros((len(X),len(c.bones)))
    for q in 'LR':
        m=1 if q=='L' else -1; a=J['uarm'+q]; w=sstep(.9,2.3,X[:,0]*m); f_=sstep(0,1.2,((X-J['farm'+q])@((J['hand'+q]-J['farm'+q])/np.linalg.norm(J['hand'+q]-J['farm'+q])))+.5)*(X[:,0]*m>1.5); W[:,BI['uarm'+q]]+=w*(1-f_); W[:,BI['farm'+q]]+=w*f_
    W[:,BI['spine3']]=np.clip(1-W.sum(1),0,1); return W/W.sum(1,keepdims=True)
for m,q in((1,'L'),(-1,'R')):
    U_,Fa,Ha=J['uarm'+q],J['farm'+q],J['hand'+q]; bkx=np.array([0,0,-1.]); r_=1.25 if m<0 else 1.05
    for j,(dy,rr) in enumerate(((0,.075),(.22,.055))):
        pts=[bk+[m*(.85),.35+dy,-.05],bk+[m*(1.5),.75+dy,.15],U_+np.array([m*.25,.62+dy*.4,-.95]),U_*.55+Fa*.45+np.array([m*.25,.25,-1.05*r_]),Fa+np.array([m*.12,.12-dy*.5,-.88*r_]),Fa*.45+Ha*.55+np.array([m*.35,.25,-.68*r_]),Fa*.18+Ha*.82+np.array([m*.18,.28-dy,-.52*r_])]
        from scipy.interpolate import CubicSpline
        P_=np.array(pts); tt=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P_,axis=0),axis=1))]; cs=CubicSpline(tt,P_); xs=np.linspace(0,tt[-1],34); s_.tube(cs(xs),rr,.0)
v,f_=s_.mesh((-7.5,J['handL'][1]-1,-3.2),(7.5,J['uarmL'][1]+2.2,2.8),.045); v,f_=keep_largest(v,f_,.02); f_=orient(v,f_); v,f_=decimate(v,f_,5200); f_=orient(v,f_); simple(c,'cables',v,f_,Wc(v),np.c_[mix(hexc('#a3622c'),hexc('#191615'),(np.sin(v[:,1]*9+v[:,0]*9)>-.55)[:].astype(float)),np.full(len(v),.42)],N=s_.grad(v,.02),mat='hueso')
# muñequeras de hierro remachado
for m,q in((1,'L'),(-1,'R')):
    a,b=J['farm'+q],J['hand'+q]; ax=(b-a)/np.linalg.norm(b-a); L_=np.linalg.norm(b-a); up_=np.array([0,1.,0]); x_=np.cross(ax,up_); x_/=np.linalg.norm(x_); R=np.stack([x_,ax,np.cross(x_,ax)],1); s_=S(); r0=.98 if m<0 else .84; s_.cyl((0,0,0),r0,.42,.06,0); s_.cyl((0,0,0),r0-.12,.7,.0,.02,'s')
    for y in(-.33,.33): s_.tor((0,y,0),r0-.01,.055,.02)
    for i in range(9): an=i*.698; s_.ell((np.cos(an)*r0,0,np.sin(an)*r0),.07,.015)
    obj('brazal'+q,s_,(-1.25,-.6,-1.25),(1.25,.6,1.25),.034,1900,'farm'+q,IR,'hierro',M=R,o=a+ax*L_*.60)
# ---------- pantalon de lona y guantes remachados
sp,sW,_=shorts(c,J['pelvis'][1]+.75,J['pelvis'][1]-4.4,off=(.16,.50),folds=.06)
y1=J['pelvis'][1]+.75
def sh_short(P,N,ao,p):
    n_=fbm(P,1.4,4,.5,4); band=P[:,1]>y1-.62; col=mix(hexc('#26282b'),hexc('#43464a'),np.clip(.5+n_,0,1)); st=np.abs(np.arctan2(P[:,2],np.abs(P[:,0])-1.1))<.30; col=np.where((st&~band)[:,None],hexc('#a87a2f')*(.85+.4*n_[:,None]),col); hz=(np.floor((P[:,1]+P[:,2])/.30)%2==0)&st&~band; col=np.where(hz[:,None],hexc('#191a1c'),col); col=np.where(band[:,None],hexc('#3a2618')*(1+.5*n_[:,None]),col); burn=sstep(.10,.5,fbm(P,1.9,4,.6,9)); col=mix(col,hexc('#0e0c0b'),.7*burn)
    return dict(color=np.clip(col,0,1)*(.35+.65*ao[:,None]),rough=.82-.2*band,metal=0.,height=lambda P,N:.020*fbm(P,(3,.8,3),3,.5,7)+.0022*np.sin(P[:,0]*120)*np.sin(P[:,1]*120)+.03*(P[:,1]>y1-.62))
n=c.tex('calzon',sp,sh_short,1024,ao_scene=fullsc,ao=(24,1.5,4),eps=.015); c.emit('calzon',sp,sW,tex=n,doble=1)
def sh_glove(P,N,ao,p):
    n_=fbm(P,2.2,4,.55,6); wear=sstep(.1,.5,fbm(P,4.5,4,.6,3)); plate=sstep(.0,.05,.62-np.hypot(P[:,0]/1.0,(P[:,1]-1.62)/1.02))*(P[:,2]>.02); cop=(np.abs(P[:,1]+.32)<.235)|(P[:,1]<-.86); col=mix(hexc('#2b1c13'),hexc('#4d3524'),np.clip(.5+n_,0,1)); gr=sstep(-.05,.4,fbm(P,3,4,.6,8)); pc=mix(hexc('#5a5450'),hexc('#6e4028'),.8*gr); cc=mix(hexc('#b8773a'),hexc('#3f6a55'),.7*gr); m_=plate>.5; col=np.where(m_[:,None],pc,col); col=np.where(cop[:,None],cc,col)
    def height(P,N):
        q=np.hypot(P[:,0]/1.0,(P[:,1]-1.62)/1.02); k=(P[:,2]>.02); pl=sstep(.62,.585,q)*k; a=np.arctan2(P[:,1]-1.62,P[:,0]); u=a/.52; r=np.hypot((u-np.round(u))*.52*.54,(q-.54)); return gear.glove_height(P,N)*(1-pl)+.06*pl+.03*np.sqrt(np.clip(1-(r/.045)**2,0,1))*k+.004*fbm(P,7,3)
    return dict(color=col*(.35+.65*ao[:,None]),rough=np.where(m_|cop,.38+.3*gr,.55+.2*wear),metal=np.where(m_|cop,1-.6*gr,0.),height=height)
c.gloves(sh_glove,scale=1.28,offs=-.02)
for q in 'LR':
    s_=S()
    for x in (-.36,.36): s_.cone((x,2.05,.30),(x,2.42,.36),.10,.075,0); s_.ell((x,2.48,.37),.105,.02); s_.tor((x,2.24,.33),.115,.03,.01)
    v,f_=s_.mesh((-.6,1.8,.05),(.6,2.75,.65),.022); f_=orient(v,f_); v,f_=decimate(v,f_,900); f_=orient(v,f_); X=c.gl(q,v); f2=f_ if q=='L' else f_[:,::-1]; simple(c,'polos'+q,X,np.ascontiguousarray(f2),c.rigidW(len(v),'hand'+q),BR(v),mat='hierro')
mt=lambda p:[round(float(x),4) for x in c.m(p)]
c.save(alto=2.25,cabeza=mt(EY*[0,1,1]),chispas=[dict(h='head',p=mt(p)) for p in tips]+[dict(h='spine3',p=mt(bk+[m_*.62,1.05,-.36])) for m_ in(1,-1)])
