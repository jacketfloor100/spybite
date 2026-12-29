// Comic anger mark shared by the control and the owner's reaction.
function angerMark(x,y,u){
  for(const k of [1,0])for(const s of [-1,1])for(const d of [-1,1]){
    const a=x+u*s-(s<0?u:0),b=y+u*d-(d<0?u:0);
    const c=k?'#a7103e':'#fff29e';
    rect(a-(s<0?2*u:0)-k,b-k,3*u+2*k,u+2*k,c);
    rect(a-k,b-(d<0?2*u:0)-k,u+2*k,3*u+2*k,c);
  }
}
function chargeTrail(x,y,w,t,id){
  haze(x,y,w*.89,'#ff1833',.6+.1*sin(t*11+id));
  for(let i=0;i<9;i++){
    const p=(i*.381+t*2.6+id*.213)%1,s=i%2?1:-1;
    const ax=x+s*w*(.41+.105*sin(i*8));
    const ay=y+w*(.35-p*.67);
    const dx=(ax-C)*.066,dy=w*.1;
    line(ax-dx,ay-dy,ax,ay,'#ff2541',2);
    rect(ax-1,ay,2,2,i%3===0?white:gold);
  }
}
function tauntHud(r){
  const angry=r.rage>0,tiny=W<500,shortcut=!tapMode&&!tiny;
  const w=tiny?68:86,x=W-(W<435?10:17)-w,y=45,h=23;
  const hot=region('taunt',x-2,y-2,w+4,h+5)&&!angry;
  const face=angry?'#b51639':hot?'#963344':'#3d1a37';
  frame(x-1,y-1,w+2,h+3,4,ink);
  frame(x,y,w,h,3,hot?white:angry?gold:'#ff6c73');
  frame(x+1,y+1,w-2,h-2,2,face);
  frame(x+2,y+2,w-4,9,1,angry?'#e52938':hot?'#bc4150':'#59203f');
  if(!angry){
    frame(x+4,y+4,16,15,3,'#ea3046');
    angerMark(x+11,y+11,1);
    word('TAUNT',x+24,y+8,1,white,'left',1,2);
    if(shortcut)keycap(x+w-20,y+4,'T');
    return;
  }
  // Keep his face visible even after a giant fills the sky.
  const head=ownerArt(r.t,1,0,1,true);
  g.drawImage(head,31,0,58,56,x+1,y+1,22,21);
  const label=tiny?'2X '+Math.ceil(r.rage)+'S':'RAGE 2X';
  word(label,x+(w+20)/2,y+6,1,white,'center',1,2);
  rect(x+24,y+16,w-29,3,'#651333');
  rect(x+24,y+16,(w-29)*clamp(r.rage/RAGE_SECONDS),3,gold);
  const age=r.t-r.rageAt;
  if(age>1.65)return;
  const by=coop.live&&r.taunter?'@'+r.taunter:'';
  const top=H-99-round(5*(1-smoothstep(0,.14,age)));
  const l=C-82,tail=C+26;
  g.save();g.globalAlpha=clamp((1.65-age)*6);
  frame(l-3,top-3,170,34,6,ink);
  frame(l,top,164,28,4,'#ff6242');
  frame(l+1,top+1,162,24,3,'#fff4c8');
  pixelShape(ink,tail-10,top+30,tail+8,top+43,tail+12,top+30);
  pixelShape('#fff4c8',tail-11,top+24,tail+7,top+38,tail+9,top+24);
  if(by){
    const tag=by.length*7+14;
    frame(C-tag/2,top-14,tag,15,2,ink);
    word(by,C,top-10,1,gold,'center',1,2);
  }
  word('FUCK CLAUDE!',C,top+6,2,'#a81634','center',1,1,null);
  g.restore();
}
