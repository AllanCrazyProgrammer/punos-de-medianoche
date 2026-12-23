"""Cuerpo base -> malla en metros (y arriba, z al frente), huesos reducidos y pesos."""
import numpy as np, mh
BONES=['pelvis','spine1','spine2','spine3','neck','head','jaw','clavL','uarmL','farmL','handL','clavR','uarmR','farmR','handR','thighL','calfL','footL','toeL','thighR','calfR','footR','toeR']
PAR={'pelvis':None,'spine1':'pelvis','spine2':'spine1','spine3':'spine2','neck':'spine3','head':'neck','jaw':'head'}
for s in 'LR': PAR.update({'clav'+s:'spine3','uarm'+s:'clav'+s,'farm'+s:'uarm'+s,'hand'+s:'farm'+s,'thigh'+s:'pelvis','calf'+s:'thigh'+s,'foot'+s:'calf'+s,'toe'+s:'foot'+s})
SRC={'pelvis':'pelvis','spine1':'spine_01','spine2':'spine_02','spine3':'spine_03','neck':'neck_01','head':'head'}
for s,q in (('L','l'),('R','r')): SRC.update({'clav'+s:'clavicle_'+q,'uarm'+s:'upperarm_'+q,'farm'+s:'lowerarm_'+q,'hand'+s:'hand_'+q,'thigh'+s:'thigh_'+q,'calf'+s:'calf_'+q,'foot'+s:'foot_'+q,'toe'+s:'ball_'+q})
BI={b:i for i,b in enumerate(BONES)}
def macro(sex='male',age='young',mus='maxmuscle',wt='averageweight',h=0,ideal=0,race=(.34,.33,.33)):
    t={f'macrodetails/caucasian-{sex}-{age}':race[0],f'macrodetails/asian-{sex}-{age}':race[1],f'macrodetails/african-{sex}-{age}':race[2],f'macrodetails/universal-{sex}-{age}-{mus}-{wt}':1.}
    if h: t[f'macrodetails/height/{sex}-{age}-{mus}-{wt}-'+('max' if h>0 else 'min')+'height']=abs(h)
    if ideal: t[f'macrodetails/proportions/{sex}-{age}-{mus}-{wt}-'+('ideal' if ideal>0 else 'uncommon')+'proportions']=abs(ideal)
    return t
def joints(V):
    R=mh.rig(); J={};T={}
    for b,s in SRC.items(): J[b]=mh.joint(V,R[s]['head']); T[b]=mh.joint(V,R[s]['tail'])
    D=mh.rig('default'); J['jaw']=mh.joint(V,D['jaw']['head']); T['jaw']=mh.joint(V,D['jaw']['tail'])
    return J,T
def weights(n):
    W=np.zeros((n,len(BONES)))
    inv={v:k for k,v in SRC.items()}
    for b,l in mh.weights().items():
        if b=='Root': continue
        if b in inv: k=inv[b]
        else: k='hand'+('L' if b.endswith('_l') else 'R')
        a=np.array(l); W[a[:,0].astype(int),BI[k]]+=a[:,1]
    # mandibula desde el rig completo
    d=mh.weights('default'); a=np.array(d['jaw']); idx=a[:,0].astype(int); w=np.zeros(n); w[idx]=a[:,1]
    for extra in ('tongue00','tongue01','tongue02','tongue03','tongue04','special04','oris04.L','oris04.R','oris06','oris06.L','oris06.R','oris07','oris07.L','oris07.R'):
        for k in d:
            if k==extra: 
                q=np.array(d[k])
                if len(q): w[q[:,0].astype(int)]+=q[:,1]
    w=np.clip(w,0,1); W[:,BI['jaw']]=w*W[:,BI['head']]; W[:,BI['head']]*=(1-w)
    s=W.sum(1,keepdims=True); s[s==0]=1; return W/s
def smooth_weights(W,F,n,it=2,lam=.5,mask=None):
    from scipy.sparse import coo_matrix
    e=[]
    for f in F:
        for a,b in zip(f,f[1:]+f[:1]): e.append((a,b)); e.append((b,a))
    e=np.array(e); M=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr(); M.data[:]=1; d=np.asarray(M.sum(1)).ravel(); d[d==0]=1
    for _ in range(it):
        Q=(M@W)/d[:,None]; m=np.ones(n) if mask is None else mask; W=W*(1-lam*m[:,None])+Q*lam*m[:,None]
    return W/np.maximum(W.sum(1,keepdims=True),1e-9)
def subdivide_none(): pass
def submesh(V,faces,faceuv,T,W=None,extra=None):
    """caras quad -> triangulos con vertices duplicados por UV. devuelve dict"""
    key={};vi=[];ti=[];tri=[]
    for f,t in zip(faces,faceuv):
        q=[]
        for a,b in zip(f,t):
            k=(a,b)
            if k not in key: key[k]=len(vi); vi.append(a); ti.append(b)
            q.append(key[k])
        # diagonal mas corta
        A,B,C_,D_=[V[f[i]] for i in range(4)]
        if len(set(f))<4: 
            continue
        if np.linalg.norm(A-C_)<=np.linalg.norm(B-D_): tri+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
        else: tri+=[[q[0],q[1],q[3]],[q[1],q[2],q[3]]]
    return np.array(vi),np.array(ti),np.array(tri,np.int32)
def smooth_normals(V,faces):
    N=np.zeros_like(V)
    F=np.array(faces); a,b,c,d=[V[F[:,i]] for i in range(4)]; fn=np.cross(c-a,d-b)
    for k in range(4): np.add.at(N,F[:,k],fn)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-20)
