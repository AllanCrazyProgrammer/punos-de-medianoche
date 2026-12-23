"""Tizon, el jinete sin cabeza: cuerpo de ceniza con brasas, ropa de montar y su calabaza."""
import numpy as np, body, gear, trimesh, sys, mh
from char import *
import calabaza as K
from scipy.spatial import cKDTree
from collections import Counter
t=body.macro(mus='maxmuscle',wt='averageweight',h=.95,ideal=.7); k='macrodetails/universal-male-young-'; t[k+'maxmuscle-averageweight']=.62; t[k+'averagemuscle-averageweight']=.38
t.update({'torso/torso-vshape-incr':1.,'torso/measure-shoulder-dist-incr':.9,'torso/torso-muscle-dorsi-incr':.6,'neck/measure-neck-circ-incr':.8})
for a,w in {'arms/upperarm-shoulder-muscle-incr':.7,'arms/lowerarm-muscle-incr':.6}.items(): t.update(mh.both(a,w))
c=Char('tizon',t); J=c.J; NY=J['neck'][1]; PY=J['pelvis'][1]; SY=J['spine3'][1]; fullsc=c.scene(); QUE=set(sys.argv[1:]) # partes a rehacer; sin argumentos, todas
print({k:np.round(J[k],2).tolist() for k in ('pelvis','spine3','neck','head','uarmL','farmL','handL','calfL','footL','toeL')})
CORTE=NY+.10                                   # altura del corte
CC=np.array([0,14.26,.50])                     # centro de la calabaza cuando va en el cuello
J['head']=CC+[0,-1.02,-.10]; c.T['head']=CC+[0,1.2,0]; J['jaw']=CC+[0,-.34,-1.02]; c.T['jaw']=CC+[0,-.5,1.2]
LUM=[1.0,.235,.022]
ASH=[hexc(x) for x in ('#4b4644','#2a2728','#6f6862','#171416')]
# ---------- piel de ceniza con brasa bajo las grietas
def calor(P):
    """cuanto arde cada punto: mucho junto al cuello, algo en el corazon y en los puños"""
    d=np.linalg.norm((P-np.array([0,CORTE,.25]))*[1,.72,1],axis=1); h=np.exp(-(d/2.3)**2)*1.15; h=h+.55*np.exp(-(np.linalg.norm(P-np.array([.7,NY-2.3,1.3]),axis=1)/1.5)**2)
    for q in 'LR': h=h+.75*np.exp(-(np.linalg.norm(P-J['hand'+q],axis=1)/2.1)**2)+.30*np.exp(-(np.linalg.norm(P-J['farm'+q],axis=1)/1.6)**2)
    return np.clip(h,0,1.1)
def venas(P):
    W=P+.34*np.stack([fbm(P,.85,3,.5,80+i) for i in range(3)],1); a,b,_=worley(W*[1,.62,1],1.05,33,1.); c_,d,_=worley(W*[1,.8,1]+7,2.7,37,1.); return b-a,d-c_
def piel(P,N,ao,p):
    n=fbm(P,1.1,5,.55,3); n2=fbm(P,4.6,4,.55,5); h=calor(P); e1,e2=venas(P); m=sstep(-.30,.20,fbm(P,.7,2,.5,11)+.55*h-.15)
    col=mix(ASH[1],ASH[0],np.clip(.5+1.2*n+.35*n2,0,1)); col=mix(col,ASH[2],.55*sstep(.08,.45,n2+.4*n)); col=mix(col,ASH[3],.75*sstep(.15,.55,fbm(P,2.1,4,.6,9)+.35*h)); 
    fl=worley(P,3.4,51,1.); esc=sstep(.02,.16,fl[1]-fl[0]); col=col*(.72+.28*esc)[:,None]; col=mix(col,hexc('#8d847b'),.30*sstep(.55,.95,N[:,1])*sstep(-.1,.3,n2))
    q=np.clip(h*1.25,.0,1); c1=sstep(.060,.010,e1)*m; c2=sstep(.040,.006,e2)*m*sstep(.18,.55,h); bo=np.clip(sstep(.17,.03,e1)*m*.8+sstep(.10,.02,e2)*m*q*.5,0,1); col=mix(col,hexc('#0c0807'),.82*bo); lu=np.clip(c1*(.16+.72*q)+c2*q*.55,0,1); lu=np.clip(lu+.70*sstep(CORTE-.42,CORTE-.02,P[:,1]+.10*n2)*(np.abs(P[:,0])<1.6),0,.72)
    def alto(P,N):
        e1,e2=venas(P); h=calor(P); m=sstep(-.30,.20,fbm(P,.7,2,.5,11)+.55*h-.15); f=worley(P,3.4,51,1.); return -.055*sstep(.085,.0,e1)*m-.024*sstep(.05,.0,e2)*m*np.clip(h*1.3,0,1)+.016*sstep(.20,.09,e1)*m+.012*sstep(.0,.20,f[1]-f[0])+.014*fbm(P,5,4,.55,21)+.010*ridged(P,(4,1.6,4),3,.5,22)
    return dict(color=np.clip(col,0,1)*(.40+.60*ao[:,None]),rough=np.clip(.80+.14*n2-.10*bo,.3,1),metal=lu,height=alto)
