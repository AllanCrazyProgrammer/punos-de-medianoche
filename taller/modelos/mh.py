"""Base humana CC0 (MakeHuman hm08): carga, morphs, esqueleto y pesos."""
import numpy as np, gzip, json, os, functools
from rutas import MPFB as D
@functools.lru_cache(None)
def base():
    V=[];T=[];F=[];FT=[];G=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': T.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f':
            a=[x.split('/') for x in p[1:]]
            F.append([int(x[0])-1 for x in a]); FT.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in a]); G.append(g)
    return np.array(V,np.float64),np.array(T,np.float64),F,FT,G
@functools.lru_cache(None)
def target(name):
    p=D+'targets/'+name+'.target.gz'
    idx=[];d=[]
    for l in gzip.open(p,'rt'):
        q=l.split()
        if len(q)<4 or q[0].startswith('#'): continue
        idx.append(int(q[0])); d.append([float(q[1]),float(q[2]),float(q[3])])
    return np.array(idx,int),np.array(d,float).reshape(-1,3)
def morph(targets):
    V=base()[0].copy()
    for n,w in targets.items():
        if abs(w)<1e-6: continue
        i,d=target(n); V[i]+=d*w
    return V
def both(name,w):   # l-/r- simetrico
    d,f=name.split('/')
    return {f'{d}/l-{f}':w,f'{d}/r-{f}':w}
@functools.lru_cache(None)
def groups(): 
    g=json.load(open(D+'mesh_metadata/basemesh_vertex_groups.json')); o={}
    for k,r in g.items():
        a=[]
        for s,e in r: a+=range(s,e+1)
        o[k]=np.array(a)
    return o
@functools.lru_cache(None)
def rig(name='game_engine'):
    r=json.load(open(D+f'rigs/standard/rig.{name}.json')); return r.get('bones',r)
@functools.lru_cache(None)
def weights(name='game_engine'):
    return json.load(open(D+f'rigs/standard/weights.{name}.json'))['weights']
def joint(V,spec):
    g=groups()
    if spec['strategy']=='CUBE': return V[g[spec['cube_name']]].mean(0)
    if spec['strategy']=='MEAN': return V[spec['vertex_indices']].mean(0)
    if spec['strategy']=='VERTEX': return V[spec['vertex_index']]
    raise Exception(spec)
