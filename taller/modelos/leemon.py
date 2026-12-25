"""lee los personajes ya exportados (assets/X.json) para trabajar sobre la malla final"""
import json,base64,struct,numpy as np
from rutas import ASSETS as A_
def lee(n):
    return decodifica(base64.b64decode(json.load(open(A_+n+'.json'))['malla']))

def decodifica(b):
    hl=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+hl]); base=8+hl; P={}
    for p in h['parts']:
        nv=p['nv']; q=np.frombuffer(b,np.uint16,nv*4,base+p['pos'][0]).reshape(-1,4)[:,:3]; V=np.array(p['pos'][1])+q*np.array(p['pos'][2]); N=np.frombuffer(b,np.int8,nv*4,base+p['nor']).reshape(-1,4)[:,:3]/127.
        io,ic,ib=p['idx']; F=np.frombuffer(b,np.uint32 if ib==4 else np.uint16,ic,base+io).reshape(-1,3).astype(np.int32)
        d=dict(p); d.update(V=V.astype(np.float32),N=N.astype(np.float32),F=F); 
        if 'uv' in p and p['uv'] is not None: d['UV']=np.frombuffer(b,np.uint16,nv*2,base+p['uv']).reshape(-1,2)/65535.
        if 'si' in p: d['SI']=np.frombuffer(b,np.uint8,nv*4,base+p['si']).reshape(-1,4); d['SW']=np.frombuffer(b,np.uint8,nv*4,base+p['sw']).reshape(-1,4)/255.
        if 'col' in p and p['col'] is not None: d['COL']=np.frombuffer(b,np.uint8,nv*4,base+p['col']).reshape(-1,4)
        if p.get('fur') is not None: d['FUR']=np.frombuffer(b,np.int8,nv*4,base+p['fur']).reshape(-1,4)/127.
        P[p['name']]=d
    return h,P
if __name__=='__main__':
    for n in ('lobo','momia','galvano','farol','vesperia','umbra'):
        h,P=lee(n); B={b['n']:b['h'] for b in h['bones']}; print('==',n,'cabeza',np.round(B['head'],3),'cuello',np.round(B['neck'],3),'hombro',np.round(B['uarmL'],3),'huesos',len(B),'meta',{k:(v if len(str(v))<160 else str(v)[:160]) for k,v in h.get('meta',{}).items()})
        for k,d in P.items(): print('   %-16s mat %-8s tex %-18s tri %6d  y %.2f..%.2f  z %.2f..%.2f %s%s'%(k,d.get('mat'),d.get('tex'),len(d['F']),d['V'][:,1].min(),d['V'][:,1].max(),d['V'][:,2].min(),d['V'][:,2].max(),'pelo ' if 'fur' in d and d['fur'] is not None else '','doble' if d.get('doble') else ''))
