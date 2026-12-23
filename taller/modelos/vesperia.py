import numpy as np, body, gear, trimesh, sys, mh, hair
from char import *
E2='expression/units/caucasian/'
t=body.macro(sex='female',mus='maxmuscle',wt='averageweight',h=.75,ideal=.9,race=(.55,.35,.10)); 
t.update({'head/head-fat-decr':.8,'head/head-oval':.4,'chin/chin-triangle':.6,'chin/chin-width-decr':.4,'chin/chin-bones-incr':.4,'nose/nose-scale-horiz-decr':.4,'nose/nose-point-up':.25,'mouth/mouth-lowerlip-volume-incr':.5,'mouth/mouth-upperlip-volume-incr':.4,E2+'eyebrows-left-down':.7,E2+'eyebrows-right-down':.7,E2+'eyebrows-left-extern-up':.8,E2+'eyebrows-right-extern-up':.8,E2+'mouth-open':.16,E2+'mouth-upward-retraction':.25,E2+'mouth-corner-puller':.35,'neck/measure-neck-circ-incr':.3,'torso/torso-vshape-incr':.5})
for a,w in {'cheek/cheek-bones-incr':1.,'cheek/cheek-volume-decr':.5,'cheek/cheek-inner-decr':.4,'eyes/eye-corner2-up':.9,'eyes/eye-scale-incr':.45,'ears/ear-shape-pointed':1.,'ears/ear-scale-vert-incr':1.3,'ears/ear-rot-backward':.5,'arms/upperarm-muscle-incr':.5,'arms/upperarm-shoulder-muscle-incr':.5,'arms/lowerarm-muscle-incr':.6}.items(): t.update(mh.both(a,w))
def sculpt(V,N,s):
    s.eye=V[mh.groups()['helper-l-eye']].mean(0).copy(); s.er=np.ptp(V[mh.groups()['helper-l-eye']],0)[1]/2
    from scipy.sparse import coo_matrix
    fs=[s.F[i] for i in s.bodyF]; e=np.array([(a,b) for f in fs for a,b in zip(f,f[1:]+f[:1])]); n=len(V); M=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel(); m=np.clip(s.W[:,[BI['toeL'],BI['toeR'],BI['footL'],BI['footR']]].sum(1),0,1); m[d==0]=0; d[d==0]=1
    for _ in range(14): Q=(M@V)/d[:,None]; V=V*(1-.6*m[:,None])+Q*.6*m[:,None]
    return V+N*(.05*m)[:,None]
c=Char('vesperia',t,sculpt); J=c.J; EY=c.eye; NY=J['neck'][1]; PY=J['pelvis'][1]; print({k:np.round(J[k],2) for k in ('head','neck','spine3','pelvis')},'ojo',EY,c.er)
SKN,SKD,VEN,LIPC=[hexc(x) for x in ('#d9c9c6','#b9a3a6','#7d6f8e','#5e0c1c')]; WINE,WIN2,GOL=[hexc(x) for x in ('#3d0716','#7a1430','#c79a4b')]; BLK=hexc('#121015')
def skin(P,N,ao,sc_=1.,seed=1):
    n=fbm(P*sc_,1.1,5,.5,seed); n2=fbm(P*sc_,7,3,.6,seed+2); ve=sstep(.90,.99,ridged(P*sc_+.22*np.stack([fbm(P*sc_,1.7,2,.5,40+i) for i in range(3)],1),(.9,.7,.9),3,.5,seed+11)); col=mix(SKN,SKD,np.clip(.35+n*.9,0,1)); col=col*(1+.05*n2)[:,None]; col=mix(col,VEN,.16*ve); return np.clip(col,0,1)*(np.array([.50,.38,.40])+np.array([.50,.62,.60])*ao[:,None])
