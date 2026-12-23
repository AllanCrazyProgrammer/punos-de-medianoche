"""Piso de la arena de Tizon: tablones viejos de puente con el emblema quemado. Reusa el emblema de ringtex.py"""
import numpy as np, cv2, math, re
from sc import *
from rutas import MODELOS
src=open(MODELOS+'ringtex.py').read(); exec(src[:src.index('M=mask()')]); M=mask()
from rutas import ASSETS as OUT, MODELOS
N=1024; y,x=np.mgrid[0:N,0:N].astype(np.float32); X=x/N*6.3; Y=y/N*6.3
NT=19; r=np.random.default_rng(12); an=r.uniform(.82,1.18,NT); b=np.r_[0,np.cumsum(an)]; b=b/b[-1]*6.3; j=np.clip(np.searchsorted(b,Y[:,0],side='right')-1,0,NT-1); J=np.tile(j[:,None],(1,N)); w0=b[J]; w1=b[J+1]; v=(Y-w0)/(w1-w0)
rj=r.random((NT,6)).astype(np.float32); al=rj[:,0][J]; corte=np.where(rj[:,1]<.75,1.0+4.3*rj[:,2],-9.)[J]; lado=(X>corte).astype(np.float32); sem=al*37+lado*11
P=np.stack([(X*.55+sem*3).ravel(),(Y*4.2+.10*np.sin(X*1.3+sem)).ravel(),(sem*5).ravel()],1).astype(np.float32); g=lambda f,o,s: fbm(P,f,o,.55,s).reshape(N,N)
veta=g(1.0,5,1); fina=fbm(np.stack([(X*2.2+sem*3).ravel(),(Y*30+1.2*veta*3).ravel(),sem.ravel()],1).astype(np.float32),1.,3,.6,2).reshape(N,N); med=fbm(np.stack([X.ravel(),Y.ravel(),np.zeros(N*N)],1).astype(np.float32),1.3,5,.58,3).reshape(N,N); gr=fbm(np.stack([X.ravel(),Y.ravel(),np.zeros(N*N)],1).astype(np.float32),.45,4,.55,4).reshape(N,N)
nudo=np.zeros((N,N),np.float32); 
for _ in range(26): cx,cy=r.random(2)*6.3; k=r.uniform(.05,.10); nudo=np.maximum(nudo,np.exp(-(((X-cx)/(k*1.7))**2+((Y-cy)/k)**2)))
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]); t=np.clip(.5+.9*veta+.35*(al-.5),0,1)[...,None]; c=hx('#5b4430')*(1-t)+hx('#97775a')*t; gris=np.clip(.30+.9*med,0,.75)[...,None]; c=c*(1-gris)+hx('#847c70')*gris*(.72+.5*t); c=c*(1+.30*fina[...,None])*(.80+.40*al[...,None]); c=c*(1-.55*nudo[...,None])
des=np.clip(np.abs(v-.5)*2,0,1); hueco=sstep(.955,.995,des); bis=sstep(.86,.97,des); ju=np.exp(-((X-corte)/.012)**2); sombra=np.clip(.55*bis+.95*hueco+.9*ju,0,1)[...,None]; c=c*(1-sombra)+hx('#0c0806')*sombra
clav=np.zeros((N,N),np.float32); hal=np.zeros((N,N),np.float32)
for q in range(NT):
    for xc in [.28,6.02]+([1.0+4.3*rj[q,2]-.10,1.0+4.3*rj[q,2]+.10] if rj[q,1]<.75 else [3.1]):
        for f in(.24,.76): cy=b[q]+(b[q+1]-b[q])*f; d=np.hypot(X-xc-.01*math.sin(q),Y-cy); clav=np.maximum(clav,sstep(.030,.020,d)); hal=np.maximum(hal,np.exp(-(d/.055)**2)*.6)
c=c*(1-hal[...,None])+hx('#2a1710')*hal[...,None]; c=c*(1-clav[...,None])+hx('#57504a')*clav[...,None]
# emblema quemado con hierro
wear=np.clip(sstep(-.10,.35,med+.4*fina),0,1); q=M*(1-.45*wear); hs=cv2.GaussianBlur(M,(0,0),7); c=c*(1-.55*np.clip(hs*1.2,0,1)[...,None])+hx('#1a0d07')*.55*np.clip(hs*1.2,0,1)[...,None]; c=c*(1-.88*q[...,None])+hx('#0f0705')*.88*q[...,None]; bo=np.clip(cv2.GaussianBlur(M,(0,0),2.2)-M*.9,0,1)*2.; c=c+np.array([.34,.10,.015])*(np.clip(bo,0,1)*(1-.7*wear))[...,None]*.55
sm=np.clip(sstep(.10,.50,gr)*.55,0,.8)[...,None]; c=c*(1-sm)+hx('#1d140e')*sm; vi=np.hypot(x/N-.5,y/N-.5); c=c*(1-.38*sstep(.30,.72,vi))[...,None]
cv2.imwrite(OUT+'lona_tizon.webp',(np.clip(c,0,1)[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
h=.42*(1-sstep(.80,1.,des)**2)+.16*veta+.085*fina+.10*(al-.5)-.30*ju-.10*nudo+.10*clav-.16*M*(1-.4*wear); gx=cv2.Sobel(h.astype(np.float32),-1,1,0,ksize=3); gy=cv2.Sobel(h.astype(np.float32),-1,0,1,ksize=3); n_=np.dstack([-gx*1.3,gy*1.3,np.ones_like(gx)]); n_/=np.linalg.norm(n_,axis=2,keepdims=True); cv2.imwrite(OUT+'lona_tizon_n.webp',((n_[...,::-1]*.5+.5)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86]); print('ok')
