const fs=require('fs'),path=require('path'),here=__dirname,root=path.resolve(here,'../../..');
const names=['util','anim-core','campus','moves','sim','fighter','bot','carry','canary-art','hair-physics','char-reforged','canary-anim'];
const scripts=names.map(n=>'<script>\n'+fs.readFileSync(path.join(root,'docs/js',n+'.js'),'utf8').replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n');
let html=fs.readFileSync(path.join(here,'restoration-template.html'),'utf8').replace('<!--SCRIPTS-->',()=>scripts).replace('__BASE__',()=>JSON.stringify(JSON.parse(fs.readFileSync(path.join(here,'directional-workshop-baseline.json'))))).replace('__INITIAL__',()=>JSON.stringify(JSON.parse(fs.readFileSync(path.join(here,'refined-assets.json')))));
fs.writeFileSync(path.join(here,'Pixel-Restoration-Workshop.html'),html);
