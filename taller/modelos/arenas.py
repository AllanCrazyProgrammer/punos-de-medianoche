"""Seis arenas originales modeladas por codigo y renderizadas con Cycles como panorama parcial + entorno."""
import bpy, math, random, sys, os
from rutas import ARENAS
from mathutils import Vector, Matrix
R=random.Random(4); pi=math.pi
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=3; c.volume_bounces=0; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; return s
def hx(h): 
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1])
def mat(n,c1,c2=None,sc=3,ro=(.6,.9),me=0,bump=.3,det=8,bs=None,emi=None,es=0,brick=None,stretch=(1,1,1),spec=.5,alpha=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N.get('Principled BSDF') or next(x for x in N if x.type=='BSDF_PRINCIPLED'); 
    co=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; L.new(co.outputs['Position'],mp.inputs['Vector'])
    no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=sc; no.inputs['Detail'].default_value=det; no.inputs['Roughness'].default_value=.62; L.new(mp.outputs[0],no.inputs['Vector'])
    rp=N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.32; rp.color_ramp.elements[1].position=.70; rp.color_ramp.elements[0].color=hx(c1); rp.color_ramp.elements[1].color=hx(c2 or c1); L.new(no.outputs[0],rp.inputs[0]); col=rp.outputs[0]
    hgt=no.outputs[0]
    if brick:
        w,h,mo=brick; bt=N.new('ShaderNodeTexBrick'); bt.inputs['Scale'].default_value=1; bt.inputs['Brick Width'].default_value=w; bt.inputs['Row Height'].default_value=h; bt.inputs['Mortar Size'].default_value=mo; bt.inputs['Color1'].default_value=(1,1,1,1); bt.inputs['Color2'].default_value=(.55,.55,.55,1); bt.inputs['Mortar'].default_value=(.12,.12,.12,1); bt.inputs['Mortar Smooth'].default_value=.3
        # proyeccion por cara dominante
        sx=N.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Position'],sx.inputs[0]); ad=N.new('ShaderNodeMath'); ad.operation='ADD'; L.new(sx.outputs[0],ad.inputs[0]); L.new(sx.outputs[1],ad.inputs[1]); cb=N.new('ShaderNodeCombineXYZ'); L.new(ad.outputs[0],cb.inputs[0]); L.new(sx.outputs[2],cb.inputs[1]); L.new(cb.outputs[0],bt.inputs['Vector'])
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; L.new(col,mx.inputs[6]); L.new(bt.outputs['Color'],mx.inputs[7]); col=mx.outputs[2]; ma=N.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; L.new(bt.outputs['Fac'],ma.inputs[0]); ma.inputs[1].default_value=-1.2; L.new(no.outputs[0],ma.inputs[2]); hgt=ma.outputs[0]
    L.new(col,b.inputs['Base Color']); r2=N.new('ShaderNodeMapRange'); r2.inputs[3].default_value=ro[0]; r2.inputs[4].default_value=ro[1]; r2.inputs[1].default_value=.3; r2.inputs[2].default_value=.7; L.new(no.outputs[0],r2.inputs[0]); L.new(r2.outputs[0],b.inputs['Roughness']); b.inputs['Metallic'].default_value=me
    if bump: bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=min(1,bump); bu.inputs['Distance'].default_value=.06 if bs is None else bs; L.new(hgt,bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    if emi: b.inputs['Emission Color'].default_value=hx(emi); b.inputs['Emission Strength'].default_value=es
    return m
def emis(n,c,s): m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; N.clear(); e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=hx(c); e.inputs[1].default_value=s; o=N.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0],o.inputs[0]); return m
def mesh(n,v,f,m,smooth=False):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(x) for x in v],[],f); me.update(); o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def box(c,h,m,rz=0,rx=0,ry=0,bev=.02):
    x,y,z=h; v=[(sx*x,sy*y,sz*z) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]; f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]; o=mesh('b',v,f,m); o.location=c; o.rotation_euler=(rx,ry,rz)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def lathe(c,prof,m,n=24,sm=True,rx=0,ry=0,rz=0,sx=1,sy=1):
    v=[];f=[]
    for r,z in prof:
        for i in range(n): a=i/n*2*pi; v.append((r*math.cos(a)*sx,r*math.sin(a)*sy,z))
    for j in range(len(prof)-1):
        for i in range(n): a=j*n+i; b=j*n+(i+1)%n; f.append((a,b,b+n,a+n))
    if (Vector(prof[0]+(0,))-Vector(prof[-1]+(0,))).length>1e-3: f.append(tuple(range(n))[::-1]); f.append(tuple(range((len(prof)-1)*n,len(prof)*n)))
    o=mesh('l',v,f,m,sm); o.location=c; o.rotation_euler=(rx,ry,rz); return o
def cyl(c,r,h,m,n=20,r2=None,**k): return lathe(c,[(r,-h),(r if r2 is None else r2,h)],m,n,True,**k)
def sph(c,r,m,n=20,sc=(1,1,1)): 
    o=lathe(c,[(max(1e-4,r*math.sin(i/12*pi)),-r*math.cos(i/12*pi)) for i in range(13)],m,n); o.scale=sc; return o
def tube(pts,r,m,ns=8,r2=None):
    P=[Vector(p) for p in pts]; n=len(P); v=[];f=[]; up=Vector((0,0,1))
    for i,p in enumerate(P):
        t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); u=up if abs(t.dot(up))<.95 else Vector((1,0,0)); x=t.cross(u).normalized(); y=t.cross(x); rr=r+((r2 if r2 is not None else r)-r)*i/(n-1)
        for j in range(ns): a=j/ns*2*pi; v.append(p+x*math.cos(a)*rr+y*math.sin(a)*rr)
    for i in range(n-1):
        for j in range(ns): a=i*ns+j;b=i*ns+(j+1)%ns; f.append((a,b,b+ns,a+ns))
    return mesh('t',v,f,m,True)
def plane(c,sx,sy,m,sub=0,disp=0,seed=0,freq=.6,rot=(0,0,0)):
    n=max(2,sub); from mathutils import noise as ns; v=[];f=[]
    for j in range(n):
        for i in range(n): x=(i/(n-1)-.5)*2*sx; y=(j/(n-1)-.5)*2*sy; v.append((x,y,disp*ns.fractal(Vector((x*freq+seed,y*freq,seed)),1,2,5) if disp else 0))
    for j in range(n-1):
        for i in range(n-1): a=j*n+i; f.append((a,a+1,a+n+1,a+n))
    o=mesh('p',v,f,m,True); o.location=c; o.rotation_euler=rot; return o
def arch(c,w,h,th,dp,m,pointed=True,n=14,rz=0,leg=0):
    """arco (gotico o medio punto) como solido extruido"""
    def curve(W,H):
        P=[]
        for i in range(n+1):
            t=i/n
            if pointed: 
                a=t*2 if t<=.5 else (1-t)*2; s=-1 if t<=.5 else 1; x=W*math.cos(a*pi/2*.92)**.9 if a<1 else 0; z=H*math.sin(a*pi/2); P.append((s*x,z))
            else: a=pi*(1-t); P.append((W*math.cos(a),H*math.sin(a)))
        if leg: P=[(-W,-leg)]+P+[(W,-leg)]
        return P
    A,B=curve(w,h),curve(w+th,h+th*1.25); v=[];f=[]; k=len(A)
    for y in(-dp,dp): v+=[(x,y,z) for x,z in A]+[(x,y,z) for x,z in B]
    for i in range(k-1): f+=[(i,i+1,k+i+1,k+i),(2*k+i,3*k+i,3*k+i+1,2*k+i+1),(i,2*k+i,2*k+i+1,i+1),(k+i,k+i+1,3*k+i+1,3*k+i)]
    o=mesh('a',v,f,m); o.location=c; o.rotation_euler=(0,0,rz); return o
def light(c,col,e,r=.1,kind='POINT',rot=None,size=1,spot=1.,blend=.5):
    l=bpy.data.lights.new('L',kind); l.color=hx(col)[:3]; l.energy=e
    if kind=='AREA': l.size=size
    elif kind=='SUN': l.angle=r
    else: l.shadow_soft_size=r
    if kind=='SPOT': l.spot_size=spot; l.spot_blend=blend
    o=bpy.data.objects.new('L',l); bpy.context.collection.objects.link(o); o.location=c; o.visible_camera=False
    if rot: o.rotation_euler=rot
    return o
def aim(o,t): d=Vector(t)-o.location; o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); return o
def flame(c,s=1.,col='#ff9a3c',e=60,st=14):
    st=st*.32
    m=bpy.data.materials.get('llama'+col) or emis('llama'+col,col,st); lathe(c,[(.001,-.10*s),(.055*s,-.03*s),(.06*s,.03*s),(.035*s,.12*s),(.001,.24*s)],m,10); light((c[0],c[1],c[2]+.1*s),col,e,.08*s)
def world(col,s=1.,col2=None):
    w=bpy.data.worlds.new('W'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=hx(col); b.inputs[1].default_value=s
    if col2:
        N,L=w.node_tree.nodes,w.node_tree.links; tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sx.inputs[0]); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=hx(col2); r.color_ramp.elements[1].color=hx(col); r.color_ramp.elements[1].position=.45; L.new(sx.outputs[2],r.inputs[0]); L.new(r.outputs[0],b.inputs[0])
