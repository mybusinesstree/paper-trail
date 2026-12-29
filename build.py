"""Build the standalone edition using the Python standard library only."""
from pathlib import Path
from hashlib import sha256
from base64 import b64encode
from zipfile import ZipFile,ZIP_DEFLATED
import json,shutil
root=Path(__file__).resolve().parent
s=root/'source'
a=root/'article'
out=root/'web'
for path in [a,out,root/'checks']:path.mkdir(exist_ok=True)
def b64(b):return b64encode(b).decode()
def integrity(js):return b64(sha256(js.encode()).digest())
data=json.loads((s/'contacts.json').read_text())
license=(root/'LICENSE').read_text()
license_note='/*\nPaper Trail software only. Article and publisher branding excluded.\n'+license+'*/\n'
options=''.join(f'<option value="{k}">{v["name"]} ({k})</option>' for k,v in data.items())
letters=license_note+(s/'letters.js').read_text().replace('/* STATE GUIDE */',(s/'states.js').read_text().replace('@CONTACTS@',json.dumps(data,ensure_ascii=False)))
vendor=s/'vendor'
review=license_note+'/*\n'+(vendor/'fflate.LICENSE').read_text()+'\n*/\n'+(vendor/'fflate.js').read_text()+'\n;\n'+(s/'records.js').read_text().replace('/* TRACE REVIEW */',(s/'traces.js').read_text()+'\n'+(s/'android.js').read_text())
for name,js in [('index',letters),('records',review)]:
 html=(s/('template.html' if name=='index' else 'records.html')).read_text()
 for key,val in dict(GUIDE=(s/'guide.html').read_text(),OPTIONS=options,TRACEHELP=(s/'trace-help.html').read_text(),CSS=(s/'style.css').read_text(),MARK='data:image/png;base64,'+b64((s/'icon-192.png').read_bytes()),HASH=integrity(js),JS=js).items():
  html=html.replace('@'+key+'@',val)
 (a/(name+'.html')).write_bytes(html.replace('@INSTALL@','').encode())
 if name=='records':
  pwa=(s/'pwa.js').read_text()
  html=html.replace('@INSTALL@',(s/'install.html').read_text()).replace("script-src ","worker-src 'self'; manifest-src 'self'; script-src 'sha256-"+integrity(pwa)+"' ").replace("img-src data:", "img-src data: 'self'").replace('</head>','<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#07564c"></head>').replace('</body>','<script>'+pwa+'</script></body>')
 (out/(name+'.html')).write_bytes(html.encode())
with ZipFile(a/'claude-android-helper.zip','w',ZIP_DEFLATED)as z:
 for n in ['claude-android.py','ANDROID-READ-ME.txt']:z.write(s/n,n)
 z.write(root/'LICENSE','LICENSE')
for n in ['icon-192.png','icon-512.png','app.webmanifest']:shutil.copyfile(s/n,out/n)
shutil.copyfile(a/'claude-android-helper.zip',out/'claude-android-helper.zip')
for directory in [a,out]:shutil.copyfile(root/'LICENSE',directory/'LICENSE.txt')
with ZipFile(out/'claude-paper-trail.zip','w',ZIP_DEFLATED)as z:
 for n in ['index.html','records.html','LICENSE.txt','claude-android-helper.zip']:z.write(a/n,n)
files=['records.html','index.html','icon-192.png','icon-512.png','app.webmanifest','LICENSE.txt','claude-android-helper.zip','claude-paper-trail.zip']
pins={n:'sha256-'+b64(sha256((out/n).read_bytes()).digest()) for n in files}
sw=(s/'sw.js').read_text().replace('/*PINS*/',json.dumps(pins))
(out/'sw.js').write_bytes(sw.replace('@REV@',sha256(sw.encode()).hexdigest()[:16]).encode())
print('Open article/records.html or serve web/ on localhost for the PWA.')
