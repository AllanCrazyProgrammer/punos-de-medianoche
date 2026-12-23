"""La calabaza de Tizon: forma propia, agrietada, con brasa adentro. Unidades del modelo (1 = 10 cm), centro en el origen, cara hacia +z."""
import numpy as np
from sc import *
from rutas import SALIDA
RX,RY,RZ,GR=1.50,1.20,1.42,.17      # radios y grosor de la cascara
NC=9                                  # gajos (impar: uno queda justo al frente)
wrap=lambda a:(a+np.pi)%(2*np.pi)-np.pi
def polar(P): x,y,z=P[:,0],P[:,1],P[:,2]; return np.arctan2(x,z),np.hypot(x,z),y
def gajo(th):
    """0 en el lomo del gajo, 1 en el surco; anchos disparejos"""
    t=th+.07*np.sin(2*th+1.1)+.05*np.sin(3*th+.4); return 1-np.abs(np.cos(NC*t/2))**.62
def _q(P,k):
    """radio normalizado de un superelipsoide con gajos, hoyo arriba y abajo, y chueco"""
    P=np.asarray(P,np.float32); n=fbm(P,.55,2,.5,77); x,y,z=P[:,0]+.07*P[:,1]+.05*n,P[:,1]-.05*P[:,0]+.05*n,P[:,2]; th,ro=np.arctan2(x,z),np.hypot(x,z); fr=np.exp(-(th/1.0)**2-((y-.05)/.75)**2)
    g=gajo(th); rib=1-(.115-.055*fr)*g*np.clip(ro/.75,0,1); rx=RX-k; rz=RZ-k; ry=RY-k; e=np.sqrt((x/rx)**2+(z/rz)**2)/rib; ho=np.where(y>0,.34,.22)*np.exp(-(ro/.46)**2); v=(np.abs(y)+ho)/ry
    # mas ancha de arriba que de abajo, como corazon de piedra
    w=1+.10*np.clip(y/RY,-1,1); return (np.power(e/w,2.35)+np.power(v,2.35))**(1/2.35),th,ro,y
def fuera(P):
    q,th,ro,y=_q(P,0.); f=(q-1)*1.22
    for m,h,t in((1,.55,.34),(-1,.45,.30)):    # ceño: dos lomos que bajan hacia la nariz
        u=wrap(th-m*.50); yy=y-(h-.02+.44*m*u); f=f-.165*np.exp(-(u/.40)**4-(yy/.125)**2)*(ro>.4)
        u=wrap(th-m*.86); f=f-.085*np.exp(-(u/.30)**2-((y+.02)/.22)**2)*(ro>.4) # pomulos
    return f
def dentro(P): q,_,_,_=_q(P,GR); return (q-1)*1.10
OJO=dict(L=(.50,.27),R=(-.50,.23))   # angulo y altura del centro de cada ojo
# contorno de los ojos (u hacia afuera, v hacia arriba): cuña enojada, dispareja; el derecho es mas angosto
PO=dict(L=[(-.44,-.17),(-.37,-.015),(-.20,.055),(-.02,.165),(.10,.185),(.27,.335),(.42,.345),(.50,.22),(.43,.02),(.31,-.075),(.21,-.165),(.02,-.20),(-.14,-.175),(-.27,-.215)],
        R=[(-.40,-.135),(-.35,-.02),(-.17,.015),(-.05,.095),(.08,.10),(.22,.215),(.36,.235),(.47,.13),(.36,-.01),(.25,-.055),(.17,-.115),(.0,-.125),(-.13,-.155),(-.28,-.15)])
def poligono(u,v,P):
    """distancia con signo a un poligono (negativa adentro)"""
    P=np.asarray(P,np.float32); n=len(P); d=np.full(len(u),9.,np.float32); s=np.ones(len(u),np.float32)
    for i in range(n):
        a,b=P[i],P[(i+1)%n]; e=b-a; wx,wy=u-a[0],v-a[1]; t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1); d=np.minimum(d,(wx-e[0]*t)**2+(wy-e[1]*t)**2); c1=v>=a[1]; c2=v<b[1]; c3=e[0]*wy>e[1]*wx; k=(c1&c2&c3)|(~c1&~c2&~c3); s=np.where(k,-s,s)
    return s*np.sqrt(d)
