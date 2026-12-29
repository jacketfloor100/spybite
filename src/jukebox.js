function meterBars(x,y,tint,active,w=4){
  for(let i=0;i<w;i++){
    const n=active?2+floor(4.2*(1+sin(clock*13+2.7*i)*cos(clock*8-.7*i))):2;
    rect(x+i*3,y-n,2,n,tint);
  }
}
function jukebox(){
  rect(0,0,W,H,'#060720c2');
  const w=min(406,W-14),x=round(C-w/2),y=round((H-330)/2),left=x+11,inner=w-22;
  const narrow=w<366,now=radio.track,playing=radio.musicOn&&!muted;
  slab(x,y,w,330,'#8378bd');
  word('JUKEBOX',left+4,y+14,2,gold,'left',1,2);
  icon('sound',x+w-105,y+9);
  smallAction('back',x+w-72,y+10,60,'BACK');
  frame(left,y+43,inner,60,3,'#0b0b22');
  const preview=radio.preview,owner=preview?.group==='owner';
  const hue=radio.speaking?owner?gold:'#ff836e':cyan;
  const ax=left+34;
  haze(ax,y+73,40,hue,.18,.7);
  if(owner)g.drawImage(ownerArt(clock,.7,radio.ownerMouth,.38),31,0,58,56,ax-23,y+49,46,45);
  else bug(ax,y+91,44,clock*.62,4,'demo',0,0,radio.mouth);
  const textX=left+66;
  const top=muted?'MUTED':radio.speaking?speakerName(preview)+' SPEAKING':playing?'NOW PLAYING':'MUSIC OFF';
  word(top,textX,y+55,1,hue,'left',1,2);
  meterBars(left+inner-40,y+64,hue,playing||radio.speaking,10);
  const s=songNames[now]||songNames[0];
  word(s,textX,y+74,2,white,'left',1,narrow?1:2);
  const cw=floor((inner-6)/2);
  for(let i=0;i<10;i++){
    const px=left+floor(i/5)*(cw+6),py=y+112+(i%5)*27;
    const hot=region('song'+i,px,py,cw,24);
    const active=now===i&&playing;
    const shade=active?cyan:hot?white:'#3a3564';
    frame(px,py,cw,24,3,shade);
    frame(px+1,py+1,cw-2,22,2,active?'#144063':hot?'#3a3263':'#201d43');
    if(active)meterBars(px+8,py+17,cyan,true);
    else word(pad(i+1),px+7,py+8,1,i===9?'#ff8675':purple,'left',1,1);
    word(songNames[i],px+26,py+8,1,active?cyan:white,'left',1,2);
  }
  const half=round((inner-6)/2);
  smallAction('music',left,y+257,half,radio.musicOn?'MUSIC ON':'MUSIC OFF',radio.musicOn?cyan:purple);
  smallAction('voice',left+half+6,y+257,inner-half-6,preview?'NEXT LINE':'RANDOM LINE','#ff9a73');
  if(preview){
    const category={owner:'WAVE CLEAR',death:'GAME OVER',approach:'APPROACH',hit:'HIT',boss:'ENDLESS',retort:'TAUNT'};
    word(speakerName(preview)+'  /  '+category[preview.group],C,y+293,1,owner?gold:'#ff996e','center',1,2);
    word(preview.text,C,y+309,1,white,'center',0,preview.text.length*7>inner?1:2);
  }else{
    word('10 TRACKS  /  '+scriptLines.length+' VOICE LINES',C,y+294,1,white,'center',1,2);
    word(tapMode?'AUTO MUSIC BY LEVEL':'AUTO BY LEVEL  /  N TO SKIP IN GAME',C,y+309,1,purple,'center',0,2);
  }
}
function speakerName(item){
  return item?.group==='owner'?'OWNER':item?.group==='boss'?'MODEL 7+':'CLAUDE';
}
function lineText(r){
  return r?.line&&scriptLines.find(c=>c.id===r.line.id);
}
function speechStrip(top){
  const item=lineText(run);
  if(!item)return;
  const owner=item.group==='owner',boss=run.line.boss;
  const hue=owner?gold:boss?'#ff526a':'#ff815f';
  const text=(owner?'OWNER: ':'')+item.text;
  const step=text.length*7<=W-42?2:1;
  const width=(5+step)*text.length+20;
  const x=round(C-width/2);
  frame(x,top,width,17,3,'#100d25f0');
  rect(x+2,top+4,2,9,hue);rect(x+width-4,top+4,2,9,hue);
  word(text,C,top+5,1,owner?'#ffe58f':boss?'#ffabb5':'#ffd5bf','center',0,step);
}
function radioHud(){
  const r=run;
  if(!muted&&radio.musicOn&&radio.notice>r.t){
    const tight=W<545, x=W-141;
    const y=tight&&r.finale&&r.intro>0?105:r.wave===1&&r.intro>0&&W>512?104:76;
    slab(x,y,126,18,'#4e6f91');meterBars(x+7,y+14,cyan,true);
    word(songNames[radio.track],x+24,y+6,1,white,'left',1,1);
  }
  if(r.line){
    const compact=W<500;
    const offset=r.between?87:r.finale&&W<675?115:compact?94:W<650?106:83;
    speechStrip(H-offset);
  }
}
