"""niebla por profundidad, calidez y recorte final de las arenas"""
import cv2,numpy as np,sys
from rutas import ARENAS, SALIDA
FOG=dict(tizon=('#3a625f',.024,8,.56),momia=('#6a4826',.030,9,.55),galvano=('#33465f',.028,9,.55),farol=('#0c4c5c',.046,5,.66),vesperia=('#4a1c2e',.024,9,.50),umbra=('#3a2a5e',.024,9,.50),lobo=('#48607c',.030,9,.62))
def hx(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (4,2,0)])
def comp(n,suf=''):
    a=cv2.imread(f'{ARENAS}{n}_plate{suf}.png').astype(np.float32)/255; z=cv2.imread(f'{ARENAS}{n}_plate{suf}_z.png',cv2.IMREAD_UNCHANGED); z=z[...,0] if z.ndim==3 else z; mx=65535. if z.dtype==np.uint16 else 255.; d=(z.astype(np.float32)/mx)**2*80; d=np.where(z==0,80,d).astype(np.float32); d=cv2.medianBlur(d,5); c,k,s,mxf=FOG[n]; H,W=d.shape; lat=np.linspace(42,-30,H)[:,None]; low=np.exp(-((lat+8)/16)**2); f=np.clip(1-np.exp(-k*np.maximum(d-s,0)),0,mxf)*(.55+.45*low); f=cv2.GaussianBlur(f.astype(np.float32),(0,0),W/900)[...,None]
    lin=a**2.2; fc=hx(c)**2.2*1.5; o=lin*(1-f)+fc*f; g=cv2.GaussianBlur(np.maximum(lin-.45,0),(0,0),W/110); g2=cv2.GaussianBlur(np.maximum(lin-.45,0),(0,0),W/36); o=o+g*.55+g2*.35; return np.clip(o,0,1)**(1/2.2)
if __name__=='__main__':
    L=[comp(n,sys.argv[1]) for n in sys.argv[2].split(',')]
    if len(L)%2: L.append(np.zeros_like(L[0]))
    cv2.imwrite(SALIDA+'arenas.png',(np.vstack([np.hstack(L[i:i+2]) for i in range(0,len(L),2)])*255).astype(np.uint8))