def ojo(P,s):
    """negativo dentro del hueco del ojo"""
    a,h=OJO[s]; th,ro,y=polar(np.asarray(P,np.float32)); m=np.sign(a); u=wrap(th-a)*1.38*m; v=y-h; n=fbm(np.stack([u*4+9*m,v*4,np.zeros_like(u)],1),1.,3,.6,31); return np.where(P[:,2]>0,poligono(u,v,PO[s])+.030*n,9.)
DS=[(-.95,.11,.21),(-.61,.145,.35),(-.19,.10,.19),(.14,.155,.37),(.55,.11,.22),(.89,.12,.27)]   # astillas de arriba: angulo, medio ancho, largo
DI=[(-.79,.10,.21),(-.40,.13,.34),(.345,.115,.31),(.725,.105,.22)]
def labio(th):
    """altura de la rajada de la boca y medio hueco"""
    a=np.abs(th); y=-.50+.56*np.power(np.minimum(a,1.32)/1.16,2.3)+.05*np.sin(th*2.+.5); at=np.clip((a-1.32)/1.5,0,1); y=y-.36*at*at*(3-2*at); g=.205*np.power(np.clip(1-(a/1.27)**2,0,1),.55); return y,g
def pico(th,L):
    o=np.zeros_like(th)
    for t0,w,l in L: d=np.abs(wrap(th-t0-.25*0)); o=np.maximum(o,l*np.power(np.clip(1-d/w,0,1),.72))
    return o
def rajada(P):
    th,ro,y=polar(np.asarray(P,np.float32)); yb,g=labio(th); j=.045*fbm(np.stack([th*6,ro*3,np.zeros_like(th)],1),1.,3,.6,53)*np.clip(1.6-np.abs(th),.35,1); fr=np.clip(ro/.9,0,1); m=(g>0); return y-(yb*fr+j), g*fr, pico(th,DS)*m*fr, pico(th,DI)*m*fr, th
def tajo(P):
    """cicatriz que baja del ceño derecho al cachete y pasa por el ojo; y un pedazo que le falta a la corona"""
    P=np.asarray(P,np.float32); th,ro,y=polar(P); t=np.clip((.98-y)/1.25,0,1); c=-.62-.30*(t-.45)+.045*np.sin(y*11)+.03*np.sin(y*23+1); w=.050*np.power(np.clip(np.sin(t*3.1416),0,1),.7)*np.where((y>.98)|(y<-.27),0,1); a=np.abs(wrap(th-c))*1.38-w; a=np.where((P[:,2]>0)&(w>.001),a,9.)
    q=P-np.array([.78,1.02,.42],np.float32); n=fbm(P,3.1,4,.6,71); b=np.sqrt((q[:,0]/.46)**2+(q[:,1]/.42)**2+(q[:,2]/.40)**2)-1+.55*n; return np.minimum(a,b*.40)
class Fn:
    """funcion implicita en numpy con la misma cara que sc.S"""
    def __init__(s,f): s.f=f
    def ev(s,P): return s.f(A(P)).astype(np.float32)
    def grad(s,P,e=.01):
        P=A(P); G=np.stack([s.ev(P+np.eye(3,dtype=np.float32)[k]*e)-s.ev(P-np.eye(3,dtype=np.float32)[k]*e) for k in range(3)],1); return (G/(np.linalg.norm(G,axis=1,keepdims=True)+1e-12)).astype(np.float32)
    def mesh(s,lo,hi,h):
        from skimage.measure import marching_cubes
        lo=np.array(lo,np.float32); n=np.ceil((np.array(hi)-lo)/h).astype(int)+1; ax=[lo[k]+h*np.arange(n[k]) for k in range(3)]; X=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); g=np.concatenate([s.ev(X[i:i+400000]) for i in range(0,len(X),400000)]).reshape(tuple(n)); v,f_,_,_=marching_cubes(g,0.); return (v*h+lo).astype(np.float32),f_.astype(np.int32)
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
smax=lambda a,b,k:np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
# rabo: raiz torcida que apunta al frente como un cuerno roto
RA=[(.0,.72,-.02),(.02,1.02,-.05),(.00,1.30,-.10),(.07,1.52,.00),(.21,1.64,.17),(.38,1.63,.33)]; _rb=S().tube(RA,[.30,.215,.180,.158,.128,.085],.06)
def rabo(P): P=np.asarray(P,np.float32); a=np.arctan2(P[:,0]-.05,P[:,2]); return _rb.ev(P)-.026*np.sin(a*6+P[:,1]*3.2)-.012*fbm(P,5,2,.5,3)
def cascara(P): return smax(fuera(P),-dentro(P),.02)
def arriba(P):
    d,g,s,_,_=rajada(P); f=smin(fuera(P),rabo(P),.10); f=smax(f,-dentro(P),.02); f=smax(f,-(d-g-.006+s)*.72,.025)
    for k in 'LR': f=smax(f,-ojo(P,k),.02)
    return smax(f,-tajo(P),.015)
