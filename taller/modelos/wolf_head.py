"""Cabeza de hombre lobo (diseño propio) esculpida con SDF. Unidades dm, origen = centro del craneo."""
import numpy as np
from sc import *
from rutas import SALIDA
EYE=np.array([.375,.17,.80]); EYER=.165
def upper():
    s=S()
    s.ell((0,.22,-.18),(.84,.76,.96),0)
    s.ell((0,.16,.40),(.62,.50,.54),.30)
    s.cone((0,-.35,-.42),(0,-1.5,-.62),.78,1.02,.35)                    # cuello
    def side(m):
        s.cone((m*.13,.225,.955),(m*.40,.355,.875),.115,.120,.20)          # ceja en ceño
        s.cone((m*.40,.355,.86),(m*.70,.40,.46),.115,.09,.28)
        s.cone((m*.40,-.10,.84),(m*.74,-.02,.22),.17,.20,.32)           # pomulo
        s.ell((m*.56,-.36,.06),(.32,.50,.52),.35)                       # masetero
    s.sym(side)
    s.cone((0,.03,.74),(0,-.13,1.62),.37,.245,.24)                      # hocico
    s.box((0,-.17,1.12),(.31,.19,.56),.16,.14,R=rot(8,0,0))
    def side(m):
        s.ell((m*.175,-.27,1.50),(.215,.20,.30),.09)                    # almohadilla de bigotes
        s.cone((m*.255,-.35,1.42),(m*.52,-.27,.58),.115,.16,.12)        # belfo
        for q in (0,1,2):                                               # arrugas de gruñido
            s.cone((m*.07,.12-.035*q,1.02+.17*q),(m*(.27-.02*q),.005-.05*q,.99+.17*q),.036,.030,.055)
        s.cone((m*.30,.02,1.02),(m*.33,-.16,1.34),.045,.035,.08)
    s.sym(side)
    s.cone((0,.29,1.02),(0,.44,.86),.030,.022,.06,'s')                  # entrecejo
    s.ell((0,-.02,1.79),(.20,.145,.13),.05)                             # trufa
    def side(m):
        s.ell((m*.092,-.03,1.905),(.052,.048,.07),.03,'s',R=rot(0,m*25,0))
        s.cone((m*.13,-.045,1.88),(m*.205,-.005,1.76),.028,.012,.03,'s')
    s.sym(side)
    s.cone((0,-.09,1.93),(0,-.34,1.80),.014,.014,.03,'s')               # surco
    # boca: hueco del paladar y corte inferior
    s.ell((0,-.60,1.05),(.275,.215,.82),.05,'s')
    s.ell((0,-.62,.50),(.40,.17,.60),.08,'s')
    def side(m):                                                         # cuencas y parpados
        s.ell((m*.385,.140,1.02),(.185,.098,.20),.07,'s',R=rot(0,m*18,m*22))
        c=lambda *q:(m*q[0],q[1],q[2])
        s.tube([c(.215,.060,.985),c(.29,.198,1.00),c(.41,.255,.965),c(.555,.245,.83)],[.030,.048,.050,.040],.05)
        s.tube([c(.215,.060,.985),c(.31,.055,.985),c(.44,.095,.935),c(.555,.250,.83)],[.032,.040,.040,.032],.04)
        # oreja: cono hueco con punta
        b=np.array((m*.56,.60,-.22)); t=np.array((m*.86,1.52,-.46)); f_=np.array((m*.30,.10,.95)); f_=f_/np.linalg.norm(f_)
        mid=(b+t)/2+np.array((m*.09,.02,.04))
        s.push(); s.tube([b,mid,t],[.36,.225,.022],.05,k0=0); s.tube([b+f_*.27+[0,.10,0],mid+f_*.15,t+f_*.045],[.30,.175,.010],.05,'s'); s.pop('u',.14)
    s.sym(side)
    return s
def jaw():
    s=S()
    def side(m):
        s.cone((m*.50,-.46,.10),(m*.20,-.66,1.28),.20,.125,.10)
        s.cone((m*.215,-.555,1.33),(m*.41,-.47,.50),.055,.075,.06)
    s.sym(side)
    s.ell((0,-.715,1.34),(.20,.135,.185),.12)
    s.ell((0,-.76,.80),(.30,.11,.72),.12)
    s.cone((0,-.80,.70),(0,-.72,.0),.20,.34,.2)
    s.ell((0,-.545,.95),(.165,.10,.62),.05,'s')
    return s
