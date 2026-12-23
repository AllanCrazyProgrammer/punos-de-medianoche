"""El caballo de Tizon: esculpido por codigo, negro de carbon con brasas; crin, cola y espolones de lumbre van aparte (js/caballo.js)."""
import numpy as np, sys, pack, gear, trimesh
from sc import *
from bake import *
wr=lambda a:(a+np.pi)%(2*np.pi)-np.pi
RX=lambda a:rot(a,0,0)
def cuerpo():
    s=S()
    s.ell((0,12.55,4.0),(2.15,2.95,2.65),0); s.ell((0,12.40,.6),(2.70,3.10,4.4),.9); s.ell((0,12.75,-2.6),(2.40,2.55,3.4),.9); s.ell((0,13.75,-5.5),(2.45,2.55,2.9),.9)
    s.cone((0,15.35,3.7),(0,14.95,.2),.62,.55,.7); s.cone((0,14.9,-3.4),(0,15.25,-5.4),.8,.9,1.1)            # cruz y grupa
    s.ell((0,11.7,5.7),(1.55,1.7,1.3),.6)                                                                      # pecho
    for m in(1,-1):
        s.ell((m*1.45,12.9,4.0),(.95,2.5,1.45),.5,R=RX(18)); s.ell((m*1.55,12.4,-5.3),(1.25,2.9,2.25),.7,R=RX(-14)); s.ell((m*1.15,13.6,-6.8),(1.15,1.9,1.2),1.0)
        # pata delantera
        s.cone((m*1.55,11.6,4.0),(m*1.55,9.4,3.95),1.12,.92,.55); s.cone((m*1.55,9.4,3.95),(m*1.52,6.9,4.25),.90,.60,.25); s.ell((m*1.52,6.35,4.38),(.60,.78,.66),.22); s.cone((m*1.52,6.1,4.30),(m*1.52,2.7,4.15),.46,.40,.18); s.cone((m*1.52,5.7,3.95),(m*1.52,2.9,3.80),.22,.24,.15); s.ell((m*1.52,2.25,4.12),(.52,.56,.60),.18); s.cone((m*1.52,2.1,4.2),(m*1.52,1.05,4.85),.42,.46,.12)
        s.push(); s.cone((m*1.52,-.35,5.30),(m*1.52,1.15,4.80),.92,.60,0); s.plane((0,-1.,0),.0,.04); s.pop('u',.08)
        # pata trasera
        s.cone((m*1.62,11.2,-4.6),(m*1.60,9.0,-5.5),1.45,.98,.6); s.cone((m*1.60,9.2,-5.4),(m*1.55,6.9,-7.35),.98,.55,.3); s.ell((m*1.55,6.55,-7.60),(.56,.85,.72),.22,R=RX(-20)); s.cone((m*1.55,7.4,-7.9),(m*1.55,6.5,-8.05),.30,.36,.2); s.cone((m*1.55,6.3,-7.65),(m*1.55,2.8,-7.35),.50,.44,.18); s.ell((m*1.55,2.35,-7.30),(.54,.58,.62),.18); s.cone((m*1.55,2.15,-7.2),(m*1.55,1.05,-6.55),.44,.47,.12)
        s.push(); s.cone((m*1.55,-.35,-6.10),(m*1.55,1.15,-6.60),.90,.60,0); s.plane((0,-1.,0),.0,.04); s.pop('u',.08)
    # cuello: ancho de perfil, delgado de frente
    for p,r,a in (((0,14.3,4.7),(1.60,2.9,2.45),30),((0,15.8,5.8),(1.38,2.7,2.20),34),((0,17.3,6.9),(1.22,2.45,1.98),38),((0,18.7,7.9),(1.10,2.10,1.72),44),((0,19.7,8.8),(1.0,1.70,1.45),52)): s.ell(p,r,.75,R=RX(a))
    s.tube([(0,16.2,3.6),(0,18.6,5.0),(0,20.6,6.9),(0,21.3,8.8)],[.45,.55,.55,.45],.6)                                                              # cresta
    # cabeza
    s.ell((0,20.05,10.1),(.98,1.25,1.35),.45,R=RX(20)); s.cone((0,19.9,10.7),(0,17.3,13.55),.90,.62,.35); s.ell((0,17.0,13.85),(.66,.62,.74),.30,R=RX(40)); s.cone((0,20.4,10.9),(0,17.7,13.75),.40,.34,.30)
    for m in(1,-1):
        s.ell((m*.52,18.95,10.75),(.46,1.15,1.20),.25,R=RX(25)); s.ell((m*.78,19.72,11.45),(.24,.30,.52),.16,R=RX(42)); s.ell((m*.44,17.15,14.15),(.26,.30,.34),.16)
        s.cone((m*.42,20.9,9.6),(m*.62,22.25,9.75),.40,.33,.18); s.cone((m*.62,22.25,9.75),(m*.55,23.15,10.05),.31,.04,.10); s.ell((m*.62,22.05,10.12),(.17,.75,.20),.08,'s')
        s.ell((m*.86,19.45,11.50),(.20,.24,.30),.06,'s'); s.ell((m*.50,17.18,14.46),(.12,.17,.16),.05,'s')
    s.push(); s.box((0,16.55,13.35),(1.2,.05,1.5),.02,0,R=RX(43)); s.pop('s',.05)                              # corte de la boca
    return s
