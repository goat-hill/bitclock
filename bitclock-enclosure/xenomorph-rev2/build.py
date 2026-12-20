"""Dimensions in mm. Assembly axes are X right, Y up and Z toward viewer."""
from pathlib import Path
import manifold3d as md, numpy as np,trimesh as tm,json
from math import *
M=md.Manifold
H=M.batch_hull
def union(*parts): return M.batch_boolean(parts,md.OpType.Add)
def box(p,d):return M.cube(d,True).translate(p)
def disk(x,y,r,a,b):return M.cylinder(b-a,r,-1,64).translate((x,y,a))
def plate(w,h,r,a,b,y=0):return H([disk(i*(w/2-r),y+j*(h/2-r),r,a,b) for i in [-1,1] for j in [-1,1]])
def loft(rows,cap=True):
 v=np.asarray(rows,dtype='f')
 n,k,_=v.shape;f=[]
 for i in range(n-int(cap)):
  for j in range(k):
   l=i*k+j;r=i*k+(j+1)%k
   f.extend([(l,r,r+k),(l,r+k,l+k)])
 if cap:
  for j in range(1,k-1):f.extend([(0,j+1,j),(-k,j-k,j+1-k)])
 t=tm.Trimesh(v.reshape(-1,3),np.array(f)%(n*k),process=False)
 if t.volume<0:t.invert()
 m=M(md.Mesh(t.vertices.astype('f'),t.faces.astype('uint32')))
 assert m.status()==md.Error.NoError,m.status()
 return m
def spline(points,n=7,closed=False):
 p=np.asarray(points,float)
 for j in range(len(p)-int(not closed)):
  a,b,c,d=[p[i%len(p) if closed else min(max(i,0),len(p)-1)] for i in range(j-1,j+3)]
  for t in np.arange(n)/n:yield b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))
 if not closed:yield p[-1]
def ellipse(x,y,u,v,a=0,n=64,power=1):
 t=np.arange(n)*tau/n
 fn=lambda x:np.sign(x)*abs(x)**power
 q=np.array([fn(np.cos(t))*u,fn(np.sin(t))*v]).T
 return q@np.array([[cos(a),sin(a)],[-sin(a),cos(a)]])+[x,y]
def row(q,z):return np.column_stack((q,np.full(len(q),z)))
def shape(q,a,b):return loft([row(q,a),row(q,b)])
def cone(x,y,r,R,a,b):return M.cylinder(b-a,r,R,64).translate((x,y,a))
def hole(x,y,r,R,angle,low,high,lip=.95,power=.91):
 # radius compensation, let the bed edge grow gradually
 return loft([row(ellipse(x,y,r+d,R+d,radians(angle),40,power),z) for d,z in [(lip,low-1),(.85*lip,low),(.2*lip,low+.7*lip),(0,low+1.35*lip),(0,high-1.35*lip),(.2*lip,high-.7*lip),(.85*lip,high),(lip,high+1)]])
# New direct pocket. Corner lands taken from the seating planes only.
def pocket(g):
 g-=box((0,1.5,-10),(78.6,48.6,20.8))
 # stock plane behind display at +0.4; screen cut flares out to bed
 g-=H([plate(57.25,37.1,2,-1,1.1),plate(62.45,42.3,4.6,3.7,4.4)])
 # relief for lower edge, air passage and ribbon
 g-=box((0,-25,-9),(66,5,18.8))
 # bore for the rear plate & PCB guides. Retain corner rails outside the board
 g-=plate(86.5,60,4,-22,-2.1,1.5)
 g-=plate(84.5,57.6,3,-4,.4,1.5)
 # 2 pairs shallow sockets for compliant catches on cover. back entry, no screws
 for s in [-1,1]:
  for y in (-14,14):
   g-=H([box((s*43.3,y,-8.7),(1.35,12,3.2)),box((s*43.1,y,-11.05),(.22,12,.1))])
   g-=H([box((s*43.15,y,-15.5), (1.7,12,4)),box((s*43.15,y,-12.6), (.2,12,.3))])
   g-=disk(42.3*s,y,3.48,-19,-11.8)
 return g