hsk=lambda P,N,s=1.,q=1:(.0011*sstep(.0,.30,(lambda w:w[1]-w[0])(worley(P*s,38,q)))+.005*fbm(P*s,4,3,.5,6)+.003*sstep(.90,.99,ridged(P*s+.22*np.stack([fbm(P*s,1.7,2,.5,40+i) for i in range(3)],1),(.9,.7,.9),3,.5,12)))/s
def damask(P,f=1.35):
    """brocado: motivo espejado propio"""
    a=np.arctan2(P[:,0],P[:,2]+.4)*1.9; u=a*f; v=P[:,1]*f*.62; row=np.floor(v); u=u+.5*(row%2); x=np.abs((u-np.floor(u))-.5)*2; y=(v-row); 
    d1=np.abs(np.hypot((x)*1.0,(y-.5)*1.25)-.46-.10*np.sin(9*np.arctan2(y-.5,x))); d2=np.abs(np.hypot(x-.18,(y-.62)*1.2)-.15); d3=np.abs(x-.10*np.sin(y*12)); leaf=np.hypot((x-.30)*1.9+(y-.30)*.8,(y-.30)*2.4-(x-.30)*.7); return np.clip(sstep(.055,.025,d1)+sstep(.05,.02,d2)+sstep(.045,.02,d3)*(np.abs(y-.5)<.42)+sstep(.26,.20,leaf),0,1)
fullsc=c.scene()
neckY=J['head'][1]-.62; bf=c.faces(lambda P,W: W[[BI['handL'],BI['handR']]].sum()<.55 and P[1]<neckY); bp_,bW,vi=c.sub(bf,body_uv)
BT=J['thighL'][1]-3.1
def shade_body(P,N,ao,p):
    col=skin(P,N,ao); boot=P[:,1]<BT; ed=np.abs(P[:,1]-BT+.10)<.10; lt=mix(BLK,hexc('#2b2630'),np.clip(.5+fbm(P,2,4,.6,5),0,1)); col=np.where(boot[:,None],lt*(.45+.55*ao[:,None]),col); col=np.where(ed[:,None],GOL*(.5+.5*ao[:,None]),col)
    lac=(np.abs(P[:,0]-np.sign(P[:,0])*(J['calfL'][0]))<.5)&(P[:,2]>J['calfL'][2]+.1)&boot&(P[:,1]>J['footL'][1]+.5); lx=np.abs(np.abs(((P[:,1]/.42)%1)-.5)*2*.34-np.abs(P[:,0]-np.sign(P[:,0])*(J['calfL'][0]+(P[:,1]-J['calfL'][1])*-.10))); lm=lac&(lx<.045); col=np.where(lm[:,None],WIN2,col)
    return dict(color=col,rough=np.where(ed,.3,np.where(boot,.34,.42)),metal=np.where(ed,1.,0.),height=lambda P,N:np.where(P[:,1]<BT,.05+.010*fbm(P,(6,2,6),3,.6,9)+.03*np.exp(-((P[:,1]-BT+.10)/.07)**2),hsk(P,N)))
