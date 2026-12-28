"""Compact ODbL public landmarks/green spaces only. No user/address/editor tags."""
import sys,json,hashlib,math
from pathlib import Path
src=Path(sys.argv[1]); road=Path(sys.argv[2]); out=Path(sys.argv[3])
raw=json.loads(src.read_text()); base=json.loads(road.read_text())
if raw.get('remark') or 'timestamp_osm_base' not in raw.get('osm3s',{}):raise ValueError('partial or invalid response')
b=base['bbox']; sx=111195*math.cos(math.radians((b[0]+b[2])/2)); sy=111195
w,h=base['extent']
features=[]
for e in raw['elements']:
 t=e.get('tags',{});pts=e.get('geometry',[]);n=e.get('nodes',[])
 if e.get('type')!='way' or len(pts)!=len(n) or len(n)<4 or n[0]!=n[-1]:continue
 leisure=t.get('leisure')
 typ='green' if leisure in ('park','garden') else 'building' if 'building' in t else None
 if typ is None:continue
 coords=[]
 for q in pts:
  p=[round((q['lon']-b[1])*sx),round((b[2]-q['lat'])*sy)]
  if not coords or coords[-1]!=p:coords.append(p)
 if coords[0]!=coords[-1]:coords.append(coords[0])
 if len(coords)<4 or any(not(0<=p[0]<=w and 0<=p[1]<=h) for p in coords):continue
 area=abs(sum(a[0]*z[1]-z[0]*a[1] for a,z in zip(coords,coords[1:])))/2
 if area<4:continue
 # Never save address, opening-hours, OSM user information or residential names.
 name='' if t.get('building') in ('apartments','house','residential','detached') else t.get('name','').strip()[:100]
 category=leisure if typ=='green' else t.get('amenity',t.get('tourism','building'))
 features.append([typ,name,category,[v for p in coords for v in p]])
d={'version':1,'bbox':b,'extent':base['extent'],'source':'OpenStreetMap contributors','license':'ODbL-1.0','timestamp':raw['osm3s']['timestamp_osm_base'],'source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'features':features}
out.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
from collections import Counter
print(len(features),Counter(f[0] for f in features),out.stat().st_size)
