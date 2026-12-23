"""Lona del ring con emblema propio (luna partida y puño), normal y rugosidad; texturas de efectos"""
import cairocffi as cr, numpy as np, cv2, math
from sc import *
from rutas import ASSETS as OUT
N=1024
def hx(h): h=h.lstrip('#'); return [int(h[i:i+2],16)/255 for i in (0,2,4)]
def emblem(c,s):
    """luna creciente con puño vendado en alto"""
    c.new_path(); c.arc(0,0,s,0,6.2832); c.set_line_width(s*.045); c.stroke(); c.arc(0,0,s*.90,0,6.2832); c.set_line_width(s*.012); c.stroke()
    for i in range(48):
        a=i/48*6.2832; r0,r1=s*.92,s*(.975 if i%4 else 1.0); c.move_to(math.cos(a)*r0,math.sin(a)*r0); c.line_to(math.cos(a)*r1,math.sin(a)*r1); c.set_line_width(s*.012); c.stroke()
    # creciente
    c.push_group(); c.arc(0,0,s*.80,0,6.2832); c.fill(); c.set_operator(cr.OPERATOR_CLEAR); c.arc(s*.24,-s*.10,s*.66,0,6.2832); c.fill(); c.set_operator(cr.OPERATOR_OVER); c.pop_group_to_source(); c.paint(); c.set_source_rgba(1,1,1,1)
    # puño
    c.save(); c.translate(s*.16,s*.06); k=s*.0105
    def rr(x,y,w,h,r): c.new_sub_path(); c.arc(x+w-r,y+r,r,-1.5708,0); c.arc(x+w-r,y+h-r,r,0,1.5708); c.arc(x+r,y+h-r,r,1.5708,3.1416); c.arc(x+r,y+r,r,3.1416,4.7124); c.close_path()
    for i in range(4): rr((-30+i*15.5)*k,(-40+abs(i-1.3)*2.6)*k,14*k,30*k,6.5*k); c.fill()
    rr(-30*k,-12*k,60.5*k,22*k,7*k); c.fill(); rr(-34*k,-8*k,40*k,14*k,7*k); c.fill()
    for i in range(4): c.save(); c.translate(0,(14+i*10.5)*k); c.rotate((-1)**i*.10); rr((-25+i*.8)*k,0,(50-i*1.6)*k,8.2*k,2*k); c.fill(); c.restore()
    c.restore()
def mask():
    su=cr.ImageSurface(cr.FORMAT_ARGB32,N,N); c=cr.Context(su); c.set_source_rgba(1,1,1,1); c.save(); c.translate(N/2,N/2); emblem(c,N*.255); c.restore()
    c.set_line_width(5); c.rectangle(46,46,N-92,N-92); c.stroke(); c.set_line_width(1.6); c.rectangle(60,60,N-120,N-120); c.stroke()
    for x,y,a in((0,0,0),(N,0,1.5708),(N,N,3.1416),(0,N,4.7124)):
        c.save(); c.translate(x,y); c.rotate(a); c.translate(118,118); 
        for q in range(3): c.arc(0,0,30-q*9,0,6.2832); c.set_line_width(2.4); c.stroke()
        for q in range(8): b=q*.7854; c.move_to(math.cos(b)*34,math.sin(b)*34); c.line_to(math.cos(b)*(50 if q%2 else 42),math.sin(b)*(50 if q%2 else 42)); c.stroke()
        c.restore()
    return np.frombuffer(su.get_data(),np.uint8).reshape(N,N,4)[...,3].astype(np.float32)/255
