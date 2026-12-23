"""Cabeza de pez abisal (diseño propio). Unidades dm, origen centro del craneo, +z frente"""
import numpy as np
from sc import *
from rutas import SALIDA
EYE=np.array([.66,.42,.52]); EYER=.165
def upper():
    s=S()
    s.ell((0,.22,-.22),(1.02,.84,1.05),0)
    s.ell((0,.30,.42),(.86,.56,.62),.30)
    s.cone((0,-.45,-.45),(0,-1.55,-.65),.86,1.08,.40)
    def side(m):
        s.cone((m*.24,.50,.88),(m*.78,.76,.42),.11,.13,.20); s.cone((m*.78,.76,.42),(m*1.02,.74,-.15),.12,.07,.16)   # arco oseo en ceño
        s.cone((m*.62,-.02,.72),(m*1.00,-.16,-.18),.22,.26,.26)           # pomulo
        s.ell((m*.80,-.50,-.18),(.34,.50,.52),.25)                        # articulacion mandibula
        s.ell((m*.17,.20,.95),(.20,.13,.16),.22); s.cone((m*.10,.25,1.12),(m*.17,.31,1.04),.030,.022,.03,'s')   # orificios
        for q in range(4): s.cone((m*.98,-.35-.10*q,-.62-.13*q),(m*.90,-1.05-.05*q,-.42-.15*q),.035,.03,.07,'s')  # branquias
    s.sym(side)
    s.cone((0,.98,.35),(0,1.12,-.55),.09,.11,.22)                          # cresta
    # labio superior en arco
    pts=[(np.sin(a)*.86,-.10-.16*np.cos(a)*.0+.10*np.cos(a*1.0)-.12,.36+np.cos(a)*.80) for a in np.linspace(-1.45,1.45,13)]
    s.tube(pts,.080,.10,k0=.16)
    # hueco de la boca
    s.ell((0,-.62,.60),(.72,.48,.72),.08,'s')
    def side(m):
        s.ell((m*.66,.42,.60),(.21,.19,.22),.06,'s'); 
        c=[(m*(.66+.215*np.cos(a)),.42+.20*np.sin(a),.62-.06*abs(np.cos(a))-.10*np.cos(a)) for a in np.linspace(0,6.2832,17)]; s.tube(c,.045,.03)
    s.sym(side); return s
def jaw():
    s=S(); pts=[(np.sin(a)*.92,-.86+.26*abs(np.sin(a))**2,.30+np.cos(a)*1.04) for a in np.linspace(-1.55,1.55,15)]
    s.tube(pts,.105,.08,k0=0)
    s.ell((0,-1.04,.60),(.78,.24,.78),.26); s.ell((0,-1.03,1.16),(.36,.17,.24),.20)
    for m in(1,-1): s.cone((m*.88,-.62,.20),(m*.90,-.40,-.15),.16,.20,.15)
    s.ell((0,-.80,.55),(.60,.17,.58),.06,'s')
    for x in(-.26,0,.26): s.cone((x,-1.24,.95),(x*1.1,-1.42,1.12),.05,.012,.08)   # barbas
    return s
def teeth():
    r=np.random.default_rng(8); U=S();L_=S()
    for i,a in enumerate(np.linspace(-1.30,1.30,17)):
        h=(.16+.44*r.random()**1.6)*(1-.18*abs(a)); x,z=np.sin(a)*.80,.40+np.cos(a)*.78; y=-.16; b=np.array([x*.04,0,-.05]); t=np.linspace(0,1,5)[:,None]; p=np.array([x,y,z])+np.array([-x*.10,-h,-.02])*t+b*(t*(1-t)*4); U.tube(p,.046*(1-t[:,0]*.92)*(1+.3*(h>.42)),0)
    for i,a in enumerate(np.linspace(-1.34,1.34,18)):
        h=(.20+.62*r.random()**1.5)*(1-.15*abs(a)); x,z=np.sin(a)*.87,.32+np.cos(a)*.99; y=-.80+.26*np.sin(a)**2; b=np.array([x*.10,0,.10]); t=np.linspace(0,1,5)[:,None]; p=np.array([x,y,z])+np.array([-x*.04,h,-.03])*t+b*(t*(1-t)*4)*.6; L_.tube(p,.050*(1-t[:,0]*.92)*(1+.35*(h>.52)),0)
    return U,L_
if __name__=='__main__':
    import pack,trimesh; p=pack.Pack(); U,L_=teeth()
    for n,sd,lo,hi,hh in [('head',upper(),(-1.5,-1.4,-1.7),(1.5,1.6,1.7),.022),('jaw',jaw(),(-1.3,-1.6,-.6),(1.3,.1,1.6),.022),('tu',U,(-1.1,-.9,.1),(1.1,.1,1.6),.012),('tl',L_,(-1.2,-1.1,.0),(1.2,.3,1.6),.012)]:
        V,F=sd.mesh(lo,hi,hh); V,F=(V,F) if n[0]=='t' else keep_largest(V,F); F=orient(V,F); N=sd.grad(V,.006); p.part(n,V,N,None,F,color={'head':'#56707a','jaw':'#56707a','tu':'#dfe4d0','tl':'#dfe4d0'}[n]); print(n,len(F))
    for m in (1,-1): e=trimesh.creation.icosphere(3,EYER); p.part('eye%d'%m,np.array(e.vertices)+EYE*[m,1,1],e.vertices/EYER,None,np.array(e.faces),color='#dff0e0',rough=.1)
    p.save(SALIDA+'t_farol.mon')
