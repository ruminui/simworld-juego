"""Convert a bounded OpenStreetMap Overpass extract to compact, reusable ODbL data.
No network here. Coordinates are quantized to metres, roads retain shared-node topology.
"""
import json,math,sys,hashlib
from pathlib import Path
src=Path(sys.argv[1]);target=Path(sys.argv[2]);d=json.loads(src.read_text())
B=(-38.14,-57.70,-37.88,-57.49)
S=111195;SX=S*math.cos(math.radians((B[0]+B[2])/2))
def project(g):return [round((g['lon']-B[1])*SX),round((B[2]-g['lat'])*S)]
def inside(g):return B[0]<=g['lat']<=B[2] and B[1]<=g['lon']<=B[3]
nodes=[];ids={};roads=[];names=[''];nameids={'':0};types=['trunk','primary','secondary','tertiary','residential','unclassified','living_street']
def node(i,g):
 if i not in ids:ids[i]=len(nodes)//2;nodes.extend(project(g))
 return ids[i]
for e in d['elements']:
 t=e.get('tags',{});typ=t.get('highway')
 if typ not in types or e['type']!='way':continue
 name=t.get('name','')[:120]
 if name not in nameids:nameids[name]=len(names);names.append(name)
 run=[]
 for i,g in zip(e['nodes'],e['geometry'],strict=True):
  if inside(g):
   a=node(i,g)
   if not run or a!=run[-1]:run.append(a)
  else:
   if len(run)>1:roads.append([types.index(typ),nameids[name],*run])
   run=[]
 if len(run)>1:roads.append([types.index(typ),nameids[name],*run])
# Same oriented coastline chain provided by OSM; extend endpoints beyond the box.
coasts=[e for e in d['elements'] if e.get('tags',{}).get('natural')=='coastline']
by_start={x['nodes'][0]:x for x in coasts};ends={x['nodes'][-1] for x in coasts}
start=[x for x in coasts if x['nodes'][0] not in ends]
assert len(start)==1
coast=[];cur=start[0];used=set()
while cur:
 assert cur['id'] not in used
 used.add(cur['id']);coast+=list(map(project,cur['geometry']))[1 if coast else 0:];cur=by_start.get(cur['nodes'][-1])
assert len(used)==len(coasts)
places=[]
for e in d['elements']:
 if e['type']=='node' and inside(e):
  places.append([e['tags']['name'][:120],*project(e), e['tags']['place']])
out={'version':1,'bbox':B,'extent':[round((B[3]-B[1])*SX),round((B[2]-B[0])*S)],'source':'OpenStreetMap contributors','license':'ODbL-1.0','timestamp':d['osm3s']['timestamp_osm_base'],'source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'types':types,'nodes':nodes,'names':names,'roads':roads,'coast':coast,'places':places}
target.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(len(nodes)//2,len(roads),len(places),len(coast),len(target.read_bytes()))