def retainer():
 # Back on the bed. Split near each latch for in-plane compliance.
 g=plate(85.9,59.4,4,-13.8,-11.846,1.5)
 g-=plate(12.2,6.3,2.6,-15,-10)
 # sensor vents
 for x in [-24,-20,-16]:
  g-=plate(2.25,12,1.1,-15,-10,22.5).translate((x,0,0))
 for x in range(-26,27,4):g-=plate(2.15,6,1,-15,-10,-23).translate((x,0,0))
 for x1,x2,y1,y2 in [(34.25,39.25,11,24.25),(-14,39.25,19.25,24.25),(-39.25,-34.25,-24.25,.75),(-39.25,-27.25,-24.25,-19.25),(27.25,39.25,-24.25,-19.25),(34.25,39.25,-24.25,-9)]:
  g+=box(((x1+x2)/2,(y1+y2)/2,-7.975),(x2-x1,y2-y1,8.05))
 # side guides keep 78.50 width, end stops keep 48.50 height
 for s in [-1,1]:
  for t in [-1,1]:
   g+=box((s*39.85,t*16,-5.85),(1.2,13,12.3))
   g+=box((s*32,t*25.35,-5.85),(10,2.2,12.3))
   # open-ended in-plane leaf, bump at unsupported end
   g-=box((s*42.15,t*11.7,-12.7),(3.1,17.8,3.5))
   beam=box((s*42.05,t*9.8,-10.53),(1.8,16.6,6.54))
   beam+=disk(s*41.65,t*2.6,1.25,-13.8,-7.26)
   nose=H([box((s*42.65,t*14,-9.27),(.6,6,3.94)),box((s*43.46,t*14,-9.28),(.8,5,1.94))])
   g+=beam+nose
 return g
def lens():
 return loft([row(ellipse(0,1.5,u,v,0,180,.81),z) for z,u,v in [(-13.8,64.5,38),(-12,66,39.6),(-9,67.3,41),(-6,67.5,41.3),(-3,66.6,40.9),(-1,65.2,40.1),(1,63.2,38.3),(3.8,60,35.4)]])