FL=-1.1 # suelo de la arena respecto a la lona
def rubble(m,n,rx,ry,y0,s=(.05,.35),z=FL,seed=1):
    r=random.Random(seed)
    for i in range(n):
        x=r.uniform(-rx,rx); y=y0+r.uniform(-ry,ry); k=r.uniform(*s)
        if abs(x)<4.4 and abs(y-.6)<4.6: continue
        o=box((x,y,z+k*.4),(k*r.uniform(.6,1.2),k*r.uniform(.6,1.2),k*r.uniform(.3,.8)),m,r.uniform(0,3),r.uniform(-.4,.4),r.uniform(-.4,.4),bev=k*.18)
# ============ 1 cripta de arena
def momia():
    world('#0a0806',.25); st=mat('piedra','#4a3420','#a07a48',1.4,(.7,.95),0,.7,brick=(1.5,.75,.02)); liso=mat('lisa','#5a3f26','#b48a54',2.2,(.7,.95),0,.5); oro=mat('oro','#7a4e14','#f0b848',3,(.18,.42),1,.25); laz=mat('laz','#0c2a5e','#1f5aa8',4,(.3,.5),0,.2); aren=mat('arena','#7d5a34','#c29a62',2,(.85,1),0,.5,stretch=(1,3,1)); osc=mat('osc','#160e08','#2c1c10',2,(.7,.9),0,.4)
    plane((0,14,FL),26,24,aren,90,.55,3,.22); box((0,24,6),(20,.8,9),st); 
    for s in(-1,1):
        box((s*12.5,8,6),(.8,20,9),st)
        for i,y in enumerate((2.5,7.5,12.5,17.5)):
            x=s*7.4; lathe((x,y,FL),[(1.25,0),(1.25,.35),(.95,.5),(.88,1.2),(.82,5.2),(.95,5.6),(1.35,6.5),(1.5,6.9),(1.05,6.95),(1.05,7.4)],liso,28)
            for z in (1.0,2.2,3.4,4.6): cyl((x,y,FL+z+.35),.905-.012*z,.10,oro if int(z*10)%2==0 else laz,28)
            for z,k in((.75,1.0),(5.05,.98)): cyl((x,y,FL+z),.93*k,.09,oro,28)
            box((x,y,FL+7.8),(1.3,1.3,.45),st)
        box((s*7.4,10,FL+8.7),(1.4,12,.5),st)
        for y in (0.2,5,10,15): # braseros
            x=s*5.2; lathe((x,y,FL),[(.38,0),(.32,.1),(.09,.25),(.07,1.35),(.16,1.5),(.48,1.78),(.52,1.95),(.42,1.9)],oro,20); 
            for k in range(5): flame((x+R.uniform(-.2,.2),y+R.uniform(-.2,.2),FL+2.0+R.uniform(0,.12)),1.5+R.random(),'#ff8a2e',70,18)
        # guardianes sedentes de cabeza de escarabajo
        X=s*4.6; Y=20.2; box((X,Y,FL+1.1),(1.15,1.4,1.1),liso); box((X,Y+.4,FL+3.3),(.95,.75,1.5),liso,bev=.25); box((X,Y-.5,FL+2.5),(.9,1.0,.42),liso,bev=.15); lathe((X,Y+.2,FL+4.9),[(.30,0),(.75,.25),(.95,.8),(.80,1.4),(.35,1.75),(.02,1.85)],liso,20,sy=.85)
        for q in(-1,1): box((X+q*.62,Y-1.35,FL+1.4),(.27,.28,1.2),liso,bev=.1); sph((X+q*.34,Y-.62,FL+5.75),.13,emis('ojoG','#35ffd0',30)); tube([(X+q*.3,Y-.3,FL+6.3),(X+q*.75,Y-.8,FL+6.9),(X+q*.6,Y-1.2,FL+7.3)],.11,oro,8,.03); box((X+q*1.0,Y+.1,FL+3.2),(.22,.6,1.05),liso,bev=.12)
    # puerta con disco negro
    box((0,23,FL+3.6),(2.6,.5,4.7),st); box((0,22.6,FL+3.2),(1.9,.3,4.0),osc); lathe((0,22.1,FL+6.0),[(1.35,-.12),(1.35,.12)],oro,48,rx=pi/2); lathe((0,21.95,FL+6.0),[(1.05,-.12),(1.05,.12)],osc,48,rx=pi/2)
    for i in range(24): a=i/24*2*pi; tube([(math.cos(a)*1.4,22.05,FL+6+math.sin(a)*1.4),(math.cos(a)*(2.3 if i%2 else 1.95),22.05,FL+6+math.sin(a)*(2.3 if i%2 else 1.95))],.06,oro,6,.01)
    light((0,20.5,FL+6),'#2affc0',250,.5)
    for x,y,rz in((-9.5,4,.4),(9.8,10,-.5),(-9.6,14,-.2)): # sarcofagos
        box((x,y,FL+1.5),(.75,.45,1.6),laz,rz,bev=.25); box((x,y,FL+1.5),(.80,.40,.12),oro,rz); box((x,y,FL+2.4),(.80,.40,.10),oro,rz); sph((x,y-.15,FL+3.05),.5,oro,20,(1,.8,1.1))
    r=random.Random(9)
    for i in range(420): x=r.choice((-1,1))*r.gauss(6.4,1.1); y=r.gauss(9,5); lathe((x,y,FL+.10+r.random()*.35*math.exp(-abs(abs(x)-6.4))),[(.09,-.012),(.09,.012)],oro,10,rx=r.uniform(-.7,.7),ry=r.uniform(-.7,.7))
    for i in range(16): x=r.choice((-1,1))*r.uniform(5.6,8.6); y=r.uniform(3,17); lathe((x,y,FL+.1),[(.12,0),(.30,.25),(.36,.55),(.22,.85),(.14,.95),(.20,1.05)],r.choice((oro,laz,liso)),18,rx=r.uniform(-.2,.2))
    rubble(liso,60,11,12,11,(.06,.4))
    aim(light((3,6,13),'#ffd9a0',5200,.15,'SPOT',spot=.42,blend=.5),(0,16,FL)); light((0,9,6.5),'#ff9a4a',350,1.5)
# ============ 2 taller galvanico
def galvano():
    world('#0b1420',.35); lad=mat('ladrillo','#3a1f18','#6e3a2a',5,(.75,.95),0,.8,brick=(.52,.18,.015)); pied=mat('pied','#33343a','#6a6c74',2,(.7,.9),0,.5); hie=mat('hierro','#1c1d20','#4a3a30',6,(.35,.65),.9,.3); cob=mat('cobre','#5a2c12','#d9823e',4,(.2,.45),1,.2); mad=mat('mad','#24150c','#5c3a20',3,(.5,.8),0,.4,stretch=(.4,5,5)); lab=mat('losa','#15181c','#3c444c',1.5,(.12,.45),0,.35,brick=(1.1,1.1,.012)); vid=mat('vid','#0c3a30','#1f8f70',2,(.05,.1),0,0,emi='#25ffb0',es=1.6); vz=mat('vz','#0c2a4a','#2a6aa0',2,(.05,.1),0,0,emi='#4aa8ff',es=2.2)
    plane((0,12,FL),24,22,lab,2); box((0,21,7),(18,.6,10),lad)
    for s in(-1,1):
        box((s*12,8,7),(.6,18,10),lad)
        for y in(2,8,14): arch((s*8.8,y,FL+5.2),3.0,2.6,.55,.4,pied,True,rz=pi/2*0,leg=5.2); 
        for y in (-1,5,11,17): lathe((s*11.2,y,FL),[(.75,0),(.75,.4),(.5,.6),(.5,6.5),(.8,7.1),(.8,7.4)],pied,20); arch((0,y,FL+7.2),11.2,5.0,.6,.35,pied,True)
    # ventanal con tormenta
    sky=emis('cielo','#5f8fd8',2.4); 
    for x in(-3.3,0,3.3): box((x,20.25,FL+6.2),(1.25,.05,3.2),sky); lathe((x,20.05,FL+9.4),[(1.25,-.04),(1.25,.04)],sky,32,rx=pi/2); arch((x,20.05,FL+9.4),1.3,1.5,.35,.35,pied,True,leg=6.4)
    for x in(-3.3,0,3.3):
        for k in(-.6,0,.6): box((x+k,20.05,FL+6.6),(.035,.05,4.2),hie,bev=0)
        for z in range(9): box((x,20.05,FL+3.2+z*.85),(1.25,.05,.03),hie,bev=0)
    bolt=emis('rayo','#d8ecff',60); p=[(1.6,20.12,FL+11)]; r=random.Random(3)
    for i in range(9): p.append((p[-1][0]-r.uniform(-.25,.55),20.12,p[-1][2]-.75))
    tube(p,.045,bolt,6,.012); aim(light((0,19.5,FL+7),'#8fc0ff',2600,1,'AREA',size=6),(0,5,0))
    # torres de bobina
    arc=emis('arco','#a8dcff',45)
    for s in(-1,1):
        X=s*5.6;Y=13.5; lathe((X,Y,FL),[(1.3,0),(1.3,.5),(1.0,.6),(.95,.9)],hie,28); cyl((X,Y,FL+2.9),.48,2.0,cob,28)
        for i in range(30): lathe((X,Y,FL+1.0+i*.13),[(.52,-.04),(.56,0),(.52,.04)],cob,24)
        o=lathe((X,Y,FL+5.6),[(0.5+.42*math.cos(a/10*2*pi)+.55,.42*math.sin(a/10*2*pi)) for a in range(11)],cob,36); light((X,Y,FL+6.6),'#7fc4ff',900,.3)
        for k in range(5):
            a=r.uniform(0,6.28); q=[(X+math.cos(a)*1.4,Y+math.sin(a)*1.4,FL+5.8)]
            for i in range(7): q.append((q[-1][0]+math.cos(a)*.28+r.uniform(-.2,.2),q[-1][1]+math.sin(a)*.28+r.uniform(-.2,.2),q[-1][2]+r.uniform(-.15,.35)))
            tube(q,.028,arc,5,.008)
        # cilindros con fluido
        for i,y in enumerate((3.5,6.2,8.9)):
            x=s*8.6; v=vid if (i+(s>0))%2 else vz; cyl((x,y,FL+.45),.85,.45,hie,28); cyl((x,y,FL+2.5),.68,1.6,v,28); cyl((x,y,FL+4.3),.85,.25,hie,28); light((x-s*1.1,y,FL+2.4),'#35ffba' if v is vid else '#5ab4ff',130,.4)
            for k in range(4): a=k*pi/2+.78; cyl((x+math.cos(a)*.76,y+math.sin(a)*.76,FL+2.5),.05,1.7,cob,8)
            tube([(x,y,FL+4.5),(x,y,FL+6.2),(x+s*1.2,y,FL+6.8),(x+s*2.8,y,FL+6.8)],.12,cob,10)
    # camilla, paneles y engranajes
    box((0,17.6,FL+2.6),(1.1,.16,1.9),mad,0,-.35); 
    for z in(-.9,0,.9): box((0,17.4+z*.35*0,FL+2.6+z),(1.2,.22,.07),hie,0,-.35)
    for x in(-9.6,9.6):
        box((x,18,FL+2.2),(1.6,.5,2.2),hie)
        for i in range(4):
            for j in range(3): lathe((x-1.0+i*.66,17.45,FL+1.6+j*.9),[(.22,-.05),(.25,0),(.22,.05)],cob,18,rx=pi/2); sph((x-1.0+i*.66,17.38,FL+1.6+j*.9),.10,emis('lz%d%d'%(i,j),r.choice(('#ffb040','#ff5030','#60ffb0')),12),10)
    for (x,z,rr) in((-6.6,FL+8.4,1.5),(-4.4,FL+9.3,.95),(7,FL+8.8,1.3)):
        lathe((x,20.1,z),[(rr*.75,-.12),(rr,-.12),(rr,.12),(rr*.75,.12),(rr*.75,-.12)],hie,36,rx=pi/2,sm=False)
        for i in range(14): a=i/14*2*pi; box((x+math.cos(a)*rr*1.05,20.1,z+math.sin(a)*rr*1.05),(.13,.12,.13),hie,0,0,-a,bev=0)
        for i in range(3): a=i/3*pi; box((x,20.1,z),(rr*.85,.06,.09),hie,0,0,a,bev=0)
    for i in range(14): x=r.uniform(-9,9); tube([(x,r.uniform(3,18),FL+12),(x+r.uniform(-1,1),r.uniform(3,18),FL+r.uniform(6,9))],.04,hie,6)
    for x,y in((-5,4),(5,4),(-4,9),(4,9)): tube([(x,y,FL+13),(x,y,FL+7.6)],.02,hie,5); lathe((x,y,FL+7.3),[(.05,.3),(.35,.1),(.42,0)],cob,20); sph((x,y,FL+7.25),.11,emis('foco','#ffd28a',40),12); light((x,y,FL+7.0),'#ffc27a',160,.1)
    light((0,8,FL+3.5),'#7ab0ff',160,2)