M=mask(); y,x=np.mgrid[0:N,0:N].astype(np.float32); P=np.stack([x.ravel()/N*6,y.ravel()/N*6,np.zeros(N*N)],1).astype(np.float32)
g=lambda f,o=4,s=1,m=0: fbm(P,f,o,.55,s,m).reshape(N,N)
big=g(.55,5,1); med=g(2.2,5,2); fine=g(14,3,3); st=g(.9,5,9); r1=np.clip(1-np.abs(g((5,.6,1),3,21))*7,0,1)*(g(.8,3,23)>.05); r2=np.clip(1-np.abs(g((.7,4.5,1),3,31))*7,0,1)*(g(.9,3,33)>.08)
wear=np.clip(sstep(-.05,.35,med+.3*fine),0,1); drops=np.zeros((N,N),np.float32); rng=np.random.default_rng(5)
for _ in range(90): a=rng.uniform(0,6.28); d=abs(rng.normal(0,.20))*N; cv2.circle(drops,(int(N/2+math.cos(a)*d),int(N/2+math.sin(a)*d)),int(rng.integers(1,9) if rng.random()<.9 else rng.integers(10,22)),float(rng.uniform(.3,.9)),-1,cv2.LINE_AA)
drops=cv2.GaussianBlur(drops,(0,0),1.6)
C_=dict(momia=('#b08d58','#3c2410','#7a2a1c'),galvano=('#6d747c','#16191e','#2f7fae'),farol=('#3d625f','#0c1f22','#b9833c'),vesperia=('#4a1a26','#16060b','#c39a4c'),umbra=('#3a2f52','#0e0918','#b9b2cc'),lobo=('#7c7a72','#1c1e22','#8d2424'))
for n,(a,b,e) in C_.items():
    base,dark,em=[np.array(hx(q)) for q in (a,b,e)]; t=np.clip(.5+big*1.2+med*.5,0,1)[...,None]; c=base*(.55+.55*t); c=c*(1+.18*fine[...,None]); k=(M*(1-.62*wear))[...,None]; c=c*(1-k)+em*k; sm=np.clip(sstep(.08,.45,st)*.72+.35*r1+.35*r2,0,.9)[...,None]; c=c*(1-sm)+dark*sm; dd=(drops*.65)[...,None]; c=c*(1-dd)+dark*.7*dd; v=np.hypot(x/N-.5,y/N-.5); c=c*(1-.35*sstep(.30,.70,v))[...,None]
    cv2.imwrite(OUT+f'lona_{n}.webp',(np.clip(c,0,1)[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
h=.0*M+.5*med*.25+np.sin(x*1.55)*np.sin(y*1.55)*.05+.25*big+.10*fine-.10*r1-.10*r2+.05*M
gx=cv2.Sobel(h.astype(np.float32),-1,1,0,ksize=3); gy=cv2.Sobel(h.astype(np.float32),-1,0,1,ksize=3); n_=np.dstack([-gx*1.1,gy*1.1,np.ones_like(gx)]); n_/=np.linalg.norm(n_,axis=2,keepdims=True); cv2.imwrite(OUT+'lona_n.webp',((n_[...,::-1]*.5+.5)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
# --- atlas de efectos 1024: 4x4 celdas (blanco sobre negro)
A_=1024; c4=256; at=np.zeros((A_,A_),np.float32); yy,xx=np.mgrid[0:c4,0:c4]; X=(xx+.5)/c4*2-1; Y=(yy+.5)/c4*2-1; R=np.hypot(X,Y); T=np.arctan2(Y,X)
def put(i,im): at[(i//4)*c4:(i//4+1)*c4,(i%4)*c4:(i%4+1)*c4]=np.clip(im,0,1)
put(0,np.exp(-(R/.30)**2)*.8+np.exp(-(R/.10)**2))                                     # 0 brillo suave
rr=np.interp(T,np.linspace(-np.pi,np.pi,97),np.r_[(q:=rng.random(96)**2.2),q[0]]); put(1,np.clip(np.exp(-(R/(.18+.62*rr))**1.6)*1.3-.08,0,1)*(R<.98))   # 1 estallido
put(2,np.exp(-((R-.74)/.05)**2)+.35*np.exp(-((R-.62)/.14)**2)*(R<.74))                 # 2 onda
sm=(fbm(np.stack([X.ravel()*2.2,Y.ravel()*2.2,np.zeros(c4*c4)],1),1.,5,.6,4).reshape(c4,c4)*1.1+.55)*np.clip(1-R**1.6,0,1); put(3,sm)   # 3 humo
sm=(fbm(np.stack([X.ravel()*2.2+7,Y.ravel()*2.2,np.zeros(c4*c4)],1),1.,5,.6,8).reshape(c4,c4)*1.2+.5)*np.clip(1-R**1.6,0,1); put(4,sm)
put(5,np.exp(-(Y/.10)**2)*np.exp(-(np.abs(X)/.62)**4))                                  # 5 chispa alargada
put(6,sstep(.92,.75,np.hypot(X,Y*1.0))*(.35+.65*sstep(.9,.2,np.hypot(X+.25,Y+.3))))      # 6 gota
def poly(fn): su=cr.ImageSurface(cr.FORMAT_ARGB32,c4*2,c4*2); c=cr.Context(su); c.scale(c4,c4); c.translate(1,1); c.set_source_rgba(1,1,1,1); fn(c); return cv2.resize(np.frombuffer(su.get_data(),np.uint8).reshape(c4*2,c4*2,4)[...,3],(c4,c4),interpolation=cv2.INTER_AREA)/255.
def bat(up):
    def f(c):
        s=1 if up else -.55; c.move_to(0,-.12)
        for m in(1,-1):
            c.move_to(0,-.10); c.curve_to(m*.2,-.18-.30*s,m*.5,-.10-.62*s,m*.94,.05-.46*s); c.curve_to(m*.80,.10-.25*s,m*.72,.12-.12*s,m*.66,.26-.10*s); c.curve_to(m*.52,.08,m*.42,.10,m*.34,.30); c.curve_to(m*.24,.14,m*.12,.16,0,.36); c.close_path(); c.fill()
        c.arc(0,-.12,.10,0,6.29); c.fill(); 
        for m in(1,-1): c.move_to(m*.02,-.18); c.line_to(m*.09,-.32); c.line_to(m*.10,-.14); c.close_path(); c.fill()
    return f
put(7,poly(bat(1))); put(8,poly(bat(0)))
def scar(c): c.scale(.8,.8); c.save(); c.scale(.62,.9); c.arc(0,.1,.7,0,6.29); c.restore(); c.fill(); c.arc(0,-.62,.26,0,6.29); c.fill(); c.set_line_width(.08); [ (c.move_to(m*.3,y0),c.line_to(m*.75,y0-.18),c.line_to(m*.86,y0+.06),c.stroke()) for m in(1,-1) for y0 in(-.25,.12,.5)]
put(9,poly(scar))
def leaf(c): c.move_to(0,-.85); c.curve_to(.6,-.3,.5,.4,0,.85); c.curve_to(-.5,.4,-.6,-.3,0,-.85); c.fill()
put(10,poly(leaf)); put(11,poly(lambda c:(c.rectangle(-.55,-.75,1.1,1.5),c.fill())))      # 10 hoja/petalo 11 papel
cl=np.zeros((c4,c4)); 
for k in range(4): u=X*.92+Y*.0; w=.028+.0*k; cy=-.54+k*.36+.35*(X**2-.3); cl+=np.exp(-((Y-cy)/(.055*np.clip(1-np.abs(X)**2.4,0.01,1)))**2)*(np.abs(X)<.97)
put(12,cl)                                                                                # 12 garras
put(13,np.exp(-(Y/.34)**2)*np.clip(1-np.abs(X),0,1)**.7)                                   # 13 estela
put(14,np.clip(np.exp(-(X/.035)**2)*np.clip(1-np.abs(Y),0,1)+np.exp(-(Y/.035)**2)*np.clip(1-np.abs(X),0,1)+np.exp(-(R/.12)**2),0,1))  # 14 destello
put(15,sstep(.86,.70,R)*.25+np.exp(-((R-.78)/.06)**2)*.8+np.exp(-(np.hypot(X+.3,Y+.34)/.12)**2))   # 15 burbuja
cv2.imwrite(OUT+'fx.webp',(at*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
print('ok')
