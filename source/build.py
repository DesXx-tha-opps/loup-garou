import json,glob,os,base64,re,zipfile
r=lambda f:open(f).read()
voix={os.path.basename(f)[:-4]:base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('voix/*.mp3'))}
css=r('css.txt')+'''
body.dark{--bg:#0b0708;--ink:#8d7f76;--soft:#6f635c;--panel:#171012}
input[type=text]{margin-top:6px}label{display:block;font-weight:700}
.grid small{display:block;font-size:14px;font-weight:400}
.dot{width:14px;height:14px;border-radius:50%;background:var(--line);flex:none}.dot.on{background:#ffc94d}
.inv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px;align-items:center}.inv>div{display:grid;gap:8px}
.qr{background:#fff;border-radius:12px;overflow:hidden}.qr svg{display:block;width:100%;height:auto}.code{font-family:'Alegreya Sans',system-ui,sans-serif;font-weight:800;font-size:38px;letter-spacing:.04em}
.tap{flex:1;display:grid;align-content:center;gap:18px;background:none;font-weight:400;text-align:center;-webkit-tap-highlight-color:transparent}.tap b{font-family:'Grenze Gotisch',serif;font-weight:600;font-size:34px;line-height:1.1}
#net{position:fixed;inset:auto 0 0;background:#b3141d;color:#fff;text-align:center;padding:10px;font-weight:700}
.seg input{margin:0;text-transform:uppercase}
'''
names=set(re.findall(r"(\w+):'",r('data.js')[r('data.js').index('const V={'):]))
assert names==set(voix),names^set(voix)
html=f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1b1115"><meta name="robots" content="noindex">
<title>Loup-garou, chacun son téléphone</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%237d1420'/%3E%3Cpath d='M4 3l4 4h8l4-4v9l-3 4-3 5h-4l-3-5-3-4z' fill='%23f8ecdb'/%3E%3C/svg%3E">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;700;800&family=Grenze+Gotisch:wght@600&display=swap">
<style>{css}</style></head><body>
<main id="app"></main><dialog id="dlg"></dialog><div id="net" role="status" hidden>Connexion perdue, on réessaie…</div>
<script>{r('node_modules/qrcode-generator/dist/qrcode.js')}</script>
<script>
"use strict";{{
{r('data.js')}
const hero=`{r('hero.txt')}`;
{r('net.js')}
{r('host.js')}
{r('ui.js')}
}}
</script>
<script type="text/plain" id="voix"></script></body></html>'''
html=html.replace('const hero=','const VOIX='+json.dumps(voix)+';\nconst hero=',1).replace('\n<script type="text/plain" id="voix"></script>','')
open('dist/index.html','w').write(html);print(len(html)//1024,'Ko')
with zipfile.ZipFile('loup-garou-site.zip','w',zipfile.ZIP_DEFLATED) as z:z.write('dist/index.html','index.html')