def quijada(): s=S(); s.cone((0,18.75,10.85),(0,16.88,12.80),.56,.42,0); s.cone((0,16.88,12.80),(0,16.38,13.62),.42,.40,.2); s.ell((0,16.30,13.72),(.46,.34,.42),.15); return s
B=dict(cadera=(None,(0,13.6,-4.8),(0,13.8,-1.)),lomo=('cadera',(0,13.7,-1.0),(0,13.8,2.6)),pecho=('lomo',(0,13.6,2.6),(0,14.4,4.8)),cue1=('pecho',(0,14.6,4.9),(0,17.4,7.4)),cue2=('cue1',(0,17.4,7.4),(0,20.0,9.3)),cab=('cue2',(0,20.0,9.5),(0,17.0,13.9)),quij=('cab',(0,19.0,10.3),(0,16.0,13.5)),oreL=('cab',(.45,21.0,9.6),(.58,23.1,10.0)),oreR=('cab',(-.45,21.0,9.6),(-.58,23.1,10.0)),cola=('cadera',(0,15.2,-7.6),(0,9.0,-10.0)))
for m,q in((1,'L'),(-1,'R')): B.update({'bra'+q:('pecho',(m*1.55,12.2,4.1),(m*1.52,6.4,4.35)),'can'+q:('bra'+q,(m*1.52,6.4,4.35),(m*1.52,2.3,4.15)),'cas'+q:('can'+q,(m*1.52,2.3,4.15),(m*1.52,0.,5.1)),'mus'+q:('cadera',(m*1.6,13.4,-5.2),(m*1.6,9.6,-5.0)),'pie'+q:('mus'+q,(m*1.6,9.6,-5.0),(m*1.55,6.7,-7.6)),'cor'+q:('pie'+q,(m*1.55,6.7,-7.6),(m*1.55,2.4,-7.3)),'cac'+q:('cor'+q,(m*1.55,2.4,-7.3),(m*1.55,0.,-6.4))})
NB=list(B); IB={n:i for i,n in enumerate(NB)}
def segd(P,a,b): a,b=np.array(a,float),np.array(b,float); d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return np.linalg.norm(P-a-t[:,None]*d,axis=1)
RAD=dict(cola=.01,cadera=2.2,lomo=2.3,pecho=2.2,cue1=1.3,cue2=1.1,cab=.85,quij=.4,oreL=.3,oreR=.3); 
for q in 'LR': RAD.update({'bra'+q:.8,'can'+q:.45,'cas'+q:.45,'mus'+q:1.4,'pie'+q:.8,'cor'+q:.45,'cac'+q:.45})
def pesos(V,F):
    D=np.stack([np.maximum(segd(V,B[n][1],B[n][2])-RAD[n]*.55,.02) for n in NB],1); W=1/D**3.2
    for q,m in(('L',1),('R',-1)):
        for n in('bra','can','cas','mus','pie','cor','cac','ore'): W[:,IB[n+q]]*=(V[:,0]*m>-.05)
        W[:,IB['bra'+q]]*=sstep(13.6,11.0,V[:,1]); W[:,IB['mus'+q]]*=sstep(14.6,11.6,V[:,1])
    for n in('cue1','cue2','cab','oreL','oreR'): W[:,IB[n]]*=(V[:,2]>3.6)*(V[:,1]>12.8)
    W[:,IB['quij']]=0; W[:,IB['cola']]=0; hd=(V[:,2]>9.6)&(V[:,1]<22); W[hd,IB['cab']]*=6; W/=W.sum(1,keepdims=True)
    from scipy.sparse import coo_matrix
    n=len(V); e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); M=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel(); d[d==0]=1
    for _ in range(5): W=W*.5+(M@W)/d[:,None]*.5
    return W/W.sum(1,keepdims=True)