n=c.tex('cuerpo',bp_,shade_body,2048,q=84,qn=84,ao_scene=fullsc,ao=(32,2.,4),eps=.010); c.emit('cuerpo',bp_,bW,tex=n,sss=.9)
# cabeza
hf=c.faces(lambda P,W: P[1]>=neckY-.02); hp,hW,_=c.sub(hf,head_uv); headuvt(hp); T0=c.V[mh.groups()['helper-upper-teeth']]; lipc=np.array([0,(T0[:,1].min()+c.V[mh.groups()['helper-lower-teeth']][:,1].max())/2,T0[:,2].max()])
def hairline(P): y=P[:,1]-EY[1]; z=P[:,2]; line=.70+.10*np.exp(-(P[:,0]/.28)**2)*0-.10*np.exp(-(P[:,0]/.12)**2)-.86*sstep(1.02,.52,z)-.95*sstep(.10,-.45,z); return y-line
def shade_head(P,N,ao,p):
    col=skin(P,N,ao,1.7,21); ins=(p.UVt[:,0]>.55); 
    for m in(1,-1):
        q=(P-EY*[m,1,1]); q=q*[m,1,1]; f_=(P[:,2]>.7)*(P[:,0]*m>0); sh=np.exp(-((q[:,0]-.05)/.30)**2-((q[:,1]-.07-.24*np.clip(q[:,0],-.2,.5))/.125)**2)*f_; col=mix(col,hexc('#2c0e1c'),.80*sh); lw=np.exp(-((q[:,0]-.03)/.26)**2-((q[:,1]+.17)/.06)**2)*f_; col=mix(col,hexc('#5a2a3c'),.45*lw)
        eb=np.exp(-(((q[:,1]-.275-.30*np.clip(q[:,0]+.1,-.2,.42)+.75*np.clip(q[:,0]-.20,0,1)**2)/.036)**2))*sstep(-.25,-.16,q[:,0])*sstep(.50,.26,q[:,0])*f_; col=mix(col,hexc('#2e272d'),.9*eb)
    lip=np.clip(p.lips*1.25-.12,0,1)*(~ins); col=mix(col,LIPC*(.6+.5*ao[:,None]),.95*lip); col=np.where(ins[:,None],hexc('#1c0508'),col); hl=sstep(-.10,.16,hairline(P)); hs=fbm(P,(16,3,4),3,.6,77); col=mix(col,mix(hexc('#6f6a78'),hexc('#c4bfcc'),np.clip(.5+hs*1.2,0,1))*(.45+.55*ao[:,None]),.96*hl*(~ins)); blush=np.exp(-(((np.abs(P[:,0])-.62)/.22)**2+((P[:,1]-EY[1]+.62)/.18)**2))*(P[:,2]>.5); col=mix(col,hexc('#6e4a5a'),.40*blush)
    return dict(color=col,rough=np.where(ins,.25,np.clip(.40-.18*lip+.2*hl,0,1)),metal=0.,height=lambda P,N:hsk(P,N,1.7,21))
LIPM=cv2.GaussianBlur(cv2.imread(mh.D+'textures/mpfb_lips.jpg',0),(0,0),1.2).astype(np.float32)/255; _tx=hp.texels; UV0=c.sub(hf,None)[0].UV
def tx2(*a,**k):
    r=_tx(*a,**k); hp.lips=uvsample(LIPM,hp.attr(UV0)); return r
hp.texels=tx2
n=c.tex('cabeza',hp,shade_head,1536,q=88,qn=86,ao_scene=fullsc,ao=(40,.9,3),eps=.007); c.emit('cabeza',hp,hW,tex=n,sss=.9)
dentadura(c,h=.12,w=.048,n=12,irr=.05,miss=0,colores=('#c9bba0','#f2ecdf'),rough=.15,back=.02,gap=.01,extra=lambda i,n,up,h:(.30 if up<0 and i in(3,n-4) else .115))
for m,q in((1,'L'),(-1,'R')):
    e=trimesh.creation.icosphere(3,1.); v=np.array(e.vertices); vv=v@rot(1,m*3,0).T; r=c.er*1.02; c.pk.part('ojo'+q,c.m(vv*r+EY*[m,1,1]),vv,np.c_[v[:,0]*.5+.5,v[:,1]*.5+.5],np.array(e.faces),c.rigidW(len(v),'head'),mat='ojo',tex='ojo_vesperia',glow=1.0)
