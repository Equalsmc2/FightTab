const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const docs = path.join(__dirname,'../docs');
const html = fs.readFileSync(path.join(docs,'index.html'),'utf8');
const meta = name => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`))?.[1];
test('share preview is static, public, square PNG and consistent across metadata',()=>{
  const url = new URL(meta('og:image'));
  assert.equal(url.origin,'https://equalsmc2.github.io');
  assert.equal(url.pathname,'/FightTab/share/living-orb-play-v3.png');
  assert.equal(meta('twitter:image'),url.href);
  assert.equal(meta('og:image:secure_url'),url.href);
  assert.equal(meta('og:image:type'),'image/png');
  const png = fs.readFileSync(path.join(docs,url.pathname.replace('/FightTab/','')));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),Number(meta('og:image:width')));
  assert.equal(png.readUInt32BE(20),Number(meta('og:image:height')));
  assert.equal(png[25],6); // RGBA, not a baked background
  assert.ok(html.indexOf('property="og:image"')<html.indexOf('</head>'));
});
test('room invitation query preserved and Spatial Studies network edition selected; no share redirect or canonical override',()=>{
  assert.equal(meta('og:url'),undefined);
  assert.doesNotMatch(html,/<meta[^>]+http-equiv="refresh"|<link[^>]+rel="canonical"/i);
  const util = fs.readFileSync(path.join(docs,'js/util.js'),'utf8');
  assert.match(util,/FT\.edition = "fighttab-1\.65\.16-depth-order"/);
  assert.match(util,/FT\.version = "1\.65\.30"/);
  const main = fs.readFileSync(path.join(docs,'js/main.js'),'utf8');
  assert.match(main,/connectGateway\('join',q\.get\('room'\)\)/);
});
const vm = require('node:vm');
test('living orb routes expose static metadata and preserve all invite parameters',()=>{
  for(const [name,ext,kind] of [['orb-png-v2','png','play'],['orb-gif-v2','gif','play'],['orb-video-v2','png','play'],['room-orb-v2','gif','room']]){
    const page=fs.readFileSync(path.join(docs,'share',name+'.html'),'utf8');
    const media=page.match(/<meta property="og:image" content="([^"]+)"/)[1];
    assert.equal(media,`https://equalsmc2.github.io/FightTab/share/living-orb-${kind}-v2.${ext}`);
    assert.ok(fs.existsSync(path.join(docs,'share',new URL(media).pathname.split('/').pop())));
    assert.equal((page.match(/property="og:image"/g)||[]).length,1);
    assert.match(page,/content="summary_large_image"/);
    if(ext==='gif')assert.match(page,/og:image:type" content="image\/gif"/);
    if(name==='orb-video-v2')assert.match(page,/og:video" content="https:\/\/equalsmc2.github.io\/FightTab\/share\/living-orb-play-v2.mp4"/);
    assert.doesNotMatch(page,/<meta[^>]+http-equiv="refresh"|<link[^>]+rel="canonical"|property="og:url"/i);
    const src=page.match(/<script>(.*?)<\/script>/s)[1];let dest;
    const href=`https://equalsmc2.github.io/FightTab/share/${name}.html?room=ABCD2345EFGH&lan=1#test`;
    vm.runInNewContext(src,{URL,location:{href,search:new URL(href).search,hash:'#test',replace:u=>dest=u}});
    assert.equal(dest,'https://equalsmc2.github.io/FightTab/?room=ABCD2345EFGH&lan=1#test');
  }
});
test('public room copy uses warm share page; LAN and non-Pages routes stay unchanged',()=>{
  const ui=fs.readFileSync(path.join(docs,'js/ui.js'),'utf8');
  const code=ui.match(/if \(!net\.lan && location\.origin === "https:\/\/equalsmc2\.github\.io"[^\n]+\n\s*const url = net\.mass[^\n]+/)[0];
  for(const [href,lan,expected] of [
    ['https://equalsmc2.github.io/FightTab/',false,'https://equalsmc2.github.io/FightTab/share/room-orb-v3.html?room=ABCD2345EFGH'],
    ['https://equalsmc2.github.io/FightTab/index.html',false,'https://equalsmc2.github.io/FightTab/share/room-orb-v3.html?room=ABCD2345EFGH'],
    ['http://localhost:8765/',true,'http://localhost:8765/?room=ABCD2345EFGH&lan=1'],
    ['http://localhost:8765/',false,'http://localhost:8765/?room=ABCD2345EFGH']]){
    const location=new URL(href);const url=vm.runInNewContext(code+'\nurl',{URL,location,base:location.origin+location.pathname,net:{lan,room:{code:'ABCD2345EFGH'}}});assert.equal(url,expected);
  }
});
test('animated share assets are square GIFs and small silent-video candidate exists',()=>{
  for(const kind of ['play','room']){
    const p=path.join(docs,'share',`living-orb-${kind}-v2.gif`),buf=fs.readFileSync(p);
    assert.equal(buf.subarray(0,6).toString(),'GIF89a');assert.equal(buf.readUInt16LE(6),320);assert.equal(buf.readUInt16LE(8),320);assert.ok(buf.length<2000000);assert.ok(buf.includes(Buffer.from('NETSCAPE2.0')));
  }
  const mp4=fs.readFileSync(path.join(docs,'share','living-orb-play-v2.mp4'));assert.equal(mp4.subarray(4,8).toString(),'ftyp');
});

test('V3 liquid share pages expose a single image and preserve direct invites',()=>{
 for(const [name,kind,ext] of [['orb-gif','play','gif'],['orb-png','play','png'],['room-orb','room','gif'],['room-orb-png','room','png']]){
  const page=fs.readFileSync(path.join(docs,'share',name+'-v3.html'),'utf8');
  const expected=`https://equalsmc2.github.io/FightTab/share/living-orb-${kind}-v3.${ext}`;
  assert.equal((page.match(/property="og:image"/g)||[]).length,1);assert.ok(page.includes(`property="og:image" content="${expected}"`));assert.ok(page.includes(`name="twitter:image" content="${expected}"`));assert.match(page,/content="summary_large_image"/);
  const buf=fs.readFileSync(path.join(docs,'share',`living-orb-${kind}-v3.${ext}`));
  if(ext==='gif'){assert.equal(buf.subarray(0,6).toString(),'GIF89a');assert.equal(buf.readUInt16LE(6),288);assert.equal(buf.readUInt16LE(8),288);assert.ok(buf.length<2000000);assert.ok(buf.includes(Buffer.from('NETSCAPE2.0')));}else{assert.equal(buf[25],6);assert.equal(buf.readUInt32BE(16),288);}
  const src=page.match(/<script>(.*?)<\/script>/s)[1];let dest;const href=`https://equalsmc2.github.io/FightTab/share/${name}-v3.html?room=ABCD2345EFGH&lan=1#test`;
  vm.runInNewContext(src,{URL,location:{href,search:new URL(href).search,hash:'#test',replace:u=>dest=u}});assert.equal(dest,'https://equalsmc2.github.io/FightTab/?room=ABCD2345EFGH&lan=1#test');
 }
});