# ============ 3 pecio hundido
def farol():
    world('#041a24',.55,'#010609'); mad=mat('mad','#141a16','#4a4a38',2.2,(.55,.9),0,.8,stretch=(1,.5,4)); mus=mat('musgo','#0e2a22','#3f6a4a',5,(.8,1),0,.8); are=mat('arena','#1a3236','#5a7a74',2,(.8,1),0,.6); hie=mat('hier','#2a1a12','#6a4028',5,(.5,.8),.7,.6); cor=mat('coral','#8a2a20','#e0704a',6,(.5,.8),0,.6); cor2=mat('coral2','#5a2a6a','#c070b0',6,(.5,.8),0,.6); lat=mat('laton','#5a4416','#c9a04a',4,(.25,.5),1,.3); roc=mat('roca','#0c1a1e','#33484c',1.2,(.7,.95),0,.9)
    plane((0,14,FL),30,26,are,110,.9,5,.18)
    # costillas del barco
    for i,y in enumerate((-1,2.5,6,9.5,13,16.5,20)):
        w=9.0-.18*(i-2)**2; 
        for s in(-1,1): tube([(s*w*.25,y,FL-.6),(s*w*.75,y,FL+.2),(s*w*1.02,y,FL+2.6),(s*w*1.05,y,FL+5.6),(s*w*.92,y+R.uniform(-.2,.2),FL+8.2+R.uniform(-1.2,.8))],.36,mad,10,.20)
        if i%2==0 and i<6: box((0,y,FL+7.6),(w*.95,.22,.2),mad,0,0,R.uniform(-.06,.06))
    for s in(-1,1):
        for k in range(11):
            if R.random()<.28: continue
            z=FL+.4+k*.62; x=s*(8.0+1.35*math.sin(min(1,(k+1)/8)*pi/2)); y0=R.uniform(-2,4); L_=R.uniform(6,13); box((x,y0+L_/2+2,z),(.10,L_/2,.26),mad,0,0,s*.10)
    # popa con ventanales
    box((0,23.5,FL+3.2),(7.6,.4,3.4),mad); box((0,23.1,FL+6.9),(7.0,.5,.3),mad); v=mat('vidrio','#0a3036','#1a5a5a',3,(.1,.3),0,.2,emi='#38e0c8',es=.8)
    for x in(-4.6,-2.3,0,2.3,4.6): box((x,23.0,FL+4.6),(.82,.08,1.2),v); box((x,22.95,FL+4.6),(.05,.1,1.2),mad); box((x,22.95,FL+4.6),(.82,.1,.05),mad); arch((x,22.95,FL+5.7),.85,.55,.14,.14,lat,False,leg=2.4)
    sph((0,22.6,FL+8.0),.55,emis('fan','#ffb84a',14)); lathe((0,22.6,FL+8.0),[(.7,-.75),(.75,-.6),(.62,-.55)],lat,8,False); lathe((0,22.6,FL+8.0),[(.62,.55),(.75,.62),(.3,.95),(.02,1.3)],lat,8,False); light((0,21.6,FL+8),'#ffb050',420,.5)
    # mastil caido, ancla, cañones, cofres
    tube([(-11,6,FL+5.5),(-3,13,FL+2.6),(5,20,FL+.3)],.42,mad,14,.30); tube([(4.5,17,FL+11),(4.6,17.5,FL)],.35,mad,12,.45)
    a=Vector((7.3,9.5,FL)); tube([a+Vector((0,0,3.6)),a+Vector((.2,0,.5))],.16,hie,10); tube([a+Vector((-1.2,0,1.5)),a+Vector((-.7,0,.55)),a+Vector((.2,0,.35)),a+Vector((1.1,0,.6)),a+Vector((1.6,0,1.6))],.17,hie,10,.10); lathe(a+Vector((0,0,3.9)),[(.28+.08*math.cos(t/8*6.283),.08*math.sin(t/8*6.283)) for t in range(9)],hie,20,rx=pi/2)
    for x,y,rz in((-7,4.5,.5),(6.6,5,-.7),(-6.2,16,1.2)): lathe((x,y,FL+.55),[(.40,-1.4),(.46,-1.2),(.36,-1.1),(.30,1.2),(.36,1.3),(.34,1.5),(.18,1.5),(.17,.5)],hie,20,rx=pi/2-.15,rz=rz)
    r=random.Random(6)
    for x,y in((-5.4,10.5),(5.6,13)):
        box((x,y,FL+.55),(.75,.5,.42),mad,.3); box((x+.1,y+.55,FL+1.25),(.75,.10,.45),mad,.3,.3); [box((x+q,y,FL+.55),(.06,.52,.45),lat,.3) for q in(-.45,.45)]
        for i in range(70): lathe((x+r.gauss(0,.4),y+r.gauss(0,.3)-.15,FL+1.0+r.random()*.18),[(.07,-.01),(.07,.01)],lat,8,rx=r.uniform(-.8,.8))
        light((x,y-.6,FL+1.6),'#ffcf70',45,.2)
    for i in range(46):
        x=r.choice((-1,1))*r.uniform(4.6,11); y=r.uniform(1,21); m=r.choice((cor,cor2,mus)); h=r.uniform(.4,1.6); 
        for k in range(r.randint(4,8)): an=r.uniform(0,6.28); q=[(x,y,FL-.1)]; [q.append((q[-1][0]+math.cos(an)*.13*h+r.uniform(-.08,.08),q[-1][1]+math.sin(an)*.13*h+r.uniform(-.08,.08),q[-1][2]+h*.25)) for _ in range(4)]; tube(q,.07*h**.5,m,6,.03)
    for i in range(40): # algas
        x=r.choice((-1,1))*r.uniform(4.8,12); y=r.uniform(2,22); h=r.uniform(1.5,4.5); ph=r.uniform(0,6); v_=[];f_=[]
        for k in range(12): t=k/11; cx=x+.35*math.sin(t*5+ph)*t; w=.13*(1-t)+.02; v_+=[(cx-w,y,FL+h*t),(cx+w,y+.05,FL+h*t)]
        for k in range(11): f_.append((2*k,2*k+1,2*k+3,2*k+2))
        mesh('alga',v_,f_,mus,True)
    for i in range(26): sph((r.choice((-1,1))*r.uniform(9.5,16),r.uniform(4,26),FL+r.uniform(-.5,1.5)),r.uniform(.8,2.8),roc,14,(1,1.1,r.uniform(.6,1.3)))
    for i in range(18): x=r.choice((-1,1))*r.uniform(4.5,9.5); y=r.uniform(3,20); z=FL+r.uniform(.3,5); sph((x,y,z),.09,emis('bio%d'%(i%3),('#2affd8','#3a9cff','#8a6aff')[i%3],40),10); light((x,y,z),('#2affd8','#3a9cff','#8a6aff')[i%3],18,.1)
    # rayos de luz desde la superficie
    for x,y,e in((-3,9,2600),(4,14,3200),(0,4,1500)): aim(light((x-2,y+3,16),'#7fe8e0',e,.3,'SPOT',spot=.5,blend=.9),(x,y,FL))
    light((0,10,9),'#2a90a0',600,4)
