from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
out=Path(sys.argv[3]);out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['FT_CHROMIUM'],args=['--no-sandbox'])
 for label,folder in zip(('before','after'),sys.argv[1:3]):
  p=b.new_page(viewport={'width':768,'height':950});p.goto((Path(folder).resolve()/'docs/index.html').as_uri())
  counts=p.evaluate('''()=>{
    const body=document.body;body.style="margin:0;background:#212833";body.replaceChildren();
    const cv=document.createElement('canvas');cv.width=768;cv.height=950;body.append(cv);
    const c=cv.getContext('2d'), R=FT.CharReforged, A=FT.CanaryAnim;
    const bar=(s,y)=>{c.font="bold 14px sans-serif";c.fillStyle="#ede3d2";c.fillText(s,15,y)};
    const slot=(x,y,f,pose,label)=>{
      c.fillStyle=f.uniform?"#b5a192":"#aeb9bb";c.fillRect(x-43,y-85,90,94);
      c.fillStyle=f.uniform?"#827268":"#74868a";c.fillRect(x-43,y+1,90,8);
      R.draw(c,{...f,x,y},{reforgedPose:pose,uniform:f.uniform,hairOverride:null,clothOverride:null});
      c.fillStyle="#dde0da";c.font="11px sans-serif";c.textAlign="center";c.fillText(label,x,y+23);c.textAlign="left";
    };
    bar("Canary / fixed rig / same screen scale",20);
    for(const uniform of [0,1])for(const [i,[yaw,face,label]] of [[0,1,"Right"],[48,1,"Three-quarter"],[90,1,"Front"],[270,1,"Rear"],[180,1,"Turn"],[0,-1,"Left"]].entries()){
      const f={uniform,face};slot(68+i*124,116+uniform*116,f,{...A.P.ready,yaw,face:"side"},label);
    }
    bar("Combat catalog / contact ticks / true rig size",268);
    const moves=Object.entries(FT.fighters.canary.moves);
    moves.forEach(([id,m],i)=>{
      const f={uniform:i%2,face:i%4<2?1:-1,state:"attack",move:id,sf:m.s,grounded:!id.startsWith("j"),char:"canary"};
      slot(51+(i%8)*95,367+Math.floor(i/8)*115,f,A.celFor(f,{}).pose,id);
    });
    return moves.length;
  }''')
  print(label,counts);p.screenshot(path=out/f'{label}-angles.png');p.close()
 b.close()
