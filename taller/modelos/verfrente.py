import numpy as np,cv2,sys
from leemon import lee
from bake import Part
from rutas import ASSETS as A, SALIDA
def vista(n,partes,x0,x1,y0,y1,S,lado=1,res=1024):
    """proyeccion frontal (lado=1) o de espalda (-1) con el color de las texturas"""
    h,P=lee(n); W,H=int((x1-x0)*S),int((y1-y0)*S); im=np.zeros((H,W,3),np.uint8); zb=np.full((H,W),-9.,np.float32)
    for k in partes:
        d=P[k]
        if d.get('tex') and 'UV' in d and d['mat'] not in('ojo','mechon'):
            p=Part(d['V'],d['N'],d['UV'],d['F']).texels(res); t=cv2.imread(A+d['tex']+'_c.webp'); t=cv2.resize(t,(res,res)); c=t.reshape(-1,3)[p.idx]; X=p.P; N=p.Nh
        else:
            X=d['V'][d['F']].mean(1); X=np.concatenate([X]+[d['V'][d['F'][:,q]] for q in range(3)]); c=np.tile(np.array([[90,220,255]],np.uint8),(len(X),1)) if d['mat'] in('ojo','brillo') else (np.concatenate([d['COL'][d['F'][:,0]][:,2::-1]]*4) if 'COL' in d else np.full((len(X),3),200,np.uint8))
        u=((X[:,0]*lado-x0)*S).astype(int); v=((y1-X[:,1])*S).astype(int); z=X[:,2]*lado; ok=(u>=0)&(u<W)&(v>=0)&(v<H); u,v,z,c=u[ok],v[ok],z[ok],c[ok]; o=np.argsort(z); u,v,z,c=u[o],v[o],z[o],c[o]
        m=z>=zb[v,u]; im[v[m],u[m]]=c[m]; np.maximum.at(zb,(v,u),z)
    im=cv2.dilate(im,np.ones((2,2),np.uint8)) if S>900 else im
    return im
def rejilla(im,x0,y1,S,paso):
    im=cv2.convertScaleAbs(im,alpha=1.5,beta=25); H,W=im.shape[:2]; k=int(np.ceil(x0/paso)); 
    while k*paso<x0+W/S: x=int((k*paso-x0)*S); cv2.line(im,(x,0),(x,H),(80,255,80) if k else (80,80,255),1); cv2.putText(im,f'{k*paso:.2f}',(x+2,12),0,.36,(255,255,255),1,cv2.LINE_AA); k+=1
    k=int(np.ceil((y1-H/S)/paso))
    while k*paso<y1: y=int((y1-k*paso)*S); cv2.line(im,(0,y),(W,y),(80,255,80),1); cv2.putText(im,f'{k*paso:.2f}',(2,y-2),0,.36,(255,255,255),1,cv2.LINE_AA); k+=1
    return im
CAB={'lobo':(['cabeza','mandibula','ojoL','ojoR','dientesS','dientesI'],1.74,2.08),'momia':(['cabeza','mascara','ojoL','ojoR'],1.82,2.12),'galvano':(['cabeza','ojoL','ojoR','monoculo','corona','grapas'],1.88,2.19),'farol':(['cabeza','mandibula','ojoL','ojoR','dientesS','dientesI'],1.79,2.09),'vesperia':(['cabeza','ojoL','ojoR'],1.86,2.15),'umbra':(['mascara_risa','ojoL','ojoR'],2.18,2.45)}
if __name__=='__main__':
    F=[]
    for n,(p,a,b) in CAB.items(): S=620/(b-a); im=rejilla(vista(n,p,-.16,.16,a,b,S),-.16,b,S,.02); im=cv2.resize(im,(620,620)); cv2.putText(im,n,(250,610),0,.7,(255,255,255),2); F.append(im)
    cv2.imwrite(SALIDA+'frente.png',np.vstack([np.hstack(F[:3]),np.hstack(F[3:])]))