def tooth(base,tip,r,bend=(0,0,0),n=5):
    base,tip,bend=map(np.array,(base,tip,bend)); t=np.linspace(0,1,n)[:,None]
    return base+(tip-base)*t+bend*(t*(1-t)*4), r*(1-t[:,0]**1.4*.93)
def teeth_u():
    s=S()
    def side(m):
        for b,t,r,k in [((.165,-.36,1.70),(.175,-.74,1.655),.066,(0,0,.05)),((.05,-.40,1.83),(.05,-.525,1.83),.036,(0,0,.01)),((.108,-.39,1.79),(.112,-.54,1.785),.040,(0,0,.01)),
                        ((.235,-.37,1.44),(.235,-.545,1.43),.052,(0,0,0)),((.275,-.37,1.27),(.275,-.57,1.255),.060,(0,0,0)),((.315,-.36,1.07),(.315,-.58,1.055),.070,(0,0,0)),((.355,-.35,.86),(.352,-.53,.85),.068,(0,0,0))]:
            p,q=tooth(np.array(b)*[m*1.06,1,1]-[0,0,.10],np.array(t)*[m*1.06,1,1]-[0,0,.10],r,k); s.tube(p,q,0)
    s.sym(side); return s
def teeth_l():
    s=S()
    def side(m):
        for b,t,r,k in [((.150,-.60,1.525),(.185,-.285,1.60),.058,(0,0,.03)),((.045,-.60,1.60),(.045,-.49,1.63),.030,(0,0,0)),((.095,-.60,1.575),(.10,-.48,1.61),.033,(0,0,0)),
                        ((.215,-.57,1.33),(.22,-.435,1.33),.046,(0,0,0)),((.265,-.55,1.16),(.268,-.40,1.155),.054,(0,0,0)),((.315,-.53,.96),(.317,-.375,.95),.062,(0,0,0)),((.35,-.50,.76),(.35,-.37,.755),.060,(0,0,0))]:
            p,q=tooth(np.array(b)*[m*1.06,1,1]-[0,0,.10],np.array(t)*[m*1.06,1,1]-[0,0,.10],r,k); s.tube(p,q,0)
    s.sym(side); return s
def tongue():
    s=S()
    for z,y,w,h in [(.45,-.60,.17,.08),(.70,-.555,.175,.075),(.95,-.53,.17,.065),(1.18,-.53,.155,.055),(1.38,-.56,.125,.045)]: s.ell((0,y,z),(w,h,.20),.09)
    s.cone((0,-.47,.5),(0,-.505,1.4),.012,.012,.05,'s'); return s
if __name__=='__main__':
    import pack,sys
    h=float(sys.argv[1]) if len(sys.argv)>1 else .022
    p=pack.Pack(); I=np.eye(3)
    for n,sd,lo,hi,hh in [('head',upper(),(-1.3,-1.4,-1.5),(1.3,1.9,2.2),h),('jaw',jaw(),(-.8,-1.2,-.5),(.8,-.2,1.7),h),('tu',teeth_u(),(-.5,-.9,.7),(.5,-.2,1.95),.012),('tl',teeth_l(),(-.5,-.75,.6),(.5,-.2,1.75),.012),('tongue',tongue(),(-.3,-.8,.2),(.3,-.35,1.7),.02)]:
        V,F=sd.mesh(lo,hi,hh); V,F=(V,F) if n[0]=='t' and n!='tongue' else keep_largest(V,F); F=orient(V,F); N=sd.grad(V,.006); 
        if len(F)>250000: V,F=decimate(V,F,250000); N=sd.grad(V,.006)
        p.part(n,V,N,None,F,color={'head':'#8d8078','jaw':'#8d8078','tu':'#e8dcc0','tl':'#e8dcc0','tongue':'#a04848'}[n]); print(n,len(F))
    import trimesh
    for m in (1,-1):
        e=trimesh.creation.icosphere(3,EYER); p.part('eye%d'%m,np.array(e.vertices)+EYE*[m,1,1],e.vertices/EYER,None,np.array(e.faces),color='#ffb030',rough=.1)
    print(p.save(SALIDA+'t_wolf.mon'))