def xenomorph():
 # closed mantle. Convex relief on both faces, front resting on bed.
 side=[(0,62),(24,59),(47,50),(64,35),(75,16),(79,-4),(80,-25),(84,-48),(89,-68),(84,-70),(78,-62),(65,-47),(50,-39),(27,-37),(0,-36)]
 q=np.array(list(spline(side+[(-x,y) for x,y in side[-2:0:-1]],9,True)))[::-1]
 C=md.CrossSection
 body=C([q])
 # chamfered perimeter by normal displacement
 tangent=np.roll(q,-1,axis=0)-np.roll(q,1,axis=0)
 normal=np.column_stack([-tangent[:,1],tangent[:,0]])/np.linalg.norm(tangent,axis=1)[:,None]
 normal*=np.clip((q[:,1:2]+72)/34,.28,1)
 g=loft([row(q+normal*d,z) for d,z in [(3,-16),(1,-14),(0,-11),(0,-2),(.7,.2),(4.3,3.8)]])
 # supports arch to desk; longitudinal section responds to print direction
 for sign in [-1,1]:
  leg=[(-12,66,-21,13,22),(-18,66,-21,13,22),(-26,67,-26,12,21),(-36,69,-35,10,19),(-47,72,-46,8,17),(-58,76,-59,6,13),(-65,79,-67,4,7)]
  g+=loft([row(ellipse(sign*x,y,w,h,sign*.20),z) for z,x,y,w,h in spline(leg,6)])
 g^=box((0,32,0),(240,200,160))
 # Voronoi apertures with softened junctions. Solid screen border and finger keep-out.
 mask=body.offset(-7)-C([ellipse(0,1,48,34.7,0,128,.27)])
 rng=np.random.default_rng(113)
 pts=[]
 for i in range(1100):
  x,y=rng.uniform((-75,-51),(75,60))
  if abs(x)<43 and y<32:continue
  if y>61-.004*x*x:continue
  r=rng.uniform(8,14)
  if all((x-a)**2+(y-b)**2>r*r for a,b in pts):pts.append((x,y))
 holes=[]
 for x,y in pts:
  p=np.array([[-116,-90],[116,-90],[116,90],[-116,90]],float)
  for a,b in pts:
   if (a,b)==(x,y):continue
   v=np.array([a-x,b-y]);h=(p-[(x+a)/2,(y+b)/2])@v
   if max(h)<=0:continue
   w=[]
   for j in range(len(p)):
    if (h[j-1]>0)!=(h[j]>0):w.append(p[j]+(p[j-1]-p[j])*h[j]/(h[j]-h[j-1]))
    if h[j]<=0:w.append(p[j])
   p=np.array(w)
  poly=C([p])^mask
  for r in [3.7,2.8,1.9,1.25]:
   inn=poly.offset(-r-1.5)
   if inn.area()>.65:break
  if inn.area()<=.65:continue
  for piece in inn.decompose():
   if piece.area()<.4:continue
   rings=[]
   for dz,z in [(0,-74),(0,2),(.25,2.8),(1.35,3.9),(1.35,5)]:
    path=max(piece.offset(r+dz,quality=32).to_polygons(),key=len)
    path=np.vstack((path,path[0]))
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]
    uv=np.linspace(0,d[-1],52,endpoint=False)
    rings.append(row(np.array([np.interp(uv,d,u) for u in path.T]).T,z))
   holes.append(loft(rings))
 print('fenestrations',len(holes))
 # Add small rounded fenestrations between the large cells.
 for x in [-1,1]:
  for u,v,r,rr,alpha in [(11,34,3.5,1.3,3),(24,33.9,4.3,1.4,-6),(36,33.9,3.8,1.4,-7),(46,-29,1.25,3,16),(45,27,1.15,3,22),(47,5,1.15,3,-3),(46,-4,1.15,2.7,-5)]:
   h=hole(u*x,v,r,rr,x*alpha,-19,3.8,.63)
   if all((h^m).volume()<.001 for m in holes):holes.append(h)
 g-=union(*holes)
 # rear air passages into mantle openings
 for x in [-14,1,16]:
  g-=plate(3.8,15,1.85,-17,-6).translate((x,36,0))
 return {'mantle':pocket(g),'back':retainer()}
def mesh(g):
 a=g.simplify(.002).to_mesh()
 return tm.Trimesh(a.vert_properties[:,:3],a.tri_verts)
def save(name,parts,colors):
 root=Path(name);root.mkdir(exist_ok=True)
 view=tm.Scene()
 for k,g in parts.items():
  f=root/(k+'.stl')
  t=mesh(g)
  print(k,g.status(),[round(m.volume(),2) for m in g.decompose()][:8],t.is_volume,t.extents)
  t.visual.vertex_colors=list(bytes.fromhex(colors[k]))+[255]
  t.apply_scale(.001);view.add_geometry(t,node_name=k,geom_name=k)
  orient=g.rotate((180,0,0)) if k in ('core','mantle') else g.rotate((0,0,19)) if k=="orbit" else g
  t=mesh(orient)
  t.apply_translation([-t.bounds[:,0].mean(),-t.bounds[:,1].mean(),-t.bounds[0,2]])
  t.export(f)
  if not tm.load(f).is_volume:print('INVALID',f)
 view.export(str(root/'assembly.glb'))
if __name__=='__main__':
 d=xenomorph()
 keep=box((-27.125,20,-15),(24.25,29,31))
 print('old shell intrusion', (d['mantle']^keep).volume())
 d['mantle']-=keep
 d['back']-=keep
 # shorten adjacent top stop and clear the display cable on the opposite edge
 d['back']-=box((38,0,-5),(11,18,11))
 d['back']+=box((-10,25.35,-5.85),(8,2.2,12.3))
 for k,g in d.items():print(k,'keepout', (g^keep).volume())
 for dz in [0,.1,.2,.3,.4,.5,1,2]:
  print('out',dz,(d['mantle']^d['back'].translate((0,0,-dz))).volume())
 save('Print',d,dict(mantle='e8dac5',back='342353'))
