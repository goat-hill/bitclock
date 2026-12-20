from pathlib import Path
import base64,json,os,re
os.chdir(Path(__file__).resolve().parent)
cases=['Terminal-Crab','Hatchling','Orbital','Periscope','Queue']
shells=['data:image/png;base64,'+base64.b64encode((Path('../cases')/(c+'.png')).read_bytes()).decode() for c in cases]
s=Path('page.html').read_text().replace('/*ASSETS*/','const archive='+Path('extras.json').read_text()+';/*ASSETS*/')
lab=Path('../archive')
bundle=(lab/'lab-app.js').read_text().split('(function(){')[0]+'\n'+(lab/'renderer.js').read_text()+'\n'+(lab/'lab-renderer.js').read_text()
s=s.replace('/*LABS*/',bundle)
s=s.replace('/*LOCATION*/',Path('location.js').read_text().replace('/*ZONE_RULES*/',Path('zones.json').read_text()))
for key,path in [('MOTION','motion.js'),('QUEUES','playlists.js'),('CSS','style.css'),('CONTROL','control.js'),('UI','ui.js'),('EDITOR','designer.js'),('DYNAMIC','live-labels.js'),('QR','vendor/jsQR.js')]:
 s=s.replace('/*'+key+'*/',Path(path).read_text()+(Path('polish.css').read_text() if key=='CSS' else ''))
s=s.replace('/*ASSETS*/','const shells='+json.dumps(shells)+',frames='+Path('previews.json').read_text()+';')
root=Path.cwd().parent
src=lab
site=root/'dist'
(site/'archive').mkdir(parents=True,exist_ok=True)
def write(name,data):
    (site/name).write_text(data)
write('index.html',s)
write('game.html',(root/'studio/phone.html').read_text().replace("window!==parent&&location.hostname==='127.0.0.1'","window!==parent").replace("if(sending||!bits)return","if(sending||!bits||!embedded)return"))
for name in ['labs.css','lab-app.js','lab-renderer.js','renderer.js','labs.html']:
 data=(src/name).read_text().replace('<a href="index.html">← Visual archives</a>','').replace('Bitclock / Laboratories','Bit Studio / Laboratories')
 if name=='lab-app.js':data='\n'.join(line for line in data.splitlines() if "link('Download demo GIF'" not in line)
 if name=='lab-app.js':
  data=re.sub(r"if\(!only\)\{let links=.*?h.append\(links\)\}","",data)
  data=re.sub(r"if\(l.id==='studies'&&!only\)\{let a=link.*?holder.append\(a\)\}","",data)
 write('archive/'+name,data)
