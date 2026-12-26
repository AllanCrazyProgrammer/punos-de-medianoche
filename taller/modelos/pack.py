"""Empaquetado binario compacto para el juego (.mon)"""
import numpy as np, json, struct
def qpos(P):
    lo,hi=P.min(0),P.max(0); s=np.maximum(hi-lo,1e-6); q=np.round((P-lo)/s*65535).astype(np.uint16); return q,lo.tolist(),(s/65535).tolist()
class Pack:
    def __init__(s): s.h={'parts':[],'bones':[]}; s.b=[]; s.o=0
    def add(s,arr):
        r=arr.tobytes(); p=(-len(r))%4; s.b.append(r+b'\0'*p); o=s.o; s.o+=len(r)+p; return o
    def bones(s,names,parents,pos,tails): s.h['bones']=[{'n':n,'p':parents[n],'h':[round(float(x),5) for x in pos[n]],'t':[round(float(x),5) for x in tails[n]]} for n in names]
    def part(s,name,P,N,UV,F,W=None,fur=None,col=None,mat=None,rigid=None,morphs=None,**meta):
        d={'name':name,'nv':len(P),'mat':mat or name,**meta}
        q,lo,sc=qpos(np.asarray(P,np.float64)); q=np.concatenate([q,np.zeros((len(q),1),np.uint16)],1); d['pos']=[s.add(q),lo,sc]
        n=np.zeros((len(P),4),np.int8); n[:,:3]=np.round(np.clip(N,-1,1)*127); d['nor']=s.add(n)
        if UV is not None:
            d['uv']=s.add(np.round(np.clip(UV,0,1)*65535).astype(np.uint16))
        if W is not None:
            # Empates en los pesos se resuelven en el orden de los huesos también en otras CPU.
            idx=np.argsort(-W,1,kind='stable')[:,:4]; w=np.take_along_axis(W,idx,1); w=w/np.maximum(w.sum(1,keepdims=True),1e-9); wi=np.floor(w*255+.5).astype(int); wi[:,0]+=255-wi.sum(1); idx[wi==0]=0
            d['si']=s.add(idx.astype(np.uint8)); d['sw']=s.add(np.clip(wi,0,255).astype(np.uint8))
        if rigid is not None: d['bone']=rigid
        if fur is not None: # xyz peinado [-1,1], w largo 0..1
            f=np.concatenate([np.clip(fur[:,:3],-1,1)*127,np.clip(fur[:,3:4],0,1)*127],1); d['fur']=s.add(np.round(f).astype(np.int8))
        if col is not None: d['col']=s.add(np.round(np.clip(col,0,1)*255).astype(np.uint8))
        if morphs:
            d['morphs']=[]
            for mn,dp in morphs.items():
                m=float(np.abs(dp).max()) or 1.; q=np.zeros((len(P),4),np.int8); 
                q16=np.zeros((len(P),4),np.int16); q16[:,:3]=np.round(dp/m*32767); d['morphs'].append({'n':mn,'o':s.add(q16),'s':m})
        F=np.asarray(F); big=len(P)>65535; d['idx']=[s.add(F.reshape(-1).astype(np.uint32 if big else np.uint16)),int(F.size),4 if big else 2]
        s.h['parts'].append(d); return d
    def binario(s):
        j=json.dumps(s.h,separators=(',',':')).encode(); j+=b' '*((-len(j))%4)
        return b'MON1'+struct.pack('<I',len(j))+j+b''.join(s.b)
    def save(s,path):
        with open(path,'wb') as f: return f.write(s.binario())
