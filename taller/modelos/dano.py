"""Mascaras de daño progresivo. R: nivel en que se abre la herida, G: nivel en que aparece el moreton, B: nivel en que se cae el pedazo (o detalle interior).
Todo se dibuja en vista frontal y de espalda sobre la malla final y luego pasa al espacio UV."""
import numpy as np,cv2,sys,os
from leemon import lee
from bake import Part
from rutas import ASSETS as OUT
rg=np.random.default_rng(4)
def ruido(h,w,esc,sem=0,oct=4):
    r=np.random.default_rng(sem); o=np.zeros((h,w),np.float32); a=1.; tot=0
    for i in range(oct):
        n=max(2,int(esc*2**i)); g=r.random((max(2,int(n*h/w)),n)).astype(np.float32); o+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); tot+=a; a*=.55
    return np.clip(o/tot,0,1)*2-1
class Lienzo:
    def __init__(s,x0,x1,y0,y1,S,sem=1): s.x0,s.y1,s.S=x0,y1,S; s.W,s.H=int((x1-x0)*S),int((y1-y0)*S); s.T=np.ones((s.H,s.W),np.float32); s.G=s.T.copy(); s.C=s.T.copy(); s.n=ruido(s.H,s.W,14,sem); s.n2=ruido(s.H,s.W,46,sem+9,3)
    def caja(s,P,m):
        P=np.atleast_2d(P); a=P.min(0)-m; b=P.max(0)+m; i0=max(0,int((a[0]-s.x0)*s.S)); i1=min(s.W,int((b[0]-s.x0)*s.S)+1); j0=max(0,int((s.y1-b[1])*s.S)); j1=min(s.H,int((s.y1-a[1])*s.S)+1)
        if i1<=i0 or j1<=j0: return None
        x=s.x0+(np.arange(i0,i1)+.5)/s.S; y=s.y1-(np.arange(j0,j1)+.5)/s.S; X,Y=np.meshgrid(x.astype(np.float32),y.astype(np.float32)); return (slice(j0,j1),slice(i0,i1)),X,Y
    def trazo(s,P,w,t0,t1=None,punta=.55,borde=.35,ch='T',p=2.):
        """linea que se abre: w semiancho cuando el daño es total; t1 = nivel en que llega a la punta"""
        P=np.array(P,float); b=s.caja(P,w*2.2); 
        if b is None: return
        sl,X,Y=b; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; tot=L[-1]; best=np.full(X.shape,9.,np.float32); U=np.zeros_like(best); X=X+s.n[sl]*w*borde*1.3+s.n2[sl]*w*borde*.6; Y=Y+s.n[sl][::-1,::-1]*w*borde
        for i in range(len(P)-1):
            d=P[i+1]-P[i]; q=np.clip(((X-P[i,0])*d[0]+(Y-P[i,1])*d[1])/(d@d+1e-12),0,1); D=np.hypot(X-P[i,0]-q*d[0],Y-P[i,1]-q*d[1]); m=D<best; best[m]=D[m]; U[m]=(L[i]+q[m]*(L[i+1]-L[i]))/tot
        tp=np.maximum(np.sin(np.pi*np.clip(U,.02,.98)),.05)**punta if punta else 1.; v=t0+(0 if t1 is None else (t1-t0)*U)+(1-t0)*(best/(w*tp))**p; A=getattr(s,ch); A[sl]=np.minimum(A[sl],v)
    def garra(s,a,b,w,t0,n=3,gap=.016,dt=.08,curva=.12):
        a,b=np.array(a,float),np.array(b,float); d=b-a; q=np.array([-d[1],d[0]])/np.linalg.norm(d)
        for i in range(n):
            o=q*(i-(n-1)/2)*gap; e=1-.18*abs(i-(n-1)/2); u=np.linspace(0,1,9)[:,None]; P=a+o+(d*e)*(u+.05*i)+q*curva*np.linalg.norm(d)*np.sin(u*3.14); s.trazo(P,w,t0+dt*i)
    def parche(s,c,rx,ry,t0,ang=0,irr=.45,p=2.4,ch='T',fleco=0.):
        c=np.array(c,float); b=s.caja(c,max(rx,ry)*1.9); 
        if b is None: return
        sl,X,Y=b; x,y=X-c[0],Y-c[1]; ca,sa=np.cos(ang),np.sin(ang); u,v=(x*ca+y*sa)/rx,(-x*sa+y*ca)/ry; r=np.hypot(u,v); r=r*(1+irr*s.n[sl]+irr*.4*s.n2[sl])+fleco*np.maximum(0,np.abs(u)-.5)*s.n2[sl]; vv=t0+(1-t0)*np.maximum(r,0)**p; A=getattr(s,ch); A[sl]=np.minimum(A[sl],vv)
    def moreton(s,c,r,t0,ry=None): s.parche(c,r,ry or r,t0,irr=.35,p=1.6,ch='G')
    def grieta(s,c,ang,largo,w,t0,t1,ramas=2,sem=0,dob=.55,paso=.006,ch='T'):
        r=np.random.default_rng(sem); P=[np.array(c,float)]; a=ang; n=max(3,int(largo/paso)); br=[]
        for i in range(n):
            a+=r.normal(0,dob)*.6; a=a*.7+ang*.3; P.append(P[-1]+paso*np.array([np.cos(a),np.sin(a)])); 
            if ramas and r.random()<ramas*1.7/n: br.append((i/n,P[-1].copy(),a+r.choice([-1,1])*r.uniform(.5,1.1)))
        s.trazo(P,w,t0,t1,punta=.0,borde=.10,ch=ch)
        for u,q,b in br: s.grieta(q,b,largo*r.uniform(.3,.6),w*.8,t0+(t1-t0)*u,t1+.08,max(0,ramas-1),sem*7+int(u*99)+1,dob,paso,ch)
    def estrella(s,c,n,largo,w,t0,t1,sem=0,ramas=2,a0=0.):
        r=np.random.default_rng(sem)
        for i in range(n): s.grieta(c,a0+i*6.283/n+r.uniform(-.35,.35),largo*r.uniform(.6,1.15),w,t0+.04*i/n,t1,ramas,sem*13+i)