EYE=np.array([.92,19.50,11.52]); 
def correas(P):
    """distancia a las correas de cuero: cabezada, pechera y cincha"""
    ax=np.array([0,-.68,.733]); t=(P-np.array([0,20.0,10.4]))@ax; hd=(P[:,2]>9.2)&(P[:,1]>15.5); d=np.full(len(P),9.); d=np.where(hd,np.minimum(d,np.abs(t-3.15)),d); d=np.where(hd,np.minimum(d,np.abs(t-.15+.35*(P[:,1]>20.6))),d)                      # hocico y testera
    u=(P-np.array([0,20.6,9.7])); q=np.abs(u[:,2]*.68+u[:,1]*.733-.15*0-(-.18)); d=np.where(hd&(t>-.6)&(t<3.2)&(np.abs(P[:,0])>.35),np.minimum(d,np.abs(q-.30)),d)    # quijera
    to=(P[:,1]>8.8)&(P[:,2]<6.9)&(P[:,2]>-1.5); d=np.where(to,np.minimum(d,np.abs(P[:,2]-1.55-.06*(P[:,1]-12))),d); pe=(P[:,2]>1.5)&(P[:,1]<15)&(P[:,2]<7.4); d=np.where(pe,np.minimum(d,np.abs(P[:,1]-12.9+.10*(P[:,2]-2))),d); return d
def brasa(P):
    h=1.0*np.exp(-((P[:,1]-.2)/1.9)**2)+.75*np.exp(-(np.linalg.norm(P-np.array([0,12.2,5.6]),axis=1)/3.0)**2)+.8*np.exp(-(np.linalg.norm((P-np.array([0,18.0,12.4]))*[1,.8,.8],axis=1)/2.4)**2)+.55*np.exp(-(np.linalg.norm(P-np.array([0,18.5,7.4]),axis=1)/2.2)**2)+.45*np.exp(-(np.linalg.norm(P-np.array([0,14.5,-7.5]),axis=1)/2.4)**2); return np.clip(h,0,1)
