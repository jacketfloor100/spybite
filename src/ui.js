// The canvas draws crisp pixels. Matching transparent buttons provide focus, labels and input.
const ink='#090a20',white='#fffbe8',gold='#ffdc45',cyan='#5df9fe',purple='#a8adf7';
const pad=(v,n=2)=>String(v).padStart(n,'0');
let hover='',focusId='',held='',best=0,muted=false,expanded=false,buttons={},tapMode=false;
function frame(x,y,w,h,r,col){
  x=round(x);y=round(y);w=round(w);h=round(h);
  rect(x+r,y,w-2*r,h,col);
  if(h>2*r)rect(x,y+r,w,h-2*r,col);
  if(r>1)rect(x+floor(r/2),y+round(r/2),w-2*floor(r/2),h-2*round(r/2),col);
}
function region(id,x,y,w,h){
  buttons[id]=[round(x),round(y),round(w),round(h)];
  if(focusId===id) {
    for(let a=0;a<w;a+=4){rect(x+a,y-3,2,1,white);rect(x+a,y+h+2,2,1,white);}
    for(let a=0;a<h;a+=4){rect(x-3,y+a,1,2,white);rect(x+w+2,y+a,1,2,white);}
  }
  return hover===id||focusId===id||held===id;
}
function icon(id,x,y){
  const hot=region(id,x-2,y-2,28,28);
  if(held===id)y++;
  frame(x-1,y-1,26,27,4,ink);
  frame(x,y,24,24,3,hot?cyan:'#7776b4');frame(x+1,y+1,22,22,2,hot?'#37376e':'#151430');
  frame(x+2,y+2,20,11,1,hot?'#494789':'#242347');
  const col=hot?'#fff':white;
  x+=12;y+=12;
  if(id==='sound'){
    rect(x-7,y-3,4,6,col);
    for(let i=0;i<4;i++)rect(x-5+i,y-3-i,2,6+2*i,col);
    if(muted){line(x+2,y-3,x+7,y+2,'#ff6277',2);line(x+2,y+2,x+7,y-3,'#ff6277',2)}
    else{
      rect(x+2,y-3,1,6,col);rect(x+3,y-2,1,4,col);
      rect(x+5,y-5,2,2,col);rect(x+5,y+3,2,2,col);rect(x+6,y-3,2,6,col);
    }
  }else if(id==='jukebox'){
    const hue=hot?white:cyan;
    rect(x-3,y-6,10,3,hue);rect(x-3,y-4,2,9,hue);rect(x+5,y-4,2,8,hue);
    frame(x-7,y+2,6,5,1,hue);frame(x+1,y+1,6,5,1,hue);
  }else if(id==='fullscreen'){
    for(let k of [-1,1])for(let j of [-1,1]){
      const a=k<0?-7:2,b=j<0?-7:2;
      rect(x+a,y+b+((j>0)!==expanded?3:0),5,2,col);
      rect(x+a+((k>0)!==expanded?3:0),y+b,2,5,col);
    }
  }else if(id==='pause'){rect(x-5,y-6,4,12,col);rect(x+2,y-6,4,12,col)}
  else if(id==='exit'){line(x-5,y-5,x+4,y+4,col,3);line(x+4,y-5,x-5,y+4,col,3)}
  else word('?',x,y-7,2,col,'center',1,1,null);
}
function trophy(x,y){
  rect(x+1,y+1,16,7,ink);rect(x+3,y-1,12,12,ink);
  rect(x+4,y,10,7,gold);rect(x+5,y+7,8,2,gold);rect(x+7,y+9,4,3,'#ff9b22');
  rect(x+4,y+12,10,2,gold);rect(x+4,y+14,10,1,'#ff8531');
  rect(x+1,y+1,3,2,gold);rect(x+14,y+1,3,2,gold);rect(x+1,y+2,1,4,gold);rect(x+16,y+2,1,4,gold);
  rect(x+2,y+5,2,2,gold);rect(x+14,y+5,2,2,gold);rect(x+6,y+1,2,4,'#ffffeb');
  rect(x+12,y+2,2,5,'#ff982c');rect(x+10,y+7,3,2,'#ff982c');
}
function bestHud(){
  const x=W<435?11:17,y=14;
  trophy(x,y+4);
  word('BEST',x+24,y,1,gold,'left',1,3);
  word(pad(best,6),x+24,y+11, W<465?1:2,white,'left',1,2);
}
function topIcons(play=false){
  let x=W-(W<435?34:41);
  if(play){icon('pause',x,13);x-=31;}
  if((!play||W>510)&&!tapMode&&document.fullscreenEnabled!==false){icon('fullscreen',x,13);x-=31}
  icon('sound',x,13);
  if(!play){icon('jukebox',x-31,13);icon('help',x-62,13)}
}
function primary(label,y,id='start'){
  const w=label.length>7?176:152,h=36,x=C-w/2;
  const hot=region(id,x-2,y-3,w+4,h+11);
  y+=held===id?3:hot?-2:0;
  haze(C,y+18,w*.7,'#ff7031',hot?.4:.2,.41);
  frame(x-3,y-3,w+6,h+11,6,ink);
  frame(x-1,y-1,w+2,h+7,5,'#ff7630');frame(x,y,w,h+5,4,'#b93422');
  frame(x,y,w,h+3,4,'#ff7620');frame(x,y,w,h,4,hot?'#fff795':'#fff38c');
  frame(x+1,y+2,w-2,h-3,3,hot?'#fff88c':'#ffda37');
  rect(x+1,y+20,w-2,12,hot?'#ffe240':'#ffc127');
  rect(x+4,y+33,w-8,2,hot?'#ffdc21':'#ffa910');
  rect(x+5,y+1,w-10,2,'#fff8bb');
  const n=label.length,xx=round(C-(14*n-1+22)/2);
  for(let i=0;i<7;i++)rect(xx+i*2,y+11+i,2,15-i*2,'#23152e');
  word(label,xx+23,y+11,2,'#21132c','left',1,2,null);
}
function keycap(x,y,t){
  const w=8+6*t.length;
  frame(x,y+1,w,14,2,'#0b0e29');frame(x,y,w,14,2,'#9599bd');frame(x+1,y+1,w-2,11,1,'#242443');
  word(t,x+w/2,y+3,1,white,'center',0,1,null);
}
function controls(y){
  if(tapMode||W<353){
    const txt=tapMode?'TAP TO SHOOT   HOLD FOR RAPID FIRE':'CLICK TO SHOOT    R RELOAD    SPACE EMP';
    word(txt,C,y+3,1,white);
    return;
  }
  let x=round(C-137);
  frame(x,y,11,15,4,white);frame(x+1,y+1,9,13,3,'#272342');
  rect(x+1,y+2,4,5,gold);rect(x+1,y+6,9,1,white);rect(x+5,y+1,1,5,white);
  word('AIM & FIRE',x+17,y+4,1,white,'left',1,2);
  rect(x+102,y+3,1,9,'#69618d');keycap(x+115,y,'R');word('RELOAD',x+135,y+4,1,white,'left',1,2);
  rect(x+194,y+3,1,9,'#69618d');keycap(x+207,y,'SPACE');word('EMP',x+251,y+4,1,white,'left',1,2);
}
function introGun(t,aimX=0,aimY=0){
  const tall=W/H<1.12;
  const px=tall?.928:.849+max(0,550-W)*.00035,py=tall?.91:.848;
  const tx=tall?.78:.479+max(0,575-W)*.00072,ty=tall?.755:.425;
  drawAimedWeapon(g,W,H,{time:t,recoil:0,reload:-1,ammo:24,moving:0,
    anchorX:W*px+aimX*3,anchorY:H*py+sin(t*2)*1.5,
    aimX:(tx+(tall?.045:.09)*aimX)*W,aimY:(ty+.068*aimY)*H});
}
function slab(x,y,w,h,border='#484577'){
  frame(x-1,y-1,w+2,h+3,4,ink);frame(x,y,w,h,3,border);frame(x+1,y+1,w-2,h-2,2,'#141634');
}
function combatHud(){
  const r=run,mini=W<500,L=mini?11:17;
  topIcons(true);
  // Current score and streak.
  const compact=W<365||r.score>=1000000;
  if(r.finale)slab(L-5,8,compact?72:94,34);
  const team=coop.live&&coop.players.length>1;
  word(team?'@'+coop.profile.slice(0,compact?8:10):'SCORE',L,13,1,team?myColor(coop.id):gold,'left',1,team?1:3);
  word(pad(r.score,6),L,compact?26:24,compact?1:2,white,'left',1,compact?3:2);
  if(!r.finale&&r.streakLeft>0&&r.streak>=3){
    const mult=min(5,1+floor(r.streak/3));
    slab(L,45,77,15,'#e86555');word('COMBO X'+mult,L+6,49,1,'#ff9867','left',1,3);
    rect(L+1,58,75*clamp(r.streakLeft/1.65),1,gold);
  }
  campaignHud(r,mini);
  const low=r.hp<=28,bar=low?'#ff3555':'#53ffbe';
  const b=H-45;
  const bw=mini?83:110;
  slab(L,b,bw,33,low?'#d13851':'#5c6087');
  rect(L+8,b+9,13,5,bar);rect(L+12,b+5,5,13,bar);
  word(r.hp,L+27,b+5,2,white,'left',1,2);
  if(!mini)word(team?'TEAM':'HP',L+91,b+12,1,bar,'center',1,2);
  for(let i=0;i<10;i++){
    let x=L+6+(mini?7:10)*i;
    rect(x,b+23,mini?6:9,5,'#392b50');
    rect(x,b+23,(mini?6:9)*clamp((r.hp-10*i)/10),5,bar);
  }
  const ammoX=W-L-bw;
  const ammoH=region('reload',ammoX,b,bw,33);
  slab(ammoX,b,bw,33,ammoH?cyan:'#535c89');
  const bullet=r.ammo<5?'#ff8661':gold;
  for(let i=0;i<(mini?2:3);i++){
    const x=ammoX+8+i*6;
    rect(x,b+8,4,8,bullet);rect(x+1,b+6,2,3,bullet);rect(x,b+17,4,2,bullet);
  }
  word(pad(r.ammo),ammoX+(mini?26:34),b+5,2,white,'left',1,2);
  word('/24',ammoX+bw-6,b+11,1,purple,'right',1,2);
  rect(ammoX+6,b+23,bw-12,5,'#352644');
  rect(ammoX+6,b+23,(bw-12)*(r.reload>0?1-r.reload/RELOAD:r.ammo/MAG),5,r.reload>0?cyan:bullet);
  if(r.reload>0)word('RELOADING',ammoX+bw/2,b-13,1,cyan,'center',1,2);
  const ready=r.charge===CHARGE,ew=mini?78:122,ex=C-ew/2;
  const active=region('pulse',ex,b,ew,33);
  if(ready)haze(C,b+15,ew*.8,cyan,.24+.05*sin(r.t*10),.46);
  slab(ex,b,ew,33,active||ready?cyan:'#676293');
  const c=ready?cyan:'#b1b7e5';
  for(let i=0;i<6;i++)rect(ex+12-floor(i*.6),b+6+i*2,4,2,c);
  for(let i=0;i<6;i++)rect(ex+15-i,b+12+i*2,4,2,c);
  if(mini)word(ready?'EMP!':'EMP '+(r.charge*10)+'%',ex+ew/2+6,b+8,1,c,'center',1,2);
  else{
    word('EMP',ex+25,b+8,1,c,'left',1,2);
    if(ready&&!tapMode)keycap(ex+ew-47,b+4,'SPACE');
    else word(ready?'READY':(r.charge*10)+'%',ex+ew-10,b+8,1,c,'right',1,2);
  }
  rect(ex+23,b+21,ew-30,5,'#322e58');rect(ex+23,b+21,(ew-30)*r.charge/CHARGE,5,cyan);
  if(r.hint>0)word((CHARGE-r.charge)+' MORE KILL'+(r.charge===9?'':'S'),C,b-13,1,white,'center',1,2);
  else if(ready)word('EMP READY',C,b-13,1,cyan,'center',1,2);
}
function shareAction(x,y,w){
  const hot=region('shareScore',x-1,y-1,w+2,29);
  const c=hot?white:cyan;
  slab(x,y,w,26,c);
  rect(x+2,y+2,w-4,22,hot?'#245280':'#172b51');
  const a=round(x+w/2)-49,b=y+12;
  for(const s of [-1,1]){
    line(a,b,a+9,b+5*s,c,2);
    frame(a+7,b+5*s-2,5,5,1,c);
  }
  frame(a-2,b-2,5,5,1,c);
  word('SHARE SCORE',x+w/2+10,y+9,1,c,'center',1,2);
}
function modal(){
  const help=mode==='help',paused=mode==='paused',record=mode==='over'&&run.score>run.record;
  const shareable=!help&&!run.command;
  const h=help?312:shareable?272:222,w=min(W-24,316),y=round((H-h)/2),x=C-w/2;
  rect(0,0,W,H,'#060720b8');frame(x-3,y-3,w+6,h+8,7,'#08071f');
  frame(x,y,w,h,5,'#8275b3');frame(x+1,y+1,w-2,h-2,4,'#181635');frame(x+3,y+3,w-6,h-6,3,'#100e2a');
  rect(x+9,y+2,w-18,1,'#443966');
  const title=help?'HOW TO PLAY':paused?'PAUSED':run.finale?'OVERRUN':'GAME OVER';
  word(title,C,y+22,3,help?gold:paused?white:'#ff765a','center',2,2);
  if(help){
    const lines=tapMode?['TAP A SPY TO SHOOT.','HOLD AND DRAG FOR RAPID FIRE.','TAP AMMO TO RELOAD EARLY.','10 KILLS CHARGE YOUR EMP.','TAP EMP TO CLEAR THE ROOFTOP.']:
       ['MOVE MOUSE TO AIM.','HOLD CLICK FOR RAPID FIRE.','R RELOADS.  ESC PAUSES.','10 KILLS CHARGE YOUR EMP.','PRESS SPACE TO BLAST ALL SPIES.'];
    word('EACH CLAUDE FAMILY HAS A SPECIAL ATTACK.',C,y+61,1,'#ff935a','center',1,1);
    for(let i=0;i<lines.length;i++)word(lines[i],C,y+81+i*18,1,i===4?cyan:white,'center',0,2);
    word((tapMode?'TAP TAUNT':'T TO TAUNT')+'  /  CLAUDE GOES 2X FOR 5S.',C,y+171,1,'#ff8694','center',0,2);
    word(tapMode?'MUSIC NOTE OPENS THE JUKEBOX.':'N NEXT TRACK    M MUTE',C,y+190,1,purple,'center',0,2);
    word('MODEL 7 IS IMMORTAL. HIT THE EYES.',C,y+209,1,'#ff9867','center',0,2);
    word('FICTIONAL PARODY. NO REAL SPYING.',C,y+229,1,purple,'center',0,1);
    word('NOT AFFILIATED WITH ANTHROPIC.',C,y+241,1,purple,'center',0,1);
    primary('GOT IT',y+258,'back');
  }else{
    if(paused){if(!run.command)icon('jukebox',x+12,y+17);icon('sound',x+w-36,y+17)}
    word(paused?'SCORE':record?'NEW BEST':'FINAL SCORE',C,y+57,1,gold,'center',1,3);
    word(pad(run.score,6),C,y+71,3,white,'center',1,2);
    if(run.finale){
      word('MODEL '+run.finale.version+'  /  '+floor(run.finale.age)+'S  /  BEST '+floor(longest)+'S',C,y+103,1,cyan,'center',1,2);
    }else word('LV '+pad(run.wave)+'  /  '+run.model.name,C,y+103,1,cyan,'center',1,2);
    if(shareable){
      const eyes=run.finale&&!run.kills;
      word(eyes?run.finale.scans+' SCAN EYES DESTROYED':run.kills+' SPYWARE CLAUDES KILLED',C,y+119,1,'#ffae85','center',0,2);
    }
    primary(paused?'RESUME':'RETRY',y+(shareable?144:130),paused?'resume':'retry');
    if(shareable)shareAction(C-76,y+199,152);
    const hot=region('home',C-50,y+h-38,100,23);
    word('MAIN MENU',C,y+h-30,1,hot?gold:purple,'center',1,3);
  }
}
