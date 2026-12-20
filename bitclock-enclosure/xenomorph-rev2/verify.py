from build import *
for f in Path('.').glob('*/*.stl'):
 t=tm.load(f)
 assert t.is_volume and abs(t.bounds[0,2])<.001
 g=M(md.Mesh(t.vertices.astype('f'),t.faces.astype('uint32')))
 prev=g.slice(.1)
 print(f,'footprint',round(prev.area()),'mm2',flush=True)
 areas=[]
 for z in np.arange(.3,t.bounds[1,2],.2):
  layer=g.slice(z)
  a=layer-prev.offset(.24,quality=8)
  if a.area()>.15:areas.append((round(float(z),1),round(a.area(),2),np.round(a.bounds(),1)))
  prev=layer
 print(len(areas),'layers with >.24 mm extension',sorted(areas,key=lambda x:-x[1])[:4],flush=True)