# corpiño, gargantilla y short
top=J['spine3'][1]+2.0; bot=PY+1.0; cof=c.faces(lambda P,W: bot<P[1]<top+.32*np.exp(-((abs(P[0])-.95)/.5)**2)*(P[2]>0) and W[[BI['uarmL'],BI['uarmR'],BI['farmL'],BI['farmR'],BI['handL'],BI['handR']]].sum()<.45); cp,cW=shell_part(c,cof,.075,7,body_uv); ytop=lambda P:cp.V[:,1].max()
def shade_cor(P,N,ao,p):
    d=damask(P); n_=fbm(P,2,4,.5,3); col=mix(WINE,WIN2,np.clip(.35+n_*.8,0,1)); col=mix(col,GOL*.85,.80*d); bon=np.abs(((np.arctan2(P[:,0],P[:,2])*3.2)%1)-.5); fr=np.abs(P[:,0])<.30; fr&=P[:,2]>.2; lx=np.abs(np.abs(((P[:,1]/.46)%1)-.5)*2*.24-np.abs(P[:,0])); col=np.where(fr[:,None],BLK,col); lace=fr&(lx<.04); rim=(np.abs(np.abs(P[:,0])-.30)<.045)&(P[:,2]>.2); col=np.where((lace)[:,None],hexc('#d8c8c4'),col); col=np.where(rim[:,None],GOL,col); eb=P[:,1]<bot+.20; et=sstep(.0,.05,p.edge-.72)>0; col=np.where((eb|et)[:,None],GOL,col); me=np.where(rim|eb|et,1.,.75*d*(~fr))
    return dict(color=col*(.35+.65*ao[:,None]),rough=np.where(rim|eb|et,.28,np.where(d>.5,.38,.62)),metal=me,height=lambda P,N:.022*damask(P)*(~((np.abs(P[:,0])<.30)&(P[:,2]>.2)))+.022*np.exp(-((((np.arctan2(P[:,0],P[:,2])*3.2)%1)-.5)/.07)**2)+.03*((np.abs(np.abs(P[:,0])-.30)<.045)&(P[:,2]>.2)))
# borde superior: distancia normalizada a la frontera
from scipy.spatial import cKDTree
def boundary(F,V):
    from collections import Counter
    e=Counter(tuple(sorted(x)) for f in F for x in zip(f,f[1:]+f[:1])); b={v for k,c_ in e.items() if c_==1 for v in k}; return np.array(sorted(b))
bv=boundary([c.F[i] for i in cof],c.V); tb=bv[c.V[bv][:,1]>bot+1.2]; Kt=cKDTree(shell(c,cof,.075,7)[0][tb])
_ot=cp.texels
def tx(*a,**k): r=_ot(*a,**k); cp.edge=1-np.clip(Kt.query(cp.P)[0]/.42,0,1); return r
cp.texels=tx
n=c.tex('corpino',cp,shade_cor,1536,q=84,qn=82,ao_scene=fullsc,ao=(24,1.2,4),eps=.010); c.emit('corpino',cp,cW,tex=n,doble=1)
sp,sW,_=shorts(c,PY+1.12,J['thighL'][1]-1.7,off=(.10,.26),folds=.03,lap=8); y1=PY+1.12
def shk(P,N,ao,p):
    n_=fbm(P,1.6,4,.55,4); a=np.arctan2(P[:,2],np.abs(P[:,0])-1.0); band=P[:,1]>y1-.42; side=np.abs(a)<.30; d=damask(P,1.8); col=mix(BLK,hexc('#241d28'),np.clip(.5+n_,0,1)); col=np.where((side&~band)[:,None],mix(WIN2,GOL,.8*d),col); hem=P[:,1]<J['thighL'][1]-1.52; g=band&(np.abs(((P[:,1]-y1)/.42+.5))<.36); col=np.where((band&~g)[:,None]|hem[:,None],GOL,col); col=np.where(g[:,None],WINE,col); me=np.where((band&~g)|hem,1.,0.)
    return dict(color=col*(.35+.65*ao[:,None]),rough=np.where(me>0,.3,.42),metal=me,height=lambda P,N:.016*fbm(P,(3,.8,3),3,.5,7)+.03*(P[:,1]>y1-.42))
