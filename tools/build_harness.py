import re
D='/home/claude/zerconda-assets/world-v5-upgrade/'
lines=open(D+'world-runtime-v767.js').read().split('\n')
cut=next(i for i,l in enumerate(lines) if l.startswith('Wn("Creating the scene")'))
import json,subprocess
subprocess.run(['node','/home/claude/tools/decls.mjs',D+'world-runtime-v767.js',str(cut+1)],check=True)
dj=json.load(open('/tmp/decl.json'))
body='\n'.join(lines[:cut])+'\n;var '+','.join(dj['names'])+';\n'+'\n'.join(dj['funcs'])+'\n'+'\n'.join(dj['exp'])+'\n'
body+='''
;window.__XO=XO;{const __Va0=Va;Va=function(...a){const m=__Va0(...a);window.__lastModel=m;return m};}
const __panel=document.createElement('div');__panel.id='z-player-panel';document.body.append(__panel);
let __app=JSON.parse(localStorage.getItem('zz-app')||'null')||{gender:'male',model:'classic',outfit:{},hair:{style:'original',color:'#151515'},details:{}};
XO(__panel,{name:'Brandon',getAppearance:()=>__app,onAppearanceChange:a=>{__app=a},onSaveName:()=>{},onClose:()=>{}});
window.__harnessReady=true;
'''
open(D+'zz-harness-runtime.js','w').write(body)
idx=open(D+'index.html').read()
im=re.search(r'<script type="importmap">.*?</script>',idx,re.S).group(0)
css=re.search(r'<style>.*?</style>',idx,re.S).group(0)
html='<!doctype html><html><head><meta charset="utf-8">'+im+'<style>body{margin:0;background:#123}#z-player-panel{position:fixed}</style></head><body><script src="./arm-hang.js"></script><script type="module">window.zercondaBootStage=()=>{};window.zercondaBootGraphics=()=>{};import("./zz-harness-runtime.js").catch(e=>{console.error("HARNESS",e.stack||e);window.__harnessErr=String(e.stack||e)})</script></body></html>'
open(D+'zz-harness.html','w').write(html)
print('cut at',cut)
