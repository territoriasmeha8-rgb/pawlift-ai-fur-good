"""Build a completely local, offline-first page. No CDN, API, bundler or installation."""
import base64
from pathlib import Path
here=Path(__file__).resolve().parent
def read(f): return (here/f).read_text('utf8')
css=read('style.css')
for a in (here).iterdir():
    if a.suffix in ('.ttf','.webp'):
        mime='font/ttf' if a.suffix=='.ttf' else 'image/webp'
        css=css.replace('assets/'+a.name,'data:'+mime+';base64,'+base64.b64encode(a.read_bytes()).decode())
js='const trees='+read('model.json')+';\nconst metrics='+read('metrics.json')+';\n'
js+='const validation='+read('replay.json')+';\n'
js+='const fieldData='+read('field.json')+';\n'
for f in ('engine.js','field.js','guard.js','impact.js','cases.js','board.js','round.js','sponsor.js','ui.js','tools.js'):
    js+=read(f)+';\n'
html=read('shell.html').replace('/*STYLE*/',css).replace('/*SCRIPT*/',js)
licenses=[read('LICENSE')]+[f.read_text('utf8') for f in sorted((here).glob('*OFL.txt'))]
html=html.replace('</body>', '<!--\n'+'\n'.join(licenses).replace('--','- -')+'\n-->\n</body>')
out=here
out.mkdir(exist_ok=True)
(out/'index.html').write_text(html,encoding='utf8')
print('Standalone page:',len(html.encode('utf8')),'bytes')

# Keep the lightweight browser harness paired with the exact offline app just built.
# An old iframe response in the browser cache can otherwise outlive a Pages update.
import re
from zlib import crc32
revision = format(crc32(html.encode('utf8')), '08x')
test_page, edits = re.subn(r"frame\.src='\./index\.html(?:\?rev=[0-9a-f]+)?'",
                           f"frame.src='./index.html?rev={revision}'", read('checks.html'))
if edits != 1:
    raise RuntimeError("Expected one browser test iframe")
(out/'checks.html').write_text(test_page, encoding='utf8')