def sincabeza(W):
    """nada de la ropa ni de la piel sigue a la calabaza"""
    W=W.copy(); W[:,BI['neck']]+=W[:,BI['head']]+W[:,BI['jaw']]; W[:,BI['head']]=0; W[:,BI['jaw']]=0; return W
def tapada(P,W):
    """piel que siempre queda bajo la ropa"""
    a=W[[BI[x] for x in('uarmL','uarmR','farmL','farmR','handL','handR')]].sum(); return P[1]<PY+.35 or (a<.30 and PY+.35<=P[1]<NY-1.1 and not (P[2]>-.05 and abs(P[0])<1.75) and abs(P[0])<2.5)
bf=c.faces(lambda P,W: W[[BI['handL'],BI['handR']]].sum()<.55 and P[1]<CORTE and P[1]>-2.6 and not tapada(P,W)); bp_,bW,_=c.sub(bf,body_uv); bW=sincabeza(bW)
# los vertices del borde del corte se acomodan a una altura dispareja, como carne arrancada
bnd=lambda fi:(lambda e:np.array(sorted({v for k,q in e.items() if q==1 for v in k})))(Counter(tuple(sorted(x)) for f in [c.F[i] for i in fi] for x in zip(f,f[1:]+f[:1])))
if not QUE or 'cuerpo' in QUE: n=c.tex('cuerpo',bp_,piel,2048,q=80,qn=72,ao_scene=fullsc,ao=(32,2.0,4),eps=.010)
c.emit('cuerpo',bp_,bW,tex='tizon_cuerpo',sss=.25,lum=LUM)
# ---------- muñon: anillo de carbon alrededor de un pozo de brasas
bo_=bnd(c.faces(lambda P,W: P[1]<CORTE)); ng=c.V[bo_]; ng=ng[(ng[:,1]>CORTE-.8)&(np.abs(ng[:,0])<2)]; ngy=ng[:,1].mean(); NC=np.array([0,ngy,(ng[:,2].min()+ng[:,2].max())/2]); RXn=(ng[:,0].max()-ng[:,0].min())/2; RZn=(ng[:,2].max()-ng[:,2].min())/2; print('cuello',NC.round(2),RXn.round(2),RZn.round(2),ng[:,1].min().round(2),ng[:,1].max().round(2))
s_=S(); s_.push(); R_=np.random.default_rng(41); kt=cKDTree(ng); NA=34
for i in range(NA):   # astillas de carbon, como tronco quemado: altas atras y a los lados, bajas al frente
    a=i*2*np.pi/NA+R_.normal(0,.05); d=np.array([np.sin(a),0,np.cos(a)]); p=NC+d*[RXn,0,RZn]; p[1]=ng[kt.query(p)[1]][1]; hh=(.20+.42*R_.random()**1.5)*(1.12-.78*max(0,np.cos(a))); o=.10+.12*R_.random(); s_.cone(p-d*.05-[0,.30,0],p+[0,.03,0]-d*.02,.13,.135+.03*R_.random(),.07); s_.cone(p+[0,.0,0]-d*.02,p+d*o+[0,hh,0]+np.array([R_.normal(0,.05),0,R_.normal(0,.05)]),.125+.03*R_.random(),.022,.045)
s_.cone(NC+[0,-.7,0],NC+[0,-.12,0],(RXn+RZn)*.44,(RXn+RZn)*.45,.10); s_.pop('u',.0); s_.ell(NC+[0,.22,0],(RXn*.76,.40,RZn*.76),.08,'s')
for i in range(34):
    r=R_.random(5); a=r[0]*6.283; q=np.sqrt(r[1])*.56; s_.ell(NC+[np.sin(a)*q,-.10+.14*r[2],np.cos(a)*q],.09+.09*r[3],.015)