def abajo(P): d,g,_,i,_=rajada(P); f=cascara(P); f=smax(f,(d+g+.006-i)*.72,.025); return f
ARR,ABA=Fn(arriba),Fn(abajo)
def grietas(P,k=1.):
    """0..1 cerca de una grieta de la cascara, y su nucleo encendido"""
    W=P+.22*np.stack([fbm(P,1.6,3,.55,60+i) for i in range(3)],1); a,b,_=worley(W,1.15,23,1.); c,d,_=worley(W+4.,2.6,29,1.); m=sstep(-.22,.16,fbm(P,.8,2,.5,41)); e1=(b-a); e2=(d-c)+.10*(1-sstep(-.05,.25,fbm(P,1.1,2,.5,43)))
    return e1,e2,m
def borde(P):
    """distancia aproximada al canto de ojos y boca"""
    d,g,s,i,th=rajada(P); b=np.where(np.abs(th)<1.32,np.minimum(np.abs(d-g+s),np.abs(d+g-i)),9.); return np.minimum(np.minimum(b,np.abs(tajo(P))),np.minimum(np.abs(ojo(P,'L')),np.abs(ojo(P,'R'))))
def pinta(P,N,ao,p):
    th,ro,y=polar(P); fo=fuera(P); ta=rabo(P); tallo=(ta<.03)&(fo>-.02); hondo=np.clip(-fo/GR,0,1)
    n1=fbm(P,1.1,5,.55,3); n2=fbm(P,4.5,4,.55,5); n3=fbm(P,11,3,.55,6); g=gajo(th)
    col=mix(hexc_('#d6781f'),hexc_('#9a4a12'),np.clip(.40+1.0*n1+.42*g,0,1)); col=mix(col,hexc_('#efa650'),.55*np.clip(1-g*2.2,0,1)*sstep(-.1,.35,n1+n2*.5)); col=mix(col,hexc_('#6b5320'),.50*sstep(.12,.5,fbm(P,1.7,4,.6,9)))   # moho verdoso
    vet=sstep(.72,.96,ridged(np.stack([th*5.2,y*1.2,ro*0],1),1.,3,.5,12)); col=mix(col,hexc_('#a3551a'),.35*vet); po=sstep(.12,.02,worley(P,7.,14)[0]); col=mix(col,hexc_('#3a200c'),.50*po*(n2>0)); col=col*(1+.20*n3)[:,None]
    # tizne: abajo, en los cantos, en el tajo y escurrido desde los ojos
    bo_=borde(P); esc=0
    for k in 'LR':
        a,h=OJO[k]; u=wrap(th-a)*1.38; esc=np.maximum(esc,np.exp(-(u/.30)**2)*sstep(h+.05,h-.15,y)*sstep(h-.75,h-.25,y)*sstep(-.25,.35,fbm(np.stack([th*7,y*1.1,ro*0],1),1.,3,.6,44)))
    qu=np.clip(sstep(-.45,-1.10,y+.35*n1)+.95*sstep(.17,.0,bo_+.05*n2)+.30*sstep(.55,1.05,y)*sstep(.9,.2,ro)+.45*esc,0,1); car=mix(hexc_('#140c08'),hexc_('#33241a'),np.clip(.5+n2*1.6,0,1)); col=mix(col,car,.94*qu)
    e1,e2,m=grietas(P); z=np.clip(sstep(.62,.10,np.abs(wrap(th+.75))/1.6)*.9+sstep(.35,.0,np.abs(y+.45))*.35-.25*sstep(.2,-.2,m-.5),0,1); m=np.clip(m*(.18+.95*z),0,1)
    c1=sstep(.050,.012,e1)*m; c2=sstep(.040,.008,e2)*m; bo=np.clip(sstep(.13,.03,e1)*m*1.1+sstep(.09,.02,e2)*.6*m,0,1); col=mix(col,hexc_('#0f0704'),.86*bo); lu=np.clip(c1*.66+c2*.46,0,1)*(.55+.45*sstep(-.2,.25,fbm(P,2.6,3,.5,15)))
    lu=np.maximum(lu,.42*sstep(.035,.0,bo_)*(hondo<.3))       # filo encendido de los cantos
    # adentro: pulpa quemada; la brasa esta abajo, asi que arriba queda oscuro
    pul=mix(hexc_('#5a200a'),hexc_('#1c0904'),np.clip(.5+n2,0,1)); k=sstep(.10,.32,hondo); col=np.where(tallo[:,None],col,mix(col,pul,k)); al=sstep(.62,-.62,y); lin=np.clip(sstep(.25,.95,hondo)*(.10+.74*al)*(.50+.80*np.clip(.5+1.7*fbm(P,2.6,4,.62,18),0,1)),0,1); lu=np.where(hondo>.22,lin,lu)
    ct=mix(hexc_('#5a4a2a'),hexc_('#1d130b'),np.clip(.45+n1+n2*.6,0,1)); ct=mix(ct,hexc_('#7d6a3e'),.5*sstep(.2,.7,np.sin(np.arctan2(P[:,0]-.05,P[:,2])*6+P[:,1]*3.2))); col=np.where(tallo[:,None],ct,col); lu=np.where(tallo,.0,lu)
    ro_=np.clip(np.where(tallo,.82,.40+.20*n1+.36*qu+.25*bo+.12*g),.2,1); ro_=np.where(hondo>.22,.9,ro_)
    def alto(P,N):
        e1,e2,m=grietas(P); th,ro,y=polar(P); z=np.clip(sstep(.62,.10,np.abs(wrap(th+.75))/1.6)*.9+sstep(.35,.0,np.abs(y+.45))*.35-.25*sstep(.2,-.2,m-.5),0,1); m=np.clip(m*(.18+.95*z),0,1); ta=rabo(P); hond=np.clip(-fuera(P)/GR,0,1); pi=(hond<.22); qu=np.clip(sstep(-.45,-1.10,y)+.9*sstep(.17,.0,borde(P)),0,1); h=-.065*sstep(.075,.0,e1)*m-.034*sstep(.055,.0,e2)*m+.012*sstep(.20,.08,e1)*m; h=h+.012*fbm(P,5,4,.55,21)+.020*qu*ridged(P,(3.2,3.2,3.2),3,.55,22)-.012*sstep(.16,.0,worley(P,7.,14)[0])+.004*fbm(P,18,2,.5,25); return np.where(ta<.03,.03*fbm(P,(9,2,9),3,.6,8),np.where(pi,h,.05*fbm(P,4,4,.6,24)))
    return dict(color=np.clip(col,0,1)*(.40+.60*ao[:,None]),rough=ro_,metal=lu,height=alto)