n=c.tex('calzon',sp,shk,1024,ao_scene=fullsc,ao=(24,1.5,4),eps=.015); c.emit('calzon',sp,sW,tex=n,doble=1)
gf=c.faces(lambda P,W: NY+.02<P[1]-.20*(P[2]-.2)<NY+.62 and W[[BI['uarmL'],BI['uarmR'],BI['clavL'],BI['clavR']]].sum()<.6); g_=[c.F[i] for i in gf]
# gema al cuello
hm=trimesh.Trimesh(c.V,np.array([q for i in c.bodyF for q in (c.F[i][:3],[c.F[i][0],c.F[i][2],c.F[i][3]])]),process=False)
def surf(o,d): 
    loc,_,_=hm.ray.intersects_location([np.array(o)+np.array(d)*4.],[-np.array(d)]); return loc[np.argmax((loc-o)@np.array(d))]
s_=S(); pts=[]; 
for i in range(49):
    a=i/48*6.2832; d=np.array([np.sin(a),0,np.cos(a)]); y=NY+.40-.42*np.cos(a)*.5-.10; pts.append(surf([0,y,.12],d)+d*.02)
s_.tube(pts,.055,0); g0=surf([0,NY-.02,.2],[0,0,1.])+[0,.02,.06]; s_.tor(g0,.135,.035,.01,R=rot(90,0,0))
for i in (5,10,15,33,38,43): s_.ell(pts[i],.075,.01)
def obj(name,s_,lo,hi,h,tri,W,colf,mat='hueso',**k):
    v,f_=s_.mesh(lo,hi,h); f_=orient(v,f_); v,f_=decimate(v,f_,tri); f_=orient(v,f_); simple(c,name,v,f_,W(v) if callable(W) else c.rigidW(len(v),W),colf(v),N=s_.grad(v,.012),mat=mat,**k)