# ============ 4 capilla carmesi
def vesperia():
    world('#0a0610',.25); pi_=mat('pied','#2b2630','#6d6270',1.8,(.6,.9),0,.5,brick=(1.2,.5,.012)); lis=mat('lis','#332c38','#7d7280',3,(.45,.8),0,.35); mar=mat('marmol','#120a10','#3a1420',1.2,(.06,.22),0,.05,brick=(1.,1.,.008)); oro=mat('oro','#6a4410','#eab650',4,(.2,.42),1,.25); ter=mat('terc','#3a0410','#8a1024',3,(.7,.95),0,.35,stretch=(6,6,.5)); mad=mat('mad','#160b08','#3f2014',3,(.3,.6),0,.4); cera=mat('cera','#c9b48a','#efe2bf',3,(.4,.6),0,.1)
    plane((0,14,FL),24,24,mar,2); box((0,27,9),(16,.6,12),pi_)
    for s in(-1,1):
        box((s*13,12,9),(.6,22,12),pi_)
        for i,y in enumerate((-1.5,3.5,8.5,13.5,18.5,23.5)):
            x=s*7.2; lathe((x,y,FL),[(.95,0),(.95,.35),(.72,.55),(.55,.8),(.52,6.6),(.78,7.0),(.95,7.5)],lis,20); 
            for k in range(6): a=k/6*2*pi; cyl((x+math.cos(a)*.56,y+math.sin(a)*.56,FL+3.7),.13,3.0,lis,10)
            if i<5: arch((x,y+2.5,FL+7.3),1.95,2.2,.4,.35,lis,True,rz=pi/2)
            # nervaduras
            for t in(1,): tube([(x,y,FL+7.4),(x*.86,y,FL+10.0),(x*.55,y,FL+12.2),(0,y,FL+13.3)],.22,lis,8); 
            if i<5: tube([(x,y,FL+7.4),(x*.72,y+1.2,FL+11),(0,y+2.5,FL+13.4)],.15,lis,8); tube([(x,y+5,FL+7.4),(x*.72,y+3.8,FL+11),(0,y+2.5,FL+13.4)],.15,lis,8)
            if i in(1,2,3,4): # cortinajes
                v=[];f=[]; X=s*6.65
                for a in range(25):
                    u=a/24
                    for b in range(12): w=b/11; v.append((X-s*(.10*math.sin(u*28)*(1-.4*w)),y+2.5+(u-.5)*3.0*(1-.55*math.sin(w*pi)*.8),FL+7.6-w*6.4))
                for a in range(24):
                    for b in range(11): q=a*12+b; f.append((q,q+12,q+13,q+1))
                mesh('cort',v,f,ter,True)
    # roseton
    cz=FL+9.3; V=[('#ff2a3c',7),('#ffb030',7),('#7a30ff',6),('#ff5a7a',7),('#d01028',7)]
    vm=[emis('vit%d'%i,c,e*.55) for i,(c,e) in enumerate(V)]
    def seg(r0,r1,a0,a1,m,y=26.2):
        n=6; v=[];f=[]
        for i in range(n+1): a=a0+(a1-a0)*i/n; v+=[(math.cos(a)*r0,y,cz+math.sin(a)*r0),(math.cos(a)*r1,y,cz+math.sin(a)*r1)]
        for i in range(n): f.append((2*i,2*i+1,2*i+3,2*i+2))
        mesh('vi',v,f,m)
    for k,(r0,r1,n) in enumerate(((.55,1.35,8),(1.5,2.4,16),(2.55,3.3,24))):
        for i in range(n): a=2*pi/n; seg(r0,r1,i*a+.04/r0,(i+1)*a-.04/r0,vm[(i*(k+1)+k)%5])
    lathe((0,26.1,cz),[(.45,-.05),(.45,.05)],vm[1],24,rx=pi/2)
    for r0 in(.5,1.42,2.48,3.42): lathe((0,26.0,cz),[(r0+.09*math.cos(t/6*6.283),.09*math.sin(t/6*6.283)) for t in range(7)],lis,48,rx=pi/2)
    for x in(-9.8,9.8): 
        for z in range(5): box((x,26.2,FL+3.2+z*1.35),(1.0,.05,.60),vm[(z*2+(x>0))%5]); 
        arch((x,26.0,FL+9.6),1.1,1.3,.3,.25,lis,True,leg=7.5)
    aim(light((0,25.4,cz),'#ff5a50',2600,1,'AREA',size=5),(0,6,FL))
    # altar, trono y candelabros
    for i in range(4): box((0,22.5+i*.35,FL+.15+i*.28),(4.2-i*.55,2.6-i*.35,.15),mar)
    box((0,23.6,FL+2.6),(1.0,.35,1.6),mad); box((0,23.4,FL+4.7),(.9,.25,.9),ter,bev=.2)
    for q in(-1,1): tube([(q*.95,23.4,FL+1.6),(q*1.05,23.2,FL+4.6),(q*1.7,23.0,FL+5.8),(q*2.9,22.9,FL+6.3)],.12,oro,8,.03); tube([(q*1.05,23.2,FL+4.8),(q*1.9,23.0,FL+5.0),(q*2.5,22.9,FL+4.5)],.07,oro,8,.02); tube([(q*1.05,23.2,FL+4.4),(q*1.6,23.0,FL+4.2),(q*1.9,22.9,FL+3.6)],.07,oro,8,.02)
    r=random.Random(5)
    for s in(-1,1):
        for y in(.5,4.5,9,13.5,18):
            x=s*5.3; lathe((x,y,FL),[(.36,0),(.30,.08),(.06,.2),(.05,2.0),(.12,2.1)],oro,16)
            for k in range(5): a=k/5*2*pi; X,Y=x+math.cos(a)*.42,y+math.sin(a)*.42; tube([(x,y,FL+1.9),(x+math.cos(a)*.3,y+math.sin(a)*.3,FL+1.8),(X,Y,FL+2.1)],.025,oro,6); h=r.uniform(.12,.3); cyl((X,Y,FL+2.12+h/2),.045,h/2,cera,10); flame((X,Y,FL+2.2+h),.7,'#ffb060',7,26)
        for y in range(2,20,2): # bancas
            if abs(y-.6)<5: continue
            for q in(0,): box((s*3.4,y+3,FL+.55),(1.6,.35,.06),mad); box((s*3.4,y+3.35,FL+.95),(1.6,.05,.45),mad)
    for y,z in((6,FL+8.2),(14,FL+8.6)): # arañas
        tube([(0,y,FL+13.3),(0,y,z+.9)],.03,oro,6)
        for rr,zz,n in((1.5,0,14),(.85,.55,8)):
            lathe((0,y,z+zz),[(rr+.05*math.cos(t/6*6.283),.05*math.sin(t/6*6.283)) for t in range(7)],oro,36)
            for i in range(n): a=i/n*2*pi; cyl((math.cos(a)*rr,y+math.sin(a)*rr,z+zz+.14),.04,.11,cera,8); flame((math.cos(a)*rr,y+math.sin(a)*rr,z+zz+.32),.7,'#ffb060',9,26)
    light((0,9,FL+5),'#ff8a5a',120,2)
