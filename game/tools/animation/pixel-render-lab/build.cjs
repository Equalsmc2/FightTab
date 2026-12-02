// Build the offline lab from the actual shipped renderer. Does not edit docs/.
const fs=require('node:fs'),path=require('node:path');
const here=__dirname,root=path.resolve(here,'../../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
let source=read('docs/js/char-reforged.js');
function replace(a,b){if(!source.includes(a))throw Error('Renderer changed; review experimental patch: '+a.slice(0,70));source=source.replace(a,b);}
// Keep source symbols until material-specific processing is finished. Only fabric
// is touched: eyes, hair physics, head anchors, hand sprites and smears stay intact.
replace('  function fabric(ras, rows, colors, start, end, first, last, width=1, flip=false) {',`  const filterCache=new WeakMap();
  const materialGroups=['TDL','Sst','WQwd','ZzJ','Vv','Ff','HYhba'];
  function family(c){return materialGroups.find(g=>g.includes(c))||'';}
  function cleanFabric(rows){
    if(filterCache.has(rows))return filterCache.get(rows);
    const result=rows.map((r,y)=>Array.from(r,(c,x)=>{
      if(!family(c)||c==='a'||c==='t')return c;
      const n=[rows[y-1]?.[x],rows[y+1]?.[x],r[x-1],r[x+1]];
      // Strict isolation, 3-of-4 same-material agreement. No alpha edits,
      // no outline, ribbon, skin accent or accessory removal.
      if(n.includes(c)||n.some(v=>!v||v==='.'))return c;
      const q=n.find(v=>v&&family(v)===family(c)&&n.filter(w=>w===v).length>=3);
      return q||c;
    }).join(''));
    filterCache.set(rows,result);return result;
  }
  function sampleFabric(rows,colors,x,y,art){
    const ix=Math.floor(x),iy=Math.floor(y),r=rows[iy],ch=r?.[ix];
    if(!ch||ch==='.')return 0;
    const col=colors[ch]||0;
    if(art&&ch==='k'){
      // Selective lit contour, not a global recolor. Require an exposed
      // upper/left edge plus a matching inward material. Preserve seams.
      const up=rows[iy-1]?.[ix]||'.',left=r[ix-1]||'.';
      const right=r[ix+1],down=rows[iy+1]?.[ix];
      if((up==='.'||left==='.')&&right&&down&&family(right)&&family(right)===family(down)){
        if(family(right)==='TDL'&&colors.D&&colors.D!==colors.T)return colors.D;
        if(family(right)==='Sst'&&colors.a)return colors.a;
      }
    }
    return col;
  }
  function fabric(ras, rows, colors, start, end, first, last, width=1, flip=false) {
    const mode=ras.filterMode||'original';
    if(mode==='clean'||mode==='artistic')rows=cleanFabric(rows);`);
replace(`      const row=rows[Math.floor(first+(rx*ux+ry*uy)/step)];
      if(!row)continue;
      const pixel=colors[row[Math.floor(hw+(rx*uy-ry*ux)/scale)]];
      if(pixel)ras.u[y*ras.w+x]=pixel;`, `      const u=hw+(rx*uy-ry*ux)/scale,v=first+(rx*ux+ry*uy)/step;
      if(mode==='original'){
        const row=rows[Math.floor(v)];if(!row)continue;
        const pixel=colors[row[Math.floor(u)]];if(pixel)ras.u[y*ras.w+x]=pixel;
      }else if(mode==='motion'){
        // Coverage vote at four sub-texel positions. Use only existing colors.
        // Keep a center detail on ties; no interpolated colors, no frame history.
        const center=sampleFabric(rows,colors,u,v,false);
        const a=sampleFabric(rows,colors,u+(-.28*uy+.28*ux)/scale,v+(-.28*ux-.28*uy)/step,false);
        const b=sampleFabric(rows,colors,u+(.28*uy+.28*ux)/scale,v+(.28*ux-.28*uy)/step,false);
        const c=sampleFabric(rows,colors,u+(-.28*uy-.28*ux)/scale,v+(-.28*ux+.28*uy)/step,false);
        const d=sampleFabric(rows,colors,u+(.28*uy-.28*ux)/scale,v+(.28*ux+.28*uy)/step,false);
        let best=center,count=0;
        for(const q of [a,b,c,d]){const n=+(a===q)+ +(b===q)+ +(c===q)+ +(d===q);if(n>count){best=q;count=n;}}
        // 3/4 support required to override center, including transparency.
        const pixel=count>=3?best:center;if(pixel)ras.u[y*ras.w+x]=pixel;
      }else{
        const pixel=sampleFabric(rows,colors,u,v,mode==='artistic');if(pixel)ras.u[y*ras.w+x]=pixel;
      }`);
// Do not alter the leg-contact skirt silhouette. Optionally clean its source
// fabric and use a soft lit upper rim while keeping the dark lower contour.
replace('  function paintContactSkirt(ras,rows,colors,geom,mirror){',`  function paintContactSkirt(ras,rows,colors,geom,mirror){
    const mode=ras.filterMode||'original';if(mode==='clean'||mode==='artistic')rows=cleanFabric(rows);`);
replace('ras.u[i]=edge?colors.k:(colors[row[q]]||colors.T);','ras.u[i]=edge?((mode===\'artistic\'&&y<y0+3&&colors.D)?colors.D:colors.k):(colors[row[q]]||colors.T);');
// Export the pure laboratory filter for an isolated synthetic regression.
replace('FT.CharReforged = { contactReach', 'FT.CharReforged = { cleanFabric, contactReach');
fs.writeFileSync(path.join(here,'experimental-renderer.js'),source);
const names=['util','anim-core','campus','moves','sim','fighter','bot','carry','canary-art','hair-physics','canary-anim'];
// Actual renderer needs to precede animation registration, as in the game.
const scripts=[...names.slice(0,-1).map(n=>read('docs/js/'+n+'.js')),source,read('docs/js/canary-anim.js'),fs.readFileSync(path.join(here,'lab-core.js'),'utf8')].map(s=>'<script>\n'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n');
const html=fs.readFileSync(path.join(here,'template.html'),'utf8').replace('<!--RIG-->',()=>scripts);
fs.writeFileSync(path.join(here,'Pixel-Rendering-Lab.html'),html);