obj('gargantilla',s_,(-1.6,NY-.7,-1.6),(1.6,NY+1.2,2.),.022,2600,lambda v:nearW(c,v),lambda v:np.c_[np.tile(GOL,(len(v),1)),np.full(len(v),.28)],mat='hierro')
s_=S().ell(g0+[0,0,.02],(.115,.135,.075),0); obj('rubi',s_,g0-.3,g0+.3,.012,300,lambda v:nearW(c,v),lambda v:np.c_[np.tile(hexc('#c01030'),(len(v),1)),np.full(len(v),.05)],mat='brillo',glow=.7)
# ------------- cabello plateado
for i,(a,b) in enumerate((((0,EY[1]+.2,-.75),(0,NY-.6,-1.5)),((0,NY-.6,-1.5),(0,NY-2.4,-1.75)),((0,NY-2.4,-1.75),(0,NY-4.4,-1.8)))): c.add_bone('pelo%d'%i,'head' if i==0 else 'pelo%d'%(i-1),a,b)
r=np.random.default_rng(7); sc_f=np.array([q for i in hf for q in (c.F[i][:3],[c.F[i][0],c.F[i][2],c.F[i][3]])]); msk=np.zeros(len(c.V)); hv=np.unique(sc_f); msk[hv]=(hairline(c.V[hv])>.02)*(np.abs(c.V[hv,0])<1.5); 
ears=np.array([hv_ for hv_ in hv if abs(c.V[hv_,0])>.86 and -.55<c.V[hv_,1]-EY[1]<.75 and c.V[hv_,2]<.45]); msk[ears]=0
Vs=[];Ns=[];Us=[];Fs=[];Cs=[];Ws=[];o=0; NSEG=11
hc=np.array([0,EY[1]+.16,.20]); hr=np.array([.93,1.17,1.16])
Kb=cKDTree(c.V[:13380])
def strand(p,nr,L_,wd,mode,seed):
    global o
    rr=np.random.default_rng(seed); q=p.copy(); back=np.array([0,.0,-1.]); x0=p[0]; d=nr*.16+back*(.80 if mode==0 else .15)+np.array([np.sign(x0)*(.10 if mode==0 else .35),.12 if mode==0 else -.5,0]); d/=np.linalg.norm(d); st=L_/NSEG; pts=[q.copy()]; w=rr.normal(0,.05,3)
    for i in range(NSEG):
        tt=i/NSEG
        if mode==0: tgt=np.array([-x0*.18+w[0],-1.0,-.55*(1-tt)]) 
        else: tgt=np.array([np.sign(x0)*(.10-.35*tt),-1.0,.12*(1-tt)-.02])
        d=d*.62+tgt*.38; d/=np.linalg.norm(d); q=q+d*st
        e=(q-hc)/hr; k=np.linalg.norm(e); lim=(1.035+.075*rr.random()) if mode==0 else 1.03+.02*rr.random()
        if k<lim and q[1]>EY[1]-1.1: q=hc+(q-hc)*(lim/k)
        if q[1]<EY[1]-.7:
            dd,ii=Kb.query(q); nn=c.N[ii]; s_=(q-c.V[ii])@nn; mg=.16+.10*rr.random(); 
            if s_<mg and dd<.9: q=q+nn*(mg-s_)
        pts.append(q.copy())
    pts=np.array(pts); T_=np.gradient(pts,axis=0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); ref=np.where((pts[:,1]>EY[1]-1.1)[:,None],(pts-hc)/hr**2,np.array([pts[:,0]*.5,np.zeros(len(pts)),np.where(mode==0,-1.,1.)*np.ones(len(pts))]).T); ref-=T_*(ref*T_).sum(1,keepdims=True); ref/=np.linalg.norm(ref,axis=1,keepdims=True)+1e-9; Sd=np.cross(T_,ref); vr=rr.integers(0,4); tone=.80+.35*rr.random(); fl=rr.random()<.5
    for i in range(NSEG+1):
        tt=i/NSEG; ww=wd*(.55+.6*np.sin(min(tt*1.5,1)*1.57))*(1-.25*tt)
        for sd in(-1,1):
            Vs.append(pts[i]+Sd[i]*sd*ww*.5); nn=ref[i]+Sd[i]*sd*.35; Ns.append(nn/np.linalg.norm(nn)); Us.append(((vr+((-sd if fl else sd)*.5+.5)*.96+.02)/4,1-tt*.985-.005)); cc=mix(hexc('#8f8a98'),hexc('#dcd7e2'),.35+.65*tt)*tone; Cs.append((*np.clip(cc,0,1),1)); w_=np.zeros(len(c.bones)); 
            if mode==0: L__=(EY[1]+.1-pts[i][1]); a0=sstep(.2,1.3,L__); a1=sstep(1.6,3.2,L__); a2=sstep(3.4,5.2,L__); w_[BI['head']]=1-a0; w_[c.bones.index('pelo0')]=a0*(1-a1); w_[c.bones.index('pelo1')]=a1*(1-a2); w_[c.bones.index('pelo2')]=a2
            else: a0=sstep(1.0,2.6,EY[1]-pts[i][1]); w_[BI['head']]=1-a0*.75; w_[BI['spine3']]=a0*.75
            Ws.append(w_)
        if i<NSEG: a=o+i*2; Fs.extend([(a,a+1,a+2),(a+1,a+3,a+2)])
    o+=2*(NSEG+1)
fi_,bc=hair.sample_surface(c.V,sc_f,460,msk,5); PP=(c.V[fi_]*bc[:,:,None]).sum(1); NN_=(c.N[fi_]*bc[:,:,None]).sum(1)
for i,(p,nn) in enumerate(zip(PP,NN_)): h_=p[1]-EY[1]; strand(p-nn*.02,nn,4.6+1.4*r.random()-.5*max(0,.6-h_),.27+.13*r.random(),0,i)
for i,an in enumerate(np.linspace(-1.02,1.02,52)):
    for lay in (0,1):
        # raices a lo largo de la linea del cabello
        el=None
        for e_ in np.linspace(.05,1.35,60):
            dv=np.array([np.sin(an)*np.cos(e_),np.sin(e_),np.cos(an)*np.cos(e_)]); p=surf([0,EY[1]+.25,.35],dv)
            if hairline(p[None])[0]>(.0+.10*lay): el=p; break
        if el is None: continue
        nn=(el-hc)/hr**2; nn/=np.linalg.norm(nn); strand(el-nn*.015,nn*(2.0 if lay else 1.3)+np.array([0,.35,-.2]),4.9+1.2*r.random(),.24+.12*r.random(),0,3000+i*2+lay)
