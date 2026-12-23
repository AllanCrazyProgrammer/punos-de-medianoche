"""Guantes y calzoncillos de boxeo (geometria propia)."""
import numpy as np
from sc import *
from bake import Part
import functools
def glove_sdf(m=1):
    """guante izquierdo m=1. Eje Y hacia los nudillos, Z = dorso, pulgar hacia +X*m. Unidades dm. Origen: muñeca"""
    s=S()
    s.ell((0,1.22,.13),(.80,.98,.62),0)
    s.ell((0,1.62,-.06),(.76,.62,.62),.26)
    s.ell((0,1.02,-.30),(.60,.70,.40),.22)
    s.cone((-.62,1.30,-.80),(.62,1.30,-.80),.10,.10,.16,'s')
    s.cone((0,-1.02,0),(0,.60,.03),.60,.57,.16)
    s.push(); s.tube([(m*.46,.42,-.18),(m*.80,.92,-.36),(m*.70,1.50,-.56)],[.27,.275,.235],.05,k0=0); s.pop('u',.055)
    s.cone((0,-1.4,0),(0,-.62,0),.50,.49,.03,'s')
    s.tor((0,-1.0,0),.565,.06,.03)
    s.cyl((0,-.32,.005),.635,.235,.05,.02)                      # correa
    s.box((0,-.32,-.62),(.17,.15,.05),.03,.02)                  # hebilla
    return s
def finish(sd,V,F,target,res,pad=4,**k):
    N=sd.grad(V,.008); V2,F2=decimate(V,F,target); 
    for _ in range(3): V2=V2-(sd.grad(V2,.008)*np.clip(sd.ev(V2),-.05,.05)[:,None])
    F2=orient(V2,F2); vm,idx,uv=unwrap(V2,F2,res,pad,**k); V3=V2[vm]; N3=sd.grad(V3,.012); return V3,N3,uv,idx
@functools.lru_cache(None)
def glove_part(target=3600,res=1024):
    sd=glove_sdf(1); V,F=sd.mesh((-1.15,-1.2,-1.1),(1.25,2.45,1.0),.028); V,F=keep_largest(V,F); F=orient(V,F)
    V3,N3,uv,idx=finish(sd,V,F,target,res); return Part(V3,N3,uv,idx,sd,e=.012,projd=.12)
def glove_height(P,N,seed=3,crease=1.):
    """relieve de cuero: poros, arrugas y costuras"""
    h=.0035*fbm(P,9,3,.5,seed)+.0016*fbm(P,34,2,.5,seed+1)
    r=ridged(P,(2.2,2.8,2.2),4,.55,seed+2); h-=.012*crease*sstep(.62,.95,r)
    c1,c2,_=worley(P,16,seed+3); h-=.0016*sstep(.16,.0,c2-c1)
    # costura lateral y del puño
    seam=np.minimum(np.abs(P[:,2]-.10+.05*np.sin(P[:,1]*2)),9); on=(P[:,1]>-.02); d=np.where(on&(np.abs(P[:,0])>.3),seam,9.); h-=.022*np.exp(-(d/.022)**2)
    st=np.exp(-((d-.055)/.014)**2)*(np.sin(P[:,1]*52)>-.2); h+=.010*st
    d2=np.abs(P[:,1]+.62); h-=.012*np.exp(-(d2/.018)**2); h+=.008*np.exp(-((np.abs(P[:,1]+.32)-.17)/.013)**2)*(np.sin(np.arctan2(P[:,2],P[:,0])*46)>-.2)
    return h
def place_glove(V,m,scale,J_hand,dirv,zv):
    """de espacio guante a cuerpo: Y->dirv, Z->zv (dorso)"""
    y=np.array(dirv,float); y/=np.linalg.norm(y); z=np.array(zv,float); z-=y*(z@y); z/=np.linalg.norm(z); x=np.cross(y,z); M=np.stack([x,y,z],1)
    return M,V@M.T*scale+J_hand