# ============ 5 teatro en ruinas
def umbra():
    world('#0a0712',.3); mad=mat('tabla','#1a0f0a','#4a2c1a',2,(.25,.6),0,.4,stretch=(5,.4,1)); ter=mat('telon','#2a0530','#7a1a4a',2,(.75,.95),0,.35,stretch=(5,5,.4)); ter2=mat('telon2','#160a2e','#3e2a7a',2,(.75,.95),0,.35,stretch=(5,5,.4)); oro=mat('oro','#5a3a10','#d8a648',4,(.25,.5),1,.4); yes=mat('yeso','#4a4048','#9a8c88',2.5,(.6,.9),0,.6); osc=mat('osc','#0c0810','#221a2a',2,(.6,.9),0,.3); but=mat('butaca','#2a0818','#6a1838',4,(.7,.9),0,.3)
    plane((0,14,FL),26,26,mad,2); box((0,30,9),(20,.5,12),osc)
    # platea: palcos en herradura
    for lv,z in enumerate((FL+3.0,FL+6.3,FL+9.6)):
        n=17
        for i in range(n):
            a=-.18+(pi+.36)*i/(n-1); cx,cy=math.cos(a)*12.0,10+math.sin(a)*13.5; rz=math.atan2(math.sin(a)*13.5,math.cos(a)*12)
            box((cx,cy,z),(.35,1.55,.55),yes,rz); box((cx*.985,10+(cy-10)*.985,z+.42),(.42,1.55,.09),oro,rz); box((cx*.985,10+(cy-10)*.985,z-.42),(.42,1.55,.06),oro,rz)
            sph((cx*.96,10+(cy-10)*.96,z),.26,oro,14,(1,1,1.2)); X,Y=math.cos(a)*12.3,10+math.sin(a)*13.8; a2=a+.5*(pi+.36)/(n-1); cyl((math.cos(a2)*12.1,10+math.sin(a2)*13.6,z+1.75),.13,1.3,oro,10)
            box((math.cos(a)*13.6,10+math.sin(a)*15.2,z+1.6),(.3,1.8,1.6),but if (i+lv)%3 else osc,rz)
            if (i*7+lv*3)%2==0: sph((math.cos(a)*11.6,10+math.sin(a)*13.1,z+1.0),.12,emis('ap%d'%lv,'#ffb870',30),10); light((math.cos(a)*11.3,10+math.sin(a)*12.8,z+1.0),'#ff9a50',110,.15)
    # boca de escena cercana: arco dorado y telones recogidos a los lados
    arch((0,5.6,FL+6.6),8.6,4.0,1.0,.45,oro,False,n=26,leg=6.6); arch((0,5.9,FL+6.6),9.6,5.0,1.6,.45,yes,False,n=26,leg=6.6)
    for s in(-1,1):
        v=[];f=[]
        for a in range(49):
            u=a/48
            for b in range(20): w=b/19; pin=math.exp(-((w-.62)/.16)**2); W=3.6*(1-.62*pin)*(1-.10*w); x=8.7-u*W; v.append((s*x,4.9+.26*math.sin(u*52+w*1.5)*(1-.5*pin)+.12*math.sin(u*19),FL+11.0-w*10.9))
        for a in range(48):
            for b in range(19): q=a*20+b; f.append((q,q+20,q+21,q+1))
        mesh('tel',v,f,ter,True); tube([(s*8.8,4.6,FL+4.6),(s*8.0,4.45,FL+4.2),(s*7.2,4.6,FL+4.35)],.11,oro,10); 
        for k in range(9): tube([(s*(7.4-.02*k),4.42,FL+4.2),(s*(7.3+.05*k),4.4,FL+3.0-.03*k)],.025,oro,5)
        aim(light((s*4,1.5,FL+9),'#c07aff',900,.4,'SPOT',spot=.7,blend=.8),(s*7.4,5,FL+4))
    v=[];f=[]
    for a in range(81):
        u=a/80*2-1
        for b in range(9): w=b/8; v.append((u*9.0,4.7+.18*math.sin(u*62),FL+12.2-w*(1.5+.75*abs(math.sin(u*11.0)))))
    for a in range(80):
        for b in range(8): q=a*9+b; f.append((q,q+9,q+10,q+1))
    mesh('band',v,f,ter2,True)
    for i in range(13): x=(i-6)*1.05; lathe((x,5.6,FL+.12),[(.26,0),(.30,.12),(.10,.30)],oro,12); light((x,6.0,FL+.5),'#ffb060',16,.1) # candilejas
    # butacas y partituras
    r=random.Random(8)
    for j in range(7):
        for i in range(-7,8):
            if abs(i)<1: continue
            x=i*1.15+(.3 if j%2 else 0); y=6.2+j*2.1
            if abs(x)<4.6 and y<5.5: continue
            t=r.uniform(-.12,.12); box((x,y,FL+.5),(.42,.38,.10),but,t,bev=.05); box((x,y-.38,FL+.95),(.42,.08,.52),but,t,r.uniform(-.1,.3),bev=.06); [box((x+q*.48,y,FL+.55),(.05,.36,.35),oro if (i+j)%5==0 else osc,t) for q in(-1,1)]
    pap=mat('papel','#8a8070','#d8ccb0',5,(.8,1),0,.1)
    for i in range(110): box((r.uniform(-10,10),r.uniform(4.2,22),FL+.02+r.random()*.03),(.15,.21,.002),pap,r.uniform(0,3),r.uniform(-.15,.15),r.uniform(-.15,.15),bev=0)
    # gran lampara torcida
    z=FL+8.2; tube([(0,11,FL+15),(.5,11,z+1.6)],.05,oro,6)
    for rr,zz,n in((2.3,0,20),(1.5,.8,13),(.7,1.5,7)):
        o=lathe((.5,11,z+zz),[(rr+.08*math.cos(t/6*6.283),.08*math.sin(t/6*6.283)) for t in range(7)],oro,44,rx=.10,ry=.08)
        for i in range(n):
            a=i/n*2*pi; X,Y,Z=.5+math.cos(a)*rr,11+math.sin(a)*rr,z+zz+.10*math.sin(a)*rr-.08*math.cos(a)*rr
            if r.random()<.72: flame((X,Y,Z+.26),.8,'#c79aff',11,24)
            lathe((X,Y,Z-.22),[(.01,-.22),(.05,-.12),(.01,0)],emis('cris','#d8c8ff',2.0),6)
    for s in(-1,1): aim(light((s*8,8,FL+12),'#b48aff',4200,.3,'SPOT',spot=.8,blend=.7),(s*2,17,FL)); 
    rubble(yes,40,11,9,13,(.06,.35),seed=4); light((0,14,FL+7),'#a070ff',900,3)
# ============ 6 claro de la luna rota
def lobo():
    world('#0c1626',.5,'#2a3a55'); tie=mat('tierra','#0e100c','#2c2a1c',2,(.85,1),0,.8); cor=mat('corteza','#0c0a09','#2e2620',3,(.8,1),0,1.,stretch=(3,3,.6)); pied=mat('menhir','#2a3036','#6d7680',1.6,(.7,.95),0,.8); mus=mat('musgo','#12200f','#3a4a22',5,(.9,1),0,.8); hoj=mat('hoja','#2a1a0c','#6a4018',5,(.8,1),0,.3); lap=mat('lapida','#2c3034','#585e60',2.2,(.7,.95),0,.7)
    plane((0,16,FL),40,34,tie,140,1.2,7,.14)
    mo=bpy.data.materials.new('lunaM'); mo.use_nodes=True; N,L=mo.node_tree.nodes,mo.node_tree.links; N.clear(); e=N.new('ShaderNodeEmission'); o=N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0],o.inputs[0]); g=N.new('ShaderNodeNewGeometry'); n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=.22; n1.inputs['Detail'].default_value=8; L.new(g.outputs['Position'],n1.inputs[0]); rp=N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.36; rp.color_ramp.elements[0].color=hx('#8f98a8'); rp.color_ramp.elements[1].position=.62; rp.color_ramp.elements[1].color=hx('#fff6df'); L.new(n1.outputs[0],rp.inputs[0]); L.new(rp.outputs[0],e.inputs[0]); e.inputs[1].default_value=3.4
    sph((4.5,70,24),7.5,mo,48)
    # nubes finas delante
    aim(light((9,40,26),'#a9c4ff',5.5,.02,'SUN'),(0,4,0))
    r=random.Random(12)
    def tree(x,y,h,seed,lean=.1):
        q=random.Random(seed); 
        def br(p,d,l,rad,dep):
            pts=[Vector(p)]; dd=Vector(d).normalized()
            for i in range(5): dd=(dd+Vector((q.uniform(-.22,.22),q.uniform(-.22,.22),q.uniform(-.06,.16)))).normalized(); pts.append(pts[-1]+dd*l/5)
            tube(pts,rad,cor,8 if dep<2 else 5,rad*.55)
            if dep<4:
                for k in range(3 if dep else 5): i=q.randint(2,5); a=q.uniform(0,6.28); nd=(dd*.55+Vector((math.cos(a),math.sin(a),q.uniform(.0,.7)))*.75).normalized(); br(pts[i],nd,l*q.uniform(.5,.72),rad*.5*q.uniform(.8,1.1),dep+1)
        br((x,y,FL-.3),(q.uniform(-lean,lean),q.uniform(-lean,lean),1),h,h*.052,0)
        for k in range(6): a=k/6*6.28+q.random(); tube([(x,y,FL+.5),(x+math.cos(a)*.6,y+math.sin(a)*.6,FL+.12),(x+math.cos(a)*1.5,y+math.sin(a)*1.5,FL-.15)],h*.030,cor,7,.03)
    i=0
    for x,y,h in ((-7.4,5,7.5),(7.8,6.5,8),(-9.5,11,8.5),(9.8,13,9),(-6.4,17,8),(-13,7,9),(13.5,8,9),(-12.5,18,10),(13,20,10),(-3.6,24,9),(11,27,10),(-9,27,10),(-17,14,11),(17,15,11),(0.5,30,9),(-14,30,11),(16,29,11)): tree(x,y,h,40+i); i+=1
    # circulo de piedras con runas
    run=emis('runa','#6fc4ff',10)
    for k in range(9):
        a=.35+k/8*(pi-.70); x,y=math.cos(a)*9.0,3.5+math.sin(a)*12.5; h=r.uniform(1.6,2.7); o=box((x,y,FL+h*.8),(.62,.38,h),pied,a+pi/2+r.uniform(-.2,.2),r.uniform(-.1,.1),r.uniform(-.08,.08),bev=.16)
        for j in range(4): zz=FL+h*.6+j*.42; d=Vector((-math.cos(a),-math.sin(a)*1.0,0)).normalized(); p=Vector((x,y,zz))+d*.42; t=Vector((-d.y,d.x,0)); tube([p-t*.14+Vector((0,0,-.12)),p+Vector((0,0,.12)),p+t*.14+Vector((0,0,-.12 if j%2 else .12))],.022,run,5)
        if k%2==0: light((x*.88,3.5+(y-3.5)*.88,FL+1.4),'#5ab0ff',38,.3)
    for k in range(22): # lapidas torcidas
        x=r.choice((-1,1))*r.uniform(4.8,12); y=r.uniform(3,20); box((x,y,FL+.55),(.38,.10,.62),lap,r.uniform(-.4,.4),r.uniform(-.2,.2),r.uniform(-.2,.2),bev=.08)
    r2=random.Random(2)
    for k in range(900): x=r2.uniform(-14,14); y=r2.uniform(1,24); box((x,y,FL+.05+r2.random()*.06),(.07,.05,.004),hoj,r2.uniform(0,3),r2.uniform(-.5,.5),r2.uniform(-.5,.5),bev=0) if not(abs(x)<3.6 and y<4.4) else None
    for k in range(240): # pasto
        x=r2.choice((-1,1))*r2.uniform(3.8,14); y=r2.uniform(1,22); v=[];f=[]
        for j in range(9): a=r2.uniform(0,6.28); h=r2.uniform(.25,.7); b=len(v); w=.018; v+=[(x+math.cos(a)*.05-w,y+math.sin(a)*.05,FL),(x+math.cos(a)*.05+w,y+math.sin(a)*.05,FL),(x+math.cos(a)*(.12+h*.35),y+math.sin(a)*(.12+h*.35),FL+h)]; f.append((b,b+1,b+2))
        mesh('pasto',v,f,mus)
    for x,y in((-5.2,1.5),(5.2,1.5),(-5.2,8.5),(5.2,8.5)): # antorchas
        tube([(x,y,FL),(x*1.02,y,FL+2.1)],.07,cor,8); lathe((x*1.02,y,FL+2.1),[(.07,0),(.17,.22),(.19,.34),(.12,.32)],pied,12); [flame((x*1.02+r2.uniform(-.06,.06),y+r2.uniform(-.06,.06),FL+2.5),1.5,'#ff8a34',45,20) for _ in range(3)]
    aim(light((3,30,14),'#9ab8ff',5200,1,'AREA',size=12),(0,6,FL)); light((0,12,FL+6),'#4a6aa0',160,5)