def muestra(L,A,P,ch):
    M=getattr(L,ch); u=((P[:,0]-L.x0)*L.S-.5).astype(np.float32); v=((L.y1-P[:,1])*L.S-.5).astype(np.float32); o=np.ones(len(P),np.float32); n=len(P); k=30000
    for i in range(0,n,k): o[i:i+k]=cv2.remap(M,u[i:i+k].reshape(1,-1),v[i:i+k].reshape(1,-1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=1.)[0]
    return o
def hornea(mon,parte,frente,espalda,res,detalle=True,corte=(.02,.30),nombre=None,q=88,fib=(1.,1.)):
    h,P=lee(mon); d=P[parte]; p=Part(d['V'],d['N'],d['UV'],d['F']).texels(res); X,N=p.P,p.Nh; R={}
    for ch in 'TGC':
        v=np.ones(len(X),np.float32)
        for L,sg in ((frente,1),(espalda,-1)):
            if L is None: continue
            w=np.clip((N[:,2]*sg-corte[0])/(corte[1]-corte[0]),0,1); w=w*w*(3-2*w); m=muestra(L,None,X,ch); v=np.minimum(v,1-(1-m)*w)
        R[ch]=np.clip(v,0,1)
    # C: pedazo que se cae; si no hay, se guarda detalle interior
    if detalle:
        H0=1024; a=ruido(H0,H0,60,77,5); b=ruido(H0,H0,22,78,4); k=2600.; u=((X[:,0]*fib[0]+X[:,2]*.35)*k%H0).astype(np.float32); v=((X[:,1]*fib[1]+X[:,2]*.2)*k%H0).astype(np.float32); m=lambda A:np.concatenate([cv2.remap(A,u[q:q+30000].reshape(1,-1),v[q:q+30000].reshape(1,-1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)[0] for q in range(0,len(X),30000)])
        n1,n2=m(a),m(b); c=np.clip((1-np.abs(n1)*2.6)*.65+(n2*.5+.5)*.45-.05,0,1)
    else: c=R['C']
    im=p.image(np.stack([R['T'],R['G'],c],1),fill=(1,1,1) if not detalle else (1,1,.5)); n=nombre or d['tex']; f=OUT+n+'_d.webp'; cv2.imwrite(f,cv2.cvtColor(im,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,q]); print(n+'_d',res,os.path.getsize(f)//1024,'KB'); return p,R
S=4200; ST=2000
def cab(y0,y1,sem): return Lienzo(-.17,.17,y0,y1,S,sem),Lienzo(-.17,.17,y0,y1,S//2,sem+50)
def tor(y0,y1,sem): return Lienzo(-.62,.62,y0,y1,ST,sem),Lienzo(-.62,.62,y0,y1,ST,sem+50)
def lobo():
    F,B=cab(1.70,2.10,1); 
    F.garra((-.094,1.950),(-.036,1.842),.0100,.18,3,.024,.09); F.parche((-.080,1.842),.022,.013,.50,.5); F.trazo([(-.040,1.815),(-.045,1.795),(-.043,1.770)],.005,.46)
    F.trazo([(.026,1.930),(.052,1.936),(.092,1.914)],.0100,.14); F.garra((.022,1.892),(.078,1.820),.0092,.32,3,.021,.10); F.parche((.090,1.868),.020,.014,.60,-.4); F.trazo([(.040,1.815),(.046,1.796),(.042,1.766)],.005,.55); F.trazo([(-.016,1.874),(.018,1.864)],.0055,.42)
    for x,y,r,t in ((-.056,1.893,.050,.10),(.056,1.893,.050,.14),(-.088,1.848,.052,.32),(.088,1.85,.052,.36),(0,1.855,.055,.5),(0,1.945,.05,.6)): F.moreton((x,y),r,t)
    B.garra((-.06,1.98),(.05,1.86),.008,.35,3,.024); B.moreton((0,1.92),.09,.4); hornea('lobo','cabeza',F,B,1024)
    F2,_=cab(1.70,2.10,3); F2.trazo([(.022,1.80),(.050,1.785)],.006,.4); F2.trazo([(-.030,1.795),(-.056,1.782)],.006,.55); F2.moreton((0,1.78),.06,.4); hornea('lobo','mandibula',F2,None,512)
    F,B=tor(1.0,1.80,5); F.garra((-.165,1.635),(.060,1.420),.0175,.16,4,.045,.09); F.parche((.135,1.565),.040,.022,.48,.4); F.garra((.190,1.465),(.090,1.310),.0150,.36,3,.040,.10); F.parche((-.075,1.315),.030,.020,.68,-.3); F.garra((-.30,1.66),(-.235,1.56),.010,.5,3,.024); F.garra((.31,1.64),(.25,1.55),.010,.6,3,.024)
    for x,y,r,t in ((-.05,1.53,.13,.2),(.13,1.40,.10,.34),(-.13,1.38,.10,.45),(0,1.30,.09,.6)): F.moreton((x,y),r,t)
    B.garra((.18,1.64),(-.06,1.40),.0175,.18,4,.046,.10); B.parche((-.13,1.50),.038,.022,.55,.5); B.garra((-.20,1.41),(-.05,1.29),.0145,.42,3,.036); B.moreton((0,1.52),.16,.3); B.moreton((0,1.34),.12,.5); hornea('lobo','cuerpo',F,B,1024)
def momia():
    F,B=cab(1.80,2.13,11)
    for c,rx,ry,t,a in (((.055,1.918),.034,.013,.16,-.12),((.046,2.022),.040,.012,.32,.10),((.080,1.985),.015,.020,.46,.2),((.040,1.870),.026,.011,.56,.1),((.030,2.072),.036,.011,.70,-.15),((-.055,1.925),.034,.034,.40,0),((-.03,2.03),.03,.03,.6,0)): F.parche(c,rx,ry,t,a,irr=.55,fleco=.6)
    for x,y,r,t in ((.05,1.93,.05,.2),(.04,2.03,.05,.4)): F.moreton((x,y),r,t)
    for c,rx,ry,t in (((.02,1.99),.05,.012,.3),((-.03,1.92),.05,.012,.5),((.0,2.05),.045,.011,.7)): B.parche(c,rx,ry,t,irr=.5,fleco=.6)
    hornea('momia','cabeza',F,B,1024,fib=(.35,1.5))
    M,_=cab(1.80,2.13,13); M.estrella((-.062,1.948),5,.075,.0019,.10,.66,3,1); M.estrella((-.042,2.045),4,.070,.0018,.30,.82,5,1); M.parche((-.060,1.918),.026,.024,.58,.3,irr=.6,p=5.,ch='C'); M.parche((-.070,2.050),.022,.018,.80,.3,irr=.6,p=5.,ch='C'); M.moreton((-.06,1.94),.05,.15); M.moreton((-.04,2.04),.05,.4); hornea('momia','mascara',M,None,1024,detalle=False)
    F,B=tor(.95,1.88,15); r=np.random.default_rng(8)
    for L,sm in ((F,3),(B,6)):
        r=np.random.default_rng(sm); ys=np.linspace(1.27,1.60,9)
        for i,y in enumerate(ys): L.parche((r.uniform(-.12,.12),y),r.uniform(.045,.085),r.uniform(.012,.019),.14+.80*((i*5)%9)/9,r.uniform(-.14,.14),irr=.5,fleco=.7)
        for x in (-.30,.30): L.parche((x+r.uniform(-.02,.02),1.66),.045,.014,r.uniform(.3,.6),.5*np.sign(x)*-1,irr=.5,fleco=.7); L.parche((x*1.35,1.52),.036,.013,r.uniform(.4,.75),.8*np.sign(x)*-1,irr=.5,fleco=.7)
        for k in range(6): L.moreton((r.uniform(-.15,.15),r.uniform(1.27,1.6)),r.uniform(.05,.09),.2+.1*k)
    hornea('momia','cuerpo',F,B,1024,fib=(.35,1.5))
def galvano():
    F,B=cab(1.86,2.18,21)
    F.moreton((-.045,2.028),.052,.06); F.trazo([(-.078,2.066),(-.048,2.074),(-.020,2.062)],.0062,.18); F.trazo([(-.066,1.962),(-.072,1.935),(-.056,1.900)],.0075,.36); F.moreton((-.062,1.965),.045,.28); F.grieta((-.075,2.03),2.6,.05,.0032,.55,.9,2,4)
    F.moreton((.058,1.972),.048,.12); F.trazo([(.040,1.992),(.062,1.970),(.078,1.930)],.0072,.24); F.trazo([(.018,1.952),(.026,1.922)],.0050,.40); F.moreton((.02,1.93),.042,.42); F.grieta((.07,2.06),.6,.05,.0032,.6,.9,2,6); F.trazo([(-.004,2.145),(.002,2.108),(-.003,2.070)],.0065,.48); F.moreton((0,1.99),.028,.3); F.moreton((.03,2.10),.05,.55)
    B.trazo([(-.05,2.09),(.01,2.03),(.04,1.95)],.008,.3); B.trazo([(.05,2.08),(.02,2.0)],.007,.55); B.moreton((0,2.02),.08,.3); hornea('galvano','cabeza',F,B,1024)
    F,B=tor(1.0,1.92,23)
    F.trazo([(.100,1.690),(.108,1.610),(.140,1.556),(.200,1.560)],.0125,.22); F.trazo([(-.205,1.572),(-.140,1.536),(-.088,1.545),(-.080,1.620)],.0125,.36); F.trazo([(-.115,1.400),(-.075,1.300)],.011,.52); F.trazo([(.140,1.470),(.095,1.395)],.011,.46); F.trazo([(-.045,1.80),(-.075,1.72)],.010,.60); F.trazo([(.02,1.37),(.06,1.29)],.010,.72)
    for x,y,r,t in ((.140,1.455,.080,.12),(-.150,1.455,.080,.20),(-.160,1.650,.075,.32),(.02,1.37,.080,.40),(.17,1.67,.07,.48),(0,1.70,.06,.58),(.30,1.62,.06,.4),(-.32,1.62,.06,.5)): F.moreton((x,y),r,t)
    B.trazo([(-.16,1.68),(-.10,1.60),(-.09,1.52)],.0125,.25); B.trazo([(.18,1.60),(.11,1.53),(.10,1.44)],.0125,.42); B.trazo([(-.06,1.42),(.03,1.36)],.011,.6)
    for x,y,r,t in ((-.14,1.55,.10,.2),(.14,1.50,.10,.3),(0,1.38,.09,.45),(.15,1.70,.07,.5)): B.moreton((x,y),r,t)
    hornea('galvano','cuerpo',F,B,1024)
def farol():
    F,B=cab(1.78,2.10,31)
    F.parche((-.050,1.955),.030,.020,.18,.4); F.trazo([(-.106,1.992),(-.078,1.950),(-.034,1.934)],.0065,.30); F.parche((-.092,1.912),.020,.017,.44); F.parche((-.03,2.02),.022,.014,.66,.2)
    F.parche((.046,1.968),.026,.022,.22,-.4); F.trazo([(.026,2.018),(.070,1.985),(.102,1.948)],.0065,.36); F.parche((.094,1.924),.020,.018,.50); F.parche((.035,2.03),.022,.013,.72,-.3)
    for x,y,r,t in ((-.07,1.97,.05,.1),(.07,1.97,.05,.16),(0,1.95,.05,.4)): F.moreton((x,y),r,t)
    B.parche((-.04,1.98),.04,.022,.3,.3); B.parche((.05,1.93),.035,.022,.5,-.3); B.moreton((0,1.95),.09,.3); hornea('farol','cabeza',F,B,1024)
    F2,_=cab(1.78,2.10,33); F2.parche((-.052,1.848),.022,.016,.34,.2); F2.parche((.058,1.853),.022,.016,.46,-.2); F2.parche((.0,1.832),.024,.010,.66); F2.moreton((-.05,1.85),.04,.2); F2.moreton((.05,1.85),.04,.3); hornea('farol','mandibula',F2,None,512)
    F,B=tor(1.0,1.86,35)
    for c,rx,ry,t,a in (((-.070,1.560),.048,.030,.16,.4),((.085,1.455),.050,.032,.28,-.3),((.015,1.335),.044,.026,.46,.2),((-.110,1.405),.036,.028,.56,0),((.120,1.610),.040,.024,.64,.5),((-.28,1.62),.035,.022,.5,.4),((.30,1.60),.035,.022,.4,-.4)): F.parche(c,rx,ry,t,a)
    F.garra((-.02,1.62),(.10,1.52),.010,.38,3,.028); F.garra((-.16,1.50),(-.06,1.36),.010,.6,3,.026)
    for x,y,r,t in ((-.07,1.55,.09,.15),(.09,1.45,.09,.25),(0,1.33,.08,.4)): F.moreton((x,y),r,t)
    for c,rx,ry,t,a in (((.08,1.58),.05,.03,.25,.4),((-.09,1.46),.05,.032,.4,-.3),((.03,1.34),.045,.026,.6,.2)): B.parche(c,rx,ry,t,a)
    B.garra((-.16,1.64),(.0,1.50),.011,.32,3,.03); B.moreton((0,1.5),.15,.3); hornea('farol','cuerpo',F,B,1024)
def vesperia():
    F,B=cab(1.84,2.16,41)
    # venas negras que se extienden bajo la piel
    for i,(c,a,l,t) in enumerate((((-.060,1.985),-2.5,.052,.26),((-.056,1.978),-1.9,.060,.30),((-.062,1.998),2.7,.045,.38),((-.050,2.012),2.0,.050,.46),((-.058,1.895),2.0,.055,.40),((.060,1.985),-.6,.052,.30),((.056,1.978),-1.2,.060,.36),((.062,1.998),.45,.045,.42),((.050,2.012),1.1,.050,.5),((.058,1.895),1.1,.055,.46),((.0,2.05),1.6,.05,.62),((-.02,2.03),2.2,.05,.6),((.02,2.03),.9,.05,.66))): F.grieta(c,a,l,.0021,t,min(.96,t+.42),2,60+i,.8,ch='C')
    F.trazo([(-.066,2.034),(-.046,2.037),(-.026,2.024)],.0052,.14); F.trazo([(-.048,1.956),(-.062,1.936)],.0045,.52); F.trazo([(.044,1.968),(.078,1.940)],.0050,.22); F.trazo([(.014,1.912),(.021,1.886)],.0046,.32); F.trazo([(-.018,1.905),(-.022,1.880)],.0040,.6); F.trazo([(.005,1.940),(.007,1.918)],.0035,.44)
    for x,y,r,t in ((-.052,1.972,.040,.05),(.052,1.972,.040,.12),(.030,1.895,.034,.38),(-.030,1.895,.034,.48),(-.04,2.03,.03,.3)): F.moreton((x,y),r,t)
    B.trazo([(-.04,2.05),(.03,1.98)],.006,.4); hornea('vesperia','cabeza',F,B,1024,detalle=False)
    F,B=tor(1.0,1.90,43)
    for L in (F,B):
        for i,(c,a,l,t) in enumerate((((-.02,1.80),-2.0,.16,.22),((.02,1.80),-1.1,.16,.26),((-.05,1.77),-2.7,.18,.34),((.05,1.77),-.4,.18,.38),((0,1.79),-1.57,.12,.3))): L.grieta(c,a,l,.0036,t,min(.97,t+.45),3,90+i,.8,.012,ch='C')
    F.trazo([(-.19,1.735),(-.12,1.69)],.0065,.24); F.trazo([(.10,1.725),(.18,1.70)],.0065,.34)
    for x,y,r,t in ((-.15,1.70,.06,.1),(.13,1.70,.06,.18),(-.29,1.60,.05,.3),(.29,1.60,.05,.4),(0,1.71,.05,.5)): F.moreton((x,y),r,t)
    B.garra((-.14,1.73),(.05,1.68),.009,.3,3,.024); B.moreton((0,1.7),.12,.3); hornea('vesperia','cuerpo',F,B,1024,detalle=False)
def umbra():
    # la misma rotura para las dos mascaras
    M,_=cab(2.16,2.47,51); M.estrella((-.050,2.305),5,.090,.0019,.06,.62,21,2); M.estrella((.046,2.352),5,.085,.0019,.10,.72,23,2,.4); M.estrella((.006,2.255),4,.060,.0017,.36,.88,25,1); M.parche((-.060,2.290),.028,.026,.50,.3,irr=.75,p=6.,ch='C'); M.parche((.056,2.372),.026,.024,.62,.2,irr=.75,p=6.,ch='C'); M.parche((-.035,2.395),.022,.018,.84,.1,irr=.75,p=6.,ch='C')
    for x,y,r,t in ((-.05,2.30,.05,.1),(.045,2.35,.05,.2),(0,2.25,.05,.4)): M.moreton((x,y),r,t)
    hornea('umbra','mascara_risa',M,None,1024,detalle=False); hornea('umbra','mascara_llanto',M,None,1024,detalle=False)
    F,B=tor(1.42,2.24,55)
    for P,w,t in (([(-.175,2.035),(-.150,1.965),(-.118,1.905),(-.112,1.850)],.011,.16),([(.185,1.985),(.155,1.915),(.150,1.850),(.118,1.800)],.011,.26),([(-.150,1.800),(-.122,1.735),(-.128,1.680)],.010,.42),([(.135,1.745),(.112,1.680),(.120,1.620)],.010,.54),([(-.345,2.02),(-.320,1.95),(-.330,1.89)],.008,.38),([(.345,2.02),(.318,1.95),(.332,1.88)],.008,.50),([(.150,2.110),(.185,2.060)],.009,.66)): F.trazo(P,w,t,borde=.8)
    F.garra((-.10,2.00),(-.17,1.88),.0065,.34,2,.026); F.garra((.12,1.93),(.18,1.83),.0065,.46,2,.026)
    for P,w,t in (([(.08,2.05),(.11,1.97),(.10,1.90)],.011,.20),([(-.10,1.95),(-.13,1.86),(-.12,1.79)],.011,.34),([(.05,1.78),(.07,1.71),(.06,1.65)],.010,.5),([(-.06,2.09),(-.04,2.03)],.009,.62)): B.trazo(P,w,t,borde=.8)
    for L in (F,B):
        for x,y,r,t in ((-.13,1.92,.09,.2),(.13,1.86,.09,.3),(0,1.7,.1,.5)): L.moreton((x,y),r,t)
    hornea('umbra','casaca',F,B,1024)
def tizon():
    # la cascara se raja en estrellas y se le caen pedazos; por ahi se le ve la lumbre
    F,B=cab(2.09,2.45,61)
    F.estrella((-.098,2.262),5,.105,.0040,.10,.62,31,2); F.parche((-.118,2.238),.030,.024,.46,.3,irr=.75,p=5.); F.estrella((-.052,2.345),4,.080,.0036,.34,.80,33,2); F.parche((-.070,2.352),.026,.018,.72,-.2,irr=.7,p=5.)
    F.estrella((.112,2.236),5,.105,.0040,.14,.66,35,2,.4); F.parche((.126,2.252),.028,.026,.54,.1,irr=.75,p=5.); F.estrella((.030,2.352),4,.080,.0036,.40,.84,37,2); F.parche((.046,2.166),.026,.018,.66,.3,irr=.7,p=5.); F.grieta((0,2.205),1.45,.11,.0040,.26,.74,3,39)
    for x,y,r,t in ((-.10,2.26,.06,.10),(.105,2.24,.06,.14),(0,2.30,.06,.34),(-.05,2.17,.05,.40),(.05,2.35,.06,.5)): F.moreton((x,y),r,t)
    B.estrella((.05,2.28),5,.11,.0042,.24,.74,41,2); B.estrella((-.06,2.22),4,.09,.0040,.46,.86,43,2); B.parche((.08,2.24),.030,.026,.62,.2,irr=.75,p=5.); B.moreton((0,2.26),.09,.3); hornea('tizon','cabeza',F,B,1024)
    F2,B2=cab(2.09,2.45,63); F2.estrella((-.070,2.150),5,.085,.0040,.20,.70,45,2); F2.estrella((.076,2.150),5,.085,.0040,.30,.78,47,2); F2.parche((-.030,2.160),.024,.018,.58,.1,irr=.7,p=5.); F2.parche((.10,2.170),.024,.020,.70,.2,irr=.7,p=5.); B2.estrella((0,2.17),5,.09,.0040,.4,.82,49,2)
    for x,y,r,t in ((-.07,2.15,.05,.16),(.07,2.15,.05,.24)): F2.moreton((x,y),r,t)
    hornea('tizon','mandibula',F2,B2,512)
    F,B=tor(1.34,2.12,65); F.estrella((-.050,1.955),5,.17,.0050,.14,.66,51,3); F.estrella((.075,1.900),5,.16,.0050,.30,.78,53,3); F.estrella((0,1.700),4,.15,.0046,.44,.86,55,2); F.parche((.030,1.965),.030,.022,.60,.3,irr=.7,p=4.); F.parche((-.055,1.790),.028,.022,.74,-.2,irr=.7,p=4.)
    for x in (-.40,.40): F.estrella((x,1.86),4,.09,.0044,.4,.8,57+int(x*10),2)
    for x,y,r,t in ((-.05,1.95,.10,.2),(.08,1.90,.10,.3),(0,1.72,.10,.45)): F.moreton((x,y),r,t)
    B.estrella((.05,1.95),5,.16,.0050,.3,.8,59,2); hornea('tizon','cuerpo',F,B,1024)
    F,B=tor(1.34,2.12,67)
    for P,w,t in (([(-.205,1.990),(-.190,1.915),(-.165,1.850),(-.172,1.800)],.0115,.18),([(.215,1.965),(.190,1.890),(.196,1.820),(.170,1.770)],.0115,.28),([(-.165,1.735),(-.140,1.670),(-.150,1.610)],.010,.44),([(.160,1.690),(.140,1.625),(.146,1.570)],.010,.56),([(-.235,1.800),(-.215,1.740)],.009,.66),([(.120,2.055),(.165,2.020)],.009,.5)): F.trazo(P,w,t,borde=.8)
    F.garra((-.14,1.90),(-.21,1.79),.0070,.36,2,.028); F.garra((.15,1.83),(.21,1.73),.0070,.50,2,.028)
    for P,w,t in (([(.09,1.98),(.12,1.89),(.10,1.81)],.012,.22),([(-.11,1.93),(-.14,1.83),(-.12,1.75)],.012,.36),([(.04,1.76),(.07,1.68),(.05,1.61)],.011,.52),([(-.05,2.03),(-.02,1.97)],.010,.64)): B.trazo(P,w,t,borde=.8)
    for L in (F,B):
        for x,y,r,t in ((-.17,1.85,.09,.2),(.17,1.80,.09,.3),(0,1.65,.1,.5)): L.moreton((x,y),r,t)
    hornea('tizon','chaleco',F,B,1024)
TODOS=dict(tizon=tizon,lobo=lobo,momia=momia,galvano=galvano,farol=farol,vesperia=vesperia,umbra=umbra)
if __name__=='__main__':
    for n in (sys.argv[1:] or TODOS): TODOS[n]()