for m in(1,-1):
    for i in range(7): dv=np.array([m*(.80+.03*i),.42-.05*i,.42-.05*i]); dv/=np.linalg.norm(dv); p=surf([0,EY[1]+.35,.3],dv); strand(p,dv,3.4+.9*r.random(),.20,1,900+i*7+m)
c.pk.part('cabello',c.m(np.array(Vs)),np.array(Ns),np.array(Us),np.array(Fs,np.int32),np.array(Ws),col=np.array(Cs),mat='mechon',tex='mechon_largo'); print('cabello',len(Fs))
# ------------- alas: plegadas como manto, morph para desplegar
def wing(m,st):
    R=np.array([m*.62,NY-1.35,-1.25])
    if st: E_=R+[m*2.1,1.7,-.9]; W_=E_+np.array([m*2.0,1.7,-.1]); T_=[W_+np.array([m*3.6,.3,-.5]),W_+np.array([m*3.3,-2.5,-.6]),W_+np.array([m*1.9,-4.6,-.6]),W_+np.array([m*.1,-5.4,-.5]),E_+np.array([m*-.3,-4.9,-.3]),R+np.array([m*.1,-3.3,-.1])]; bow=.55
    else: E_=R+[m*1.45,1.25,-.75]; W_=E_+np.array([m*.55,1.15,.85]); T_=[W_+np.array([m*.55,-6.6,.35]),W_+np.array([m*.20,-7.6,-.35]),W_+np.array([m*-.35,-7.9,-1.05]),W_+np.array([m*-1.05,-7.4,-1.45]),E_+np.array([m*-.75,-5.9,-.95]),R+np.array([m*-.40,-4.4,-.55])]; bow=.35
    S0=[W_,W_,W_,W_,E_,R]; nv=12; nu=5; rays=[]
    for i,(a,b) in enumerate(zip(S0,T_)):
        x=np.linspace(0,1,nv+1)[:,None]; bw=np.array([m*bow*(1 if i<4 else .3),.35 if st else 0,(.25 if st else .30*(1 if i<3 else -.4))]); rays.append(a+(b-a)*x+bw*(4*x*(1-x))*.6)
    V=[];C_=[];F=[]; n=len(rays); U_=(n-1)*nu+1
    for i in range(U_):
        q=min(i//nu,n-2); f_=(i-q*nu)/nu; s=4*f_*(1-f_); c0=rays[q]*(1-f_)+rays[q+1]*f_; sc_=np.linspace(0,1,nv+1)[:,None]; tipc=c0[-1]*(1-.16*s)+c0[0]*(.16*s); c0=c0+(tipc-c0[-1])*sc_**2; dn=np.cross(rays[q+1][-1]-rays[q][-1],rays[q][-1]-rays[q][0]); dn/=np.linalg.norm(dn)+1e-9; c0=c0+dn*m*(.16 if st else .26)*s*np.sin(sc_*2.7); V.append(c0); rr_=np.exp(-(min(f_,1-f_)/.07)**2)
        for j in range(nv+1): v=j/nv; k=.5+.5*np.sin(v*23+q*2+4*f_); m_=mix(hexc('#16080f'),hexc('#5a1226'),.25+.55*v+.12*k); C_.append((*np.clip(m_*(1-rr_)+hexc('#0d0a0f')*rr_,0,1),.48))
    V=np.array(V).reshape(-1,3)
    for i in range(U_-1):
        for j in range(nv): a=i*(nv+1)+j; b_=a+nv+1; F+=[(a,b_,a+1),(a+1,b_,b_+1)]
    # huesos: tubos con 6 lados
    def tube(P,r0,r1,ns=6):
        nonlocal V,F,C_
        P=np.array(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.array([.1,.2,1.]); X=np.cross(T,up); X/=np.linalg.norm(X,axis=1,keepdims=True); Y=np.cross(T,X); b0=len(V); k=len(P); rr_=np.linspace(r0,r1,k); an=np.arange(ns)/ns*6.2832; 
        Q=(P[:,None]+ (X[:,None]*np.cos(an)[None,:,None]+Y[:,None]*np.sin(an)[None,:,None])*rr_[:,None,None]).reshape(-1,3); V=np.vstack([V,Q]); C_+= [(*hexc('#1a1318'),.36)]*len(Q)
        for i in range(k-1):
            for j in range(ns): a,b_=b0+i*ns+j,b0+i*ns+(j+1)%ns; F+=[(a,b_,a+ns),(b_,b_+ns,a+ns)]
    x=np.linspace(0,1,7)[:,None]; tube(R+(E_-R)*x+np.array([0,.12,0])*4*x*(1-x),.20,.15); tube(E_+(W_-E_)*x,.15,.12)
    for i in range(4): tube(rays[i],.085,.022)
    hk=W_+np.array([[0,0,0],[m*.05,.30,.10],[m*.0,.52,.32],[0,.55,.55]]); tube(hk,.10,.012)
    return V,np.array(F,np.int32),np.array(C_)
for m,q in((1,'L'),(-1,'R')):
    v0,f_,cc=wing(m,0); v1,_,_=wing(m,1); N0=vnormals(v0,f_); b=J['uarm'+q]; W=np.zeros((len(v0),len(c.bones))); W[:,BI['spine3']]=1; c.pk.part('ala'+q,c.m(v0),N0,None,f_,W,col=cc,mat='aleta',doble=1,morphs={'abrir':(v1-v0)*.1}); print('ala',len(f_))
# guantes de terciopelo con garras doradas
def shg(P,N,ao,p):
    n_=fbm(P,2.2,4,.55,6); d=damask(P*np.array([1,1.0,1])*1.5,1.5); st=np.abs(P[:,1]+.32)<.235; cu=P[:,1]<-.80; bk=sstep(.72,.60,np.hypot(P[:,0],(P[:,1]-1.30)/1.05))*(P[:,2]>.05); col=mix(hexc('#17131b'),hexc('#2f2834'),np.clip(.5+n_,0,1)); col=mix(col,GOL,.85*d*bk); col=np.where((st|cu)[:,None],np.where((d>.5)[:,None]|cu[:,None],GOL,WINE),col); me=np.where(cu,1.,np.where(st,d,d*bk*.9)); return dict(color=np.clip(col,0,1)*(.35+.65*ao[:,None]),rough=np.where(me>.5,.30,.46),metal=me,height=lambda P,N:gear.glove_height(P,N,crease=.6)+.02*damask(P*1.5,1.5)*sstep(.72,.60,np.hypot(P[:,0],(P[:,1]-1.30)/1.05))*(P[:,2]>.05))
c.gloves(shg,scale=1.0,offs=-.02)
for q in 'LR':
    s_=S(); 
    for x,h in((-.42,.42),(-.14,.55),(.14,.55),(.40,.42)): s_.tube([(x,1.98,.26),(x*1.03,2.25,.34),(x*1.05,2.25+h,.12)],[.085,.055,.006],0); s_.tor((x,2.03,.27),.095,.022,.01)
    v,f_=s_.mesh((-.7,1.75,.0),(.7,3.0,.6),.020); f_=orient(v,f_); v,f_=decimate(v,f_,800); f_=orient(v,f_); f2=f_ if q=='L' else f_[:,::-1]; simple(c,'garras'+q,c.gl(q,v),np.ascontiguousarray(f2),c.rigidW(len(v),'hand'+q),np.r_[GOL,.22],mat='hierro')
c.save(alto=2.0,cabeza=[float(x) for x in c.m(EY*[0,1,1])])