# ============ 7 cementerio del puente viejo
def tizon():
    world('#0b1a1c',.55,'#1d3a3a'); r=random.Random(31)
    tie=mat('tierra','#0d0f0b','#2b2a1d',2,(.85,1),0,.8); cam=mat('camino','#1d1711','#4a3b2a',2.4,(.8,1),0,.7,stretch=(1,.4,1)); cor=mat('corteza','#0a0908','#2b231c',3,(.8,1),0,1.,stretch=(3,3,.6)); lap=mat('lapida','#2f3534','#6d746c',2.0,(.7,.95),0,.8); lap2=mat('lapida2','#23292a','#4f5852',2.6,(.7,.95),0,.8); mus=mat('musgo','#121c0f','#3c4522',5,(.9,1),0,.8)
    mad=mat('tablon','#1c140d','#5a4330',2.6,(.65,.95),0,.7,stretch=(6,6,.5)); mad2=mat('viga','#130d08','#3f2d1f',2.2,(.6,.9),0,.6,stretch=(.6,6,6)); tej=mat('teja','#14110e','#3b332a',4,(.7,.95),0,.8,stretch=(5,1,5)); hie=mat('hierro','#0c0d0e','#33291f',6,(.4,.75),.8,.4); hoj=mat('hoja','#4a2308','#a35518',5,(.7,.95),0,.3); hoj2=mat('hoja2','#2a160a','#6d3a14',5,(.8,1),0,.3); cal=mat('cascara','#7a3208','#d9761c',1.8,(.28,.55),0,.25); cal2=mat('cascara2','#4a1e08','#a8541a',1.8,(.4,.7),0,.3); rab=mat('rabo','#1d180e','#5a4b2a',6,(.7,.9),0,.6); agu=mat('agua','#05090a','#0a1414',.6,(.03,.10),0,.12)
    # terreno: baja hacia el arroyo que cruza al fondo
    from mathutils import noise as ns
    def suelo(x,y): return FL+.30*ns.fractal(Vector((x*.16+7,y*.16,3)),1,2,5)*min(1,max(0,(abs(x)-2.2)/3)+max(0,(y-5)/6))-1.8*math.exp(-((y-15.4-.08*x)/1.7)**2)+max(0,y-22)*.03
    n=150; v=[];f=[]
    for j in range(n):
        for i in range(n): x=(i/(n-1)-.5)*70; y=-4+(j/(n-1))**1.35*58; v.append((x,y,suelo(x,y)))
    for j in range(n-1):
        for i in range(n-1): a=j*n+i; f.append((a,a+1,a+n+1,a+n))
    mesh('piso',v,f,tie,True); plane((0,18,FL-1.05),40,5,agu,2)
    # camino de tierra hacia el puente
    cx=lambda y:-4.0*min(1,max(0,(y-3)/6.4))**1.2; v=[];f=[]
    for k in range(40):
        y=3+k*.27; w=1.25+.18*math.sin(k*.9); 
        for q in range(7): u=q/6*2-1; x=cx(y)+u*w; v.append((x,y,suelo(x,y)+.035*(1-u*u)+.012))
    for k in range(39):
        for q in range(6): a=k*7+q; f.append((a,a+1,a+8,a+7))
    mesh('cam',v,f,cam,True)
    # cielo: luna de cosecha baja, con halo y nubes
    def cielo():
        m=bpy.data.materials.new('cielo'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); g=N.new('ShaderNodeNewGeometry'); d=N.new('ShaderNodeVectorMath'); d.operation='DISTANCE'; d.inputs[1].default_value=(11,92,21); L.new(g.outputs['Position'],d.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=0; mr.inputs[2].default_value=62; L.new(d.outputs['Value'],mr.inputs[0]); rp=N.new('ShaderNodeValToRGB'); c=rp.color_ramp; c.elements[0].color=hx('#f0a050'); c.elements[1].color=hx('#0c2022'); 
        for p_,q_ in((.16,'#c06a2c'),(.34,'#5a4430'),(.60,'#1f3836')): e=c.elements.new(p_); e.color=hx(q_)
        L.new(mr.outputs[0],rp.inputs[0]); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.030,.03,.115); L.new(g.outputs['Position'],mp.inputs['Vector']); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.60; L.new(mp.outputs[0],no.inputs['Vector']); m2=N.new('ShaderNodeMapRange'); m2.inputs[1].default_value=.40; m2.inputs[2].default_value=.64; m2.inputs[3].default_value=1.15; m2.inputs[4].default_value=.28; L.new(no.outputs[0],m2.inputs[0]); e=N.new('ShaderNodeEmission'); L.new(rp.outputs[0],e.inputs[0]); L.new(m2.outputs[0],e.inputs[1]); o=N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0],o.inputs[0]); return m
    mesh('fondo',[(-150,95,-20),(150,95,-20),(150,95,95),(-150,95,95)],[(0,1,2,3)],cielo())
    lu=bpy.data.materials.new('lunaN'); lu.use_nodes=True; N,L=lu.node_tree.nodes,lu.node_tree.links; N.clear(); e=N.new('ShaderNodeEmission'); o=N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0],o.inputs[0]); g=N.new('ShaderNodeNewGeometry'); n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=.17; n1.inputs['Detail'].default_value=8; L.new(g.outputs['Position'],n1.inputs[0]); rp=N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.36; rp.color_ramp.elements[0].color=hx('#d9853c'); rp.color_ramp.elements[1].position=.62; rp.color_ramp.elements[1].color=hx('#ffd9a0'); L.new(n1.outputs[0],rp.inputs[0]); L.new(rp.outputs[0],e.inputs[0]); e.inputs[1].default_value=2.3
    sph((11,88,21),8.2,lu,56)
    aim(light((10,40,22),'#ffb070',3.2,.03,'SUN'),(0,4,0)); aim(light((-14,-6,16),'#86cfc8',2.0,.25,'SUN'),(0,9,0))
    # ---- puente techado
    PB=Vector((-4.0,9.4,FL+.05)); rz=.40; ca,sa=math.cos(rz),math.sin(rz); W=lambda x,y,z:(PB.x+x*ca-y*sa,PB.y+x*sa+y*ca,PB.z+z)
    def B(x,y,z,hx_,hy,hz,m,rx=0,ry=0,bev=.015): return box(W(x,y,z),(hx_,hy,hz),m,rz,rx,ry,bev)
    LB=10.5; AN=1.85; AL=3.35
    for k in range(34): B(r.uniform(-.03,.03),.1+k*.31,0,AN+.18,.145,.055,mad2,r.uniform(-.02,.02),r.uniform(-.012,.012))      # piso
    for s in(-1,1):
        B(s*(AN+.05),LB/2,-.18,.14,LB/2,.16,mad2)
        for k in range(38): # tablas de los costados, con huecos
            if r.random()<.10: continue
            h=AL/2*r.uniform(.94,1.02); B(s*(AN+.08),.15+k*.275,AL/2+r.uniform(-.05,.05),.03,.125,h,mad,r.uniform(-.015,.015),r.uniform(-.02,.02))
        for y in (0,2.6,5.2,7.8,10.4): B(s*(AN-.02),y,AL/2,.10,.11,AL/2+.05,mad2)
        for y in (.0,2.6,5.2,7.8): tube([W(s*(AN-.10),y+.1,.25),W(s*(AN-.10),y+2.5,AL-.2)],.07,mad2,6); tube([W(s*(AN-.12),y+2.5,.25),W(s*(AN-.12),y+.1,AL-.2)],.07,mad2,6)
        # techo a dos aguas
        an=.66; L_=(AN+.55)/math.cos(an)
        for k in range(30): B(s*(AN+.45)/2,-.28+k*.37,AL+.02+(AN+.45)/2*math.tan(an)+.05*r.random(),L_/2+.02,.20,.035,tej,0,s*an+r.uniform(-.02,.02),.01)
        tube([W(s*(AN+.10),-.02,AL),W(0,-.02,AL+(AN+.10)*math.tan(an))],.10,mad2,6)
        for y in (0,5.2): tube([W(s*(AN-.05),y,AL-1.0),W(s*(AN-.95),y,AL-.03)],.075,mad2,6)
    B(0,0,AL,AN+.12,.12,.12,mad2); B(0,5.2,AL,AN+.1,.1,.1,mad2)
    for k in range(-6,7): # frontis de tablas
        x=k*.29; h=max(.05,(AN+.08-abs(x))*math.tan(.66)); B(x,-.03,AL+.10+h/2,.135,.028,h/2,mad,0,r.uniform(-.02,.02)) if r.random()>.06 else None
    # farol colgado en la entrada y otro al fondo
    amb=emis('ambar','#ff9a34',8)
    def farolito(p,s=1.,e=90):
        x,y,z=p; tube([(x,y,z+.62*s),(x,y,z+.26*s)],.012*s,hie,5); lathe((x,y,z),[(.10*s,-.20*s),(.12*s,-.17*s),(.12*s,-.15*s)],hie,8); lathe((x,y,z),[(.085*s,-.14*s),(.085*s,.13*s)],amb,8); lathe((x,y,z),[(.13*s,.13*s),(.13*s,.16*s),(.03*s,.28*s)],hie,8)
        for k in range(4): a=k*pi/2+.78; tube([(x+math.cos(a)*.105*s,y+math.sin(a)*.105*s,z-.16*s),(x+math.cos(a)*.105*s,y+math.sin(a)*.105*s,z+.15*s)],.009*s,hie,4)
        light((x,y-.05,z),'#ff9c40',e,.10*s)
    farolito(W(0,-.05,AL-.72),1.25,130); farolito(W(0,3.2,AL-.70),1.1,300); farolito(W(0,6.6,AL-.70),1.1,300); farolito(W(-.1,9.8,AL-.8),1.,220); light(W(0,1.6,1.4),'#ff8a34',90,.5); light(W(AN+1.6,4.5,2.2),'#ffb070',70,.8)
    # barandal de llegada
    for s in(-1,1):
        P=[W(s*(AN+.2),-.1,1.0),W(s*(AN+.55),-1.4,.95),W(s*(AN+1.1),-2.9,.85)]; tube(P,.055,mad2,6); tube([Vector(p)-Vector((0,0,.42)) for p in P],.045,mad2,6)
        for p in P: tube([(p[0],p[1],FL-.3),(p[0],p[1],p[2]+.08)],.07,mad2,7)
    # ---- arboles secos
    def tree(x,y,h,seed,lean=.12,g=.052):
        q=random.Random(seed)
        def br(p,d,l,rad,dep):
            pts=[Vector(p)]; dd=Vector(d).normalized()
            for i in range(6): dd=(dd+Vector((q.uniform(-.30,.30),q.uniform(-.30,.30),q.uniform(-.14,.16)))).normalized(); pts.append(pts[-1]+dd*l/6)
            tube(pts,rad,cor,8 if dep<2 else 5,rad*.52)
            if dep<4:
                for k in range(3 if dep else 6): i=q.randint(2,6); a=q.uniform(0,6.28); nd=(dd*.50+Vector((math.cos(a),math.sin(a),q.uniform(-.15,.6)))*.80).normalized(); br(pts[i],nd,l*q.uniform(.48,.74),rad*.5*q.uniform(.8,1.1),dep+1)
        z=suelo(x,y); br((x,y,z-.3),(q.uniform(-lean,lean),q.uniform(-lean,lean),1),h,h*g,0)
        for k in range(6): a=k/6*6.28+q.random(); tube([(x,y,z+.5),(x+math.cos(a)*.6,y+math.sin(a)*.6,z+.10),(x+math.cos(a)*1.6,y+math.sin(a)*1.6,z-.18)],h*.030,cor,7,.03)
    tree(8.6,8.4,6.4,71,.25,.075)
    for i,(x,y,h) in enumerate(((-9.6,7.0,6.8),(-13,12,8),(13.2,13.5,8.5),(6.2,24,8),(1.2,27,9),(-1.8,30,10),(-14,24,9),(15,24,10),(10.5,31,11),(-9,33,11),(18,9,9),(-18,8,9),(4.6,34,12))): tree(x,y,h,140+i,.14)
    # ---- tumbas
    def lapida(x,y,k,h,w,rzz,rx,ry):
        z=suelo(x,y)-.05; m=lap if r.random()<.6 else lap2; prof=.11
        if k<2: # redonda o de pico
            n=12; P=[(-w,0),(w,0),(w,h)]+([(w*math.cos(a/n*pi),h+w*(1. if k==0 else 1.25)*(math.sin(a/n*pi) if k==0 else (1-abs(1-2*a/n))**.72)) for a in range(1,n)])+[(-w,h)]; K_=len(P); v=[(p[0],-prof,p[1]) for p in P]+[(p[0],prof,p[1]) for p in P]; f=[tuple(range(K_)),tuple(range(2*K_-1,K_-1,-1))]+[(i,i+K_,(i+1)%K_+K_,(i+1)%K_) for i in range(K_)]; o=mesh('lap',v,f,m); o.location=(x,y,z); o.rotation_euler=(rx,ry,rzz); b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=2
            for j in range(3): c=Vector((r.uniform(-.05,.05),-prof-.012,h*(.92-.2*j))); q=box((0,0,0),(w*r.uniform(.45,.68),.012,.022),lap2 if m is lap else lap,0,0,0,0); q.matrix_world=Matrix.Translation((x,y,z))@o.rotation_euler.to_matrix().to_4x4()@Matrix.Translation(c)
        elif k==2: # obelisco
            box((x,y,z+.18),(w*1.25,w*1.25,.20),m,rzz,rx,ry,.04); lathe((x,y,z+.35),[(w*.95,0),(w*.62,h*1.9),(.01,h*2.15)],m,4,False,rx,ry,rzz)
        else: box((x,y,z+h*.42),(w*.95,.12,h*.55),m,rzz,rx,ry,.06)
    pos=[]
    def libre(x,y): return not(abs(x-cx(y))<1.9 and y<14) and not(abs(x)<4.2 and y<4.9) and not(-11<x<-1.2 and y>8.2) and not(1.5<x<4.8 and 5.2<y<9.0) and 0<y and not(13.4<y-.08*x<17.6)
    for k in range(400):
        x=r.uniform(-15,15); y=r.uniform(2.0,13.2) if r.random()<.78 else r.uniform(18.5,29)
        if not libre(x,y) or any((x-a)**2+(y-b)**2<1.3 for a,b in pos): continue
        pos.append((x,y)); lapida(x,y,r.choice((0,0,0,1,1,2,3)),r.uniform(.55,1.05),r.uniform(.30,.46),r.uniform(-.35,.35),r.uniform(-.20,.16),r.uniform(-.18,.18))
        if len(pos)>74: break
    for x,y,k,h,w,a in((1.15,7.9,0,1.0,.46,.12),(4.95,7.6,1,1.10,.48,-.18),(2.2,9.9,2,1.1,.44,.2),(5.6,10.4,0,.95,.44,-.2),(.45,11.2,1,1.05,.46,.05),(3.9,10.9,0,.85,.42,.1),(-.7,10.3,3,.9,.44,.1)): lapida(x,y,k,h,w,a,-.07,.06*(1 if x<3 else -1))
    # mausoleo a la derecha del fondo
    mx,my=11.6,17.0-4.2; box((mx,my,FL+1.6),(1.9,1.6,1.7),lap2,-.35,bev=.06); box((mx,my,FL+3.4),(2.15,1.85,.16),lap,-.35); arch((mx-.55,my-1.62,FL+1.6),.62,.9,.22,.12,lap,True,rz=-.35,leg=1.6); box((mx-.55,my-1.55,FL+1.3),(.58,.08,1.3),hie,-.35)
    for s in(-1,1): tube([(mx+s*2.0*math.cos(-.35)+.55*0,my+s*2.0*math.sin(-.35)-1.2,FL+3.55),(mx-.2,my-1.6,FL+4.6)],.12,lap,6)
    # reja de hierro con picos, vencida
    def reja(x0,y0,x1,y1,nb,cae=0):
        for i in range(nb+1):
            t=i/nb; x=x0+(x1-x0)*t; y=y0+(y1-y0)*t; z=suelo(x,y); li=cae*math.sin(t*pi)*.5; h=1.25 if i%6 else 1.6; tube([(x,y,z-.1),(x+li*.4,y-li,z+h)],.020 if i%6 else .045,hie,5); lathe((x+li*.4,y-li,z+h),[(.045,0),(.06,.05),(.001,.20)],hie,5)
        for hh in(.28,1.02): tube([(x0+(x1-x0)*t/12+cae*math.sin(t/12*pi)*.5*.4*hh,y0+(y1-y0)*t/12-cae*math.sin(t/12*pi)*.5*hh,suelo(x0+(x1-x0)*t/12,y0+(y1-y0)*t/12)+hh) for t in range(13)],.022,hie,5)
    reja(5.0,14.2,14,12.0,34,.35); reja(-7.2,11.2,-15,8.0,30,-.3); reja(.2,12.6,3.2,12.9,14,.5)
    # ---- calabazas
    br_=emis('brasaC','#ff7a1c',9.); br2=emis('brasaD','#ffb347',16.)
    def calabaza(x,y,s,rzz=0,luz=0,z=None,cara=0,tilt=0):
        q=random.Random(int(x*97+y*31+s*1000)); NG=q.choice((8,9,10)); ch=q.uniform(.68,.86); nt,nv=60,18; v=[];f=[]
        def P(th,u,k=1.): g=1-.13*(1-abs(math.cos(NG*th/2))**.6)*math.sin(u)**.7; rr=s*g*math.sin(u)**.86*k; return (rr*math.sin(th),-rr*math.cos(th),s*ch*(math.cos(u)-.20*math.exp(-(math.sin(u)/.30)**2)*(1 if math.cos(u)>0 else -1))*k)
        for j in range(nv+1):
            for i in range(nt): v.append(P(i/nt*2*pi,.02+(pi-.04)*j/nv))
        for j in range(nv):
            for i in range(nt): a=j*nt+i;b=j*nt+(i+1)%nt; f.append((a,a+nt,b+nt,b))
        z=suelo(x,y)+s*ch*.86 if z is None else z+s*ch*.86; M=Matrix.Translation((x,y,z))@Matrix.Rotation(rzz,4,'Z')@Matrix.Rotation(tilt,4,'X')
        o=mesh('cal',v,f,cal if q.random()<.62 else cal2,True); o.matrix_world=M
        t=tube([(0,0,s*ch*.72),(.03*s,.02*s,s*ch*1.0),(.12*s,.05*s,s*ch*1.22),(.26*s,.02*s,s*ch*1.30)],.12*s,rab,6,.06*s); t.matrix_world=M
        if luz:
            def poli(L_,m): vv=[P(a,pi/2-b,1.012) for a,b in L_]; c=P(sum(a for a,b in L_)/len(L_),pi/2-sum(b for a,b in L_)/len(L_),1.015); vv.append(c); K_=len(L_); o=mesh('car',vv,[(i,(i+1)%K_,K_) for i in range(K_)],m); o.matrix_world=M
            for sg in(-1,1): poli([(sg*.18,.12),(sg*.62,.18),(sg*.58,.46),(sg*.30,.30)] if cara%2==0 else [(sg*.16,.14),(sg*.52,.10),(sg*.44,.40)],br2)
            zz=[]; K_=9
            for i in range(K_): a=-.78+1.56*i/(K_-1); zz.append((a,-.16+.26*(a/.78)**2-(.12 if i%2 else 0)))
            for i in reversed(range(K_)): a=-.78+1.56*i/(K_-1); zz.append((a,-.42+.42*(a/.78)**2+(.10 if i%2 else 0)-.02))
            for i in range(K_-1): A,B_,C,D=zz[i],zz[i+1],zz[2*K_-2-i],zz[2*K_-1-i]; poli([A,B_,C,D],br_)
            d=M@Vector((0,-s*1.35,.1*s)); light(d,'#ff7a22',luz*s*s*60,.08)
    lit=[(-2.55,5.6,.42,.30,1,0),(1.55,5.7,.44,-.18,1,1),(4.5,6.3,.42,-.45,1,0),(-5.4,5.4,.50,.55,1,1),(-1.55,9.4,.40,.05,1,0),(.35,8.7,.38,-.05,1,1),(-7.4,8.8,.48,.6,1,0),(7.3,6.1,.52,-.65,1,1),(-1.75,8.9,.44,.18,1,0),(3.1,10.2,.40,-.15,1,1),(9.8,10.0,.46,-.6,1,0),(-10.2,11.6,.5,.6,1,1),(5.6,12.6,.38,-.3,1,0),(-6.6,3.6,.46,.9,1,0),(6.2,3.4,.44,-.95,1,1)]
    for x,y,s,a,l,k in lit: calabaza(x,y,s,a+r.uniform(-.1,.1),l,None,k,r.uniform(-.08,.05))
    for k in range(70):
        x=r.choice((-1,1))*r.uniform(1.6,12); y=r.uniform(4.9,14.5)
        if abs(x-cx(y))<1.15 or (abs(x)<4.2 and y<4.9) or (-10<x<-1.6 and y>8.6) or (1.9<x<4.3 and 5.6<y<8.6): continue
        calabaza(x,y,r.uniform(.16,.42),r.uniform(0,6.28),0,None,0,r.choice((0,0,0,1.2,-1.3)))
    # ---- hojas, pasto y niebla la pone compone.py
    r2=random.Random(5)
    for k in range(1500):
        x=r2.uniform(-13,13); y=r2.uniform(1,16)
        if abs(x)<3.6 and y<4.4: continue
        box((x,y,suelo(x,y)+.03+r2.random()*.05),(.075,.055,.004),hoj if r2.random()<.55 else hoj2,r2.uniform(0,3),r2.uniform(-.6,.6),r2.uniform(-.6,.6),bev=0)
    for k in range(420):
        x=r2.uniform(-14,14); y=r2.uniform(1,24); 
        if abs(x-cx(y))<1.3 or (abs(x)<3.8 and y<4.6) or (-9<x<-1.6 and y>8.9): continue
        z=suelo(x,y); v=[];f=[]
        for j in range(9): a=r2.uniform(0,6.28); h=r2.uniform(.22,.62); b=len(v); w=.017; v+=[(x+math.cos(a)*.05-w,y+math.sin(a)*.05,z),(x+math.cos(a)*.05+w,y+math.sin(a)*.05,z),(x+math.cos(a)*(.12+h*.45),y+math.sin(a)*(.12+h*.45),z+h)]; f.append((b,b+1,b+2))
        mesh('pasto',v,f,mus)
    for x,y in((-5.3,1.7),(5.3,1.7)): # postes con farol junto al ring
        tube([(x,y,FL),(x,y,FL+2.9)],.075,mad2,7); tube([(x,y,FL+2.75),(x*.90,y,FL+2.95)],.045,mad2,6); farolito((x*.90,y,FL+2.30),1.3,110)
    aim(light((9,34,12),'#ffae66',3600,1,'AREA',size=12),(0,6,FL)); light((0,12,FL+5),'#3f8a86',150,5); light((3.6,6.4,FL+4.2),'#ffb070',60,1.)