v,f_=s_.mesh(NC+[-1.35,-.42,-1.35],NC+[1.35,.95,1.35],.026); v,f_=keep_largest(v,f_,.05); f_=orient(v,f_); v,f_=decimate(v,f_,2200); f_=orient(v,f_); d=v-NC; rr=np.hypot(d[:,0]/RXn,d[:,2]/RZn); n1=fbm(v,3.1,4,.6,5); hot=sstep(.86,.45,rr)*np.clip(.62+.9*n1,0,1); NN=s_.grad(v,.02); dentro_=sstep(.1,-.5,(NN[:,0]*d[:,0]+NN[:,2]*d[:,2])/(np.hypot(d[:,0],d[:,2])+.01))*sstep(.65,.05,d[:,1]); ec=worley(v+.2*np.stack([fbm(v,1.6,2,.5,70+i) for i in range(3)],1),2.3,71,1.); hot=np.clip(np.maximum(np.maximum(hot,.62*dentro_),.80*sstep(.10,.02,ec[1]-ec[0])),0,1)
simple(c,'munon',v,f_,np.eye(len(c.bones))[[BI['neck']]*len(v)],np.c_[mix(mix(hexc('#0d0908'),hexc('#2c1a13'),np.clip(.5+n1,0,1)),mix(hexc('#b32d05'),hexc('#ff9b2e'),np.clip(hot*1.3-.35,0,1)),sstep(.18,.50,hot)),np.full(len(v),.95)],N=NN,mat='brillo',glow=1.6)
# ---------- la calabaza: arriba es la cabeza, abajo la quijada
def cal(nm,fn,lo,hi,h,tri,res,bone,suf):
    V,F=fn.mesh(lo,hi,h); V,F=keep_largest(V,F,.01); F=orient(V,F); v2,n2,uv,idx=gear.finish(fn,V,F,tri,res,pad=4); return Part(v2,n2,uv,idx,fn,e=.008,projd=.07)
import pickle,os
from rutas import SALIDA, MODELOS
CAC=SALIDA+'calabaza_partes.pkl'
if os.path.exists(CAC) and 'malla' not in QUE: AR,AB=[Part(*q,fn,e=.008,projd=.07) for q,fn in zip(pickle.load(open(CAC,'rb')),(K.ARR,K.ABA))]
else:
    AR=cal('cabeza',K.ARR,(-1.85,-.95,-1.75),(1.85,1.95,1.75),.030,7400,1536,'head','cabeza'); AB=cal('mandibula',K.ABA,(-1.85,-1.5,-1.75),(1.85,.9,1.75),.030,4400,1024,'jaw','mandibula'); pickle.dump([(q.V,q.N,q.UV,q.F) for q in (AR,AB)],open(CAC,'wb'))
calsc=scene_of((AR.V,AR.F),(AB.V,AB.F))
for nm,q,res,bone in (('cabeza',AR,1536,'head'),('mandibula',AB,1024,'jaw')):
    if not QUE or nm in QUE or 'cal' in QUE: c.tex(nm,q,K.pinta,res,q=86,qn=78,ao_scene=calsc,ao=(40,.9,2),eps=.009)
    c.emit(nm,Part(q.V+CC,q.N,q.UV,q.F),c.rigidW(len(q.V),bone),tex='tizon_'+nm,lum=LUM)
e=trimesh.creation.icosphere(2,1.); v=np.array(e.vertices); n1=fbm(v*1.4,1.3,4,.6,7); vv=v*(1+.10*n1[:,None])*[.86,.42,.78]+[0,-.58,-.12]; simple(c,'ascua',vv+CC,np.array(e.faces),c.rigidW(len(v),'head'),np.c_[mix(hexc('#7a1c04'),hexc('#ff9a34'),np.clip(.35+1.4*n1+.35*v[:,2],0,1)),np.full(len(v),.9)],mat='brillo',glow=1.1)
for m,q in((1,'L'),(-1,'R')):
    a,h_=K.OJO[q]; e=trimesh.creation.icosphere(2,1.); v=np.array(e.vertices); o=np.array([np.sin(a)*1.06,h_+.03,np.cos(a)*1.06]); r=np.hypot(v[:,0],v[:,1]); print('ojo',q,(o+CC).round(3)); simple(c,'ojo'+q,v*[.072,.150,.080]+o+CC,np.array(e.faces),c.rigidW(len(v),'head'),np.c_[mix(hexc('#ff4a06'),hexc('#ffb23c'),sstep(.95,.15,r)*(v[:,2]>-.2)),np.full(len(v),.3)],mat='brillo',glow=2.3,ojo=1)
exec(open(MODELOS+'tizon_ropa.py').read()) if 'sinropa' not in QUE else None
mt=lambda p:[round(float(x),4) for x in c.m(p)]
c.save(alto=2.13,cabeza=mt(CC+[0,0,1.2]),cuello=mt(NC+[0,.05,0]),calabaza=dict(c=mt(CC),r=round(K.RX*.1,4)))