def hexc_(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
if __name__=='__main__':
    import time,cv2; t=time.time(); V,F=ARR.mesh((-1.85,-.9,-1.75),(1.85,1.95,1.75),.04); W,G=ABA.mesh((-1.85,-1.5,-1.75),(1.85,.9,1.75),.04); print(len(F),len(G),round(time.time()-t,1))
    from sc import vnormals,orient; F=orient(V,F); G=orient(W,G)
    def ve(V,F,M):
        Q=V@M.T; N=vnormals(V,F)@M.T; f=Q[F].mean(1); n=N[F].mean(1); return f,n,V[F].mean(1)
    ims=[]
    for yaw,pit in((0,8),(35,8),(-40,10),(180,10)):
        a,b=np.radians(yaw),np.radians(pit); M=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); S_=520; im=np.zeros((S_,S_,3)); zb=np.full((S_,S_),-9.)
        for V_,F_,c in((V,F,(.35,.60,.95)),(W,G,(.25,.45,.85))):
            f,n,r=ve(V_,F_,M); h=np.clip(-fuera(r)/GR,0,1); sh=np.clip(n@np.array([-.4,.6,.7])/1.0,0,1)*.8+.15; c_=np.where((h>.25)[:,None],np.array([.10,.55,1.]),np.array(c)*sh[:,None]); u=((f[:,0]+1.95)/3.9*S_).astype(int); v=((1.95-f[:,1])/3.9*S_).astype(int); o=np.argsort(f[:,2]); u,v,z,c_=u[o],v[o],f[o,2],c_[o]
            for dx in(0,1):
                for dy in(0,1): uu,vv=np.clip(u+dx,0,S_-1),np.clip(v+dy,0,S_-1); m=z>=zb[vv,uu]; im[vv[m],uu[m]]=c_[m]; np.maximum.at(zb,(vv,uu),z)
        ims.append(im)
    cv2.imwrite(SALIDA+'calabaza.png',(np.hstack(ims)*255).astype(np.uint8)); print(round(time.time()-t,1))