ALL=dict(tizon=tizon,momia=momia,galvano=galvano,farol=farol,vesperia=vesperia,umbra=umbra,lobo=lobo)
FOG=dict(tizon=('#2f5a58',.036,8),momia=('#5a3a1c',.030,10),galvano=('#2a3a52',.030,9),farol=('#0a4650',.075,6),vesperia=('#3a1626',.026,10),umbra=('#2a1c46',.030,10),lobo=('#33475f',.036,10))
EXP=dict(tizon=1.75,momia=1.25,galvano=1.0,farol=2.1,vesperia=1.7,umbra=1.5,lobo=1.45)
def render(n,mode,out,scale=1.,spp=64):
    s=reset(); ALL[n](); cd=bpy.data.cameras.new('C'); co=bpy.data.objects.new('C',cd); bpy.context.collection.objects.link(co); s.camera=co; cd.type='PANO'
    try: cd.panorama_type='EQUIRECTANGULAR'
    except Exception: cd.cycles.panorama_type='EQUIRECTANGULAR'
    q=cd if hasattr(cd,'latitude_min') else cd.cycles
    d=math.radians
    if mode=='plate': q.latitude_min,q.latitude_max,q.longitude_min,q.longitude_max=d(-30),d(42),d(-70),d(70); W,H=2240,1152; co.location=(0,-2.4,1.9)
    else: q.latitude_min,q.latitude_max,q.longitude_min,q.longitude_max=d(-90),d(90),d(-180),d(180); W,H=512,256; co.location=(0,.3,1.6)
    co.rotation_euler=(pi/2,0,0); s.render.resolution_x=int(W*scale); s.render.resolution_y=int(H*scale); s.render.resolution_percentage=100; s.cycles.samples=spp; s.view_settings.exposure=EXP[n]
    # niebla por profundidad en el sombreador del mundo no: se compone despues con la pasada Z
    s.view_layers[0].use_pass_z=True; s.render.image_settings.file_format='OPEN_EXR_MULTILAYER' if False else 'PNG'; s.render.film_transparent=False; s.render.filepath=out; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','2')); 
    # pasada de profundidad en un segundo render barato con material de emision por distancia
    bpy.ops.render.render(write_still=True)
    if mode=='plate':
        m=bpy.data.materials.new('Z'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); cn=N.new('ShaderNodeCameraData'); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=0; mr.inputs[2].default_value=80; e=N.new('ShaderNodeEmission'); o=N.new('ShaderNodeOutputMaterial'); pw=N.new('ShaderNodeMath'); pw.operation='SQRT'; L.new(cn.outputs['View Distance'],mr.inputs[0]); L.new(mr.outputs[0],pw.inputs[0]); L.new(pw.outputs[0],e.inputs[0]); L.new(e.outputs[0],o.inputs[0]); s.view_layers[0].material_override=m; s.world.node_tree.nodes['Background'].inputs[1].default_value=0; s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.view_settings.exposure=0; s.cycles.samples=4; s.cycles.use_denoising=False; s.render.filepath=out.replace('.png','_z.png'); bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    import time
    for n in sys.argv[2].split(','):
        for md in sys.argv[3].split(','):
            t=time.time(); render(n,md,f'{ARENAS}{n}_{md}{sys.argv[1]}.png',float(sys.argv[4]),int(sys.argv[5])); print(n,md,round(time.time()-t,1),flush=True)