def vena(P): W=P+.55*np.stack([fbm(P,.5,3,.5,80+i) for i in range(3)],1); a,b,_=worley(W*[1,.7,1],.62,133,1.); c,d,_=worley(W*[1,.8,1]+7,1.55,137,1.); return b-a,d-c
def piel(P,N,ao,p):
    n=fbm(P,.55,5,.55,3); n2=fbm(P,2.6,4,.55,5); h=brasa(P); e1,e2=vena(P); m=sstep(-.25,.25,fbm(P,.38,2,.5,11)+.7*h-.25); col=mix(hexc('#141113'),hexc('#2f2a2b'),np.clip(.5+1.1*n+.3*n2,0,1)); col=mix(col,hexc('#5a524e'),.38*sstep(.1,.5,n2+.5*n)); col=mix(col,hexc('#0a0809'),.6*sstep(.15,.55,fbm(P,1.1,4,.6,9)))
    c1=sstep(.075,.012,e1)*m; c2=sstep(.050,.008,e2)*m*sstep(.25,.65,h); col=mix(col,hexc('#080505'),.8*np.clip(sstep(.20,.04,e1)*m,0,1)); lu=np.clip(c1*(.12+.75*h)+c2*.55*h,0,.75); cas=P[:,1]<1.05; col=np.where(cas[:,None],mix(hexc('#1d1612'),hexc('#3e3027'),np.clip(.5+fbm(P,(3,.6,3),4,.5,14),0,1)),col); lu=np.where(cas,.62*sstep(.55,.0,P[:,1])*np.clip(.5+n2*1.5,0,1),lu)
    d=correas(P); cu=d<.20; col=np.where(cu[:,None],mix(hexc('#2c190f'),hexc('#5a3822'),np.clip(.5+n2,0,1)),col); bo=np.exp(-((d-.17)/.03)**2); col=col*(1-.5*bo)[:,None]; lu=np.where(d<.26,0,lu); na=np.minimum(np.linalg.norm(P-np.array([.50,17.18,14.40]),axis=1),np.linalg.norm(P-np.array([-.50,17.18,14.40]),axis=1)); lu=np.maximum(lu,.75*sstep(.20,.10,na)); bo_=np.abs((P-np.array([0,16.55,13.35]))@(RX(43)@np.array([0,1.,0]))); lu=np.where((bo_<.075)&(P[:,2]>12.1)&(P[:,1]<18),np.maximum(lu,.45),lu)
    return dict(color=np.clip(col,0,1)*(.35+.65*ao[:,None]),rough=np.clip(np.where(cu,.55,.46+.2*n2+.12*n),.2,1),metal=lu,height=lambda P,N:-.09*sstep(.10,.0,vena(P)[0])*sstep(-.25,.25,fbm(P,.38,2,.5,11)+.7*brasa(P)-.25)+.05*fbm(P,1.6,4,.55,21)+.016*fbm(P,(9,2.5,9),3,.55,22)+.07*sstep(.23,.17,correas(P)))
def silla():
    s=S(); s.push(); s.ell((0,14.6,-.5),(2.72,2.05,2.5),0); s.ell((0,14.2,-.5),(2.45,1.95,3.5),.05,'s'); s.plane((0,-1.,0),-12.7,.05); s.pop('u',0); s.cone((0,16.55,1.35),(0,17.35,1.75),.62,.36,.25); s.ell((0,16.55,-2.15),(1.45,.85,.40),.35); s.ell((0,16.35,-.4),(1.05,.38,1.6),.4)
    for m in(1,-1): s.push(); s.ell((m*2.35,12.7,.2),(.42,2.0,1.35),0); s.ell((m*1.80,12.7,.2),(.62,2.2,1.6),.05,'s'); s.pop('u',.12); s.tube([(m*2.72,14.0,.5),(m*2.86,11.4,.55),(m*2.82,10.0,.6)],.09,.02); s.tube([(m*2.80,10.0,.6),(m*2.80,9.6,.98),(m*2.80,9.15,1.0),(m*2.80,9.05,.6),(m*2.80,9.15,.2),(m*2.80,9.6,.22),(m*2.80,10.0,.6)],.085,.0)
    return s
def cu_silla(P,N,ao,p): n=fbm(P,1.1,5,.55,63); n2=fbm(P,5,4,.55,64); col=mix(hexc('#23140c'),hexc('#57331e'),np.clip(.45+1.1*n+.3*n2,0,1)); col=mix(col,hexc('#8a5e38'),.45*sstep(.1,.5,n2+.5*n)); fe=(P[:,1]<10.15); col=np.where(fe[:,None],hexc('#5a544e'),col); return dict(color=np.clip(col,0,1)*(.4+.6*ao[:,None]),rough=.55,metal=0.,height=lambda P,N:.05*fbm(P,1.8,4,.55,65))
if __name__=='__main__':
    m_=lambda P:np.asarray(P,float)*.1; pk=pack.Pack(); LUM=[1.0,.235,.022]
    s=cuerpo(); V,F=s.mesh((-3.6,-.15,-9.8),(3.6,23.6,15.2),.13); V,F=keep_largest(V,F,.01); F=orient(V,F); v,n_,uv,f_=gear.finish(s,V,F,9500,1024,pad=3); p=Part(v,n_,uv,f_,s,e=.03,projd=.25); print('cuerpo',len(f_))
    def tex(suf,part,sh,res,ao): part.texels(res); a=part.ao(scene_of((part.V,part.F)),24,ao,2); d=sh(part.P,part.Nh,a,part); M=part.nmap(d.get('height'),.03,1.); n='caballo_'+suf; k=[save_tex(n+'_c',part.image(d['color']),82),save_normal(n+'_n',M,part,82)]; o=np.stack([a,np.broadcast_to(d['rough'],a.shape),np.broadcast_to(d['metal'],a.shape)],1); k.append(save_tex(n+'_o',part.image(o),80)); print(n,[x//1024 for x in k]); return n
    t=tex('cuerpo',p,piel,1024,3.); pk.part('cuerpo',m_(p.V),p.N,p.UV,p.F,pesos(p.V,p.F),tex=t,mat='piel',lum=LUM)
    q=quijada(); V,F=q.mesh((-.8,15.3,9.9),(.8,19.3,14.2),.05); F=orient(V,F); V,F=decimate(V,F,700); F=orient(V,F); W=np.zeros((len(V),len(NB))); W[:,IB['quij']]=1; n1=fbm(V,2,4,.5,4); pk.part('quijada',m_(V),q.grad(V,.03),None,F,W,col=np.c_[mix(hexc('#141113'),hexc('#2c2627'),np.clip(.5+n1,0,1)),np.full(len(V),.6)],mat='hueso')
    q=silla(); V,F=q.mesh((-3.3,8.8,-4.4),(3.3,17.9,2.7),.075); V,F=keep_largest(V,F,.01); F=orient(V,F); v,n_,uv,f_=gear.finish(q,V,F,2600,512,pad=3); p=Part(v,n_,uv,f_,q,e=.03,projd=.15); t=tex('silla',p,cu_silla,512,2.); W=np.zeros((len(v),len(NB))); k=sstep(-1.5,1.5,v[:,2]); W[:,IB['lomo']]=1-.35*k; W[:,IB['pecho']]=.35*k; pk.part('silla',m_(p.V),p.N,p.UV,p.F,W,tex=t,mat='cuero',doble=1)
    for m,l in((1,'L'),(-1,'R')): e=trimesh.creation.icosphere(2,.25); v=np.array(e.vertices); W=np.zeros((len(v),len(NB))); W[:,IB['cab']]=1; pk.part('ojo'+l,m_(v*[.7,1,1.25]+EYE*[m,1,1]),v/.25,None,np.array(e.faces),W,col=np.c_[np.tile(hexc('#ff8a1e'),(len(v),1)),np.full(len(v),.2)],mat='brillo',glow=3.2)
    pk.h['meta']=dict(alto=1.72); pk.bones(NB,{n:B[n][0] for n in NB},{n:m_(B[n][1]) for n in NB},{n:m_(B[n][2]) for n in NB}); print('KB',pk.save(OUT+'caballo.mon')//1024,'tris',sum(p['idx'][1]//3 for p in pk.h['parts']))
