// The level picker doubles as a chronological index. All releases are playable from the start.
function smallAction(id,x,y,w,label,tint=purple){
  const hot=region(id,x,y,w,22);
  slab(x,y,w,22,hot?white:tint);
  if(hot)rect(x+2,y+2,w-4,18,'#433960');
  word(label,x+w/2,y+7,1,hot?white:tint,'center',1,2);
}
function demoHud(t){
  title(t);bestHud();topIcons();
  if(coop.profile&&nicknameDialog?.showModal){
    const label='@'+coop.profile;
    const x=W<435?85:W<465?91:135;
    smallAction('nickname',x,14,max(58,12+7*label.length),label,cyan);
  }
  const mob=W/H<1.12;
  const tagY=titleTop()+round(min(H/360,W/(mob?365:575))*65);
  frame(C-78,tagY-3,156,15,3,'#161331ee');
  word('UNOFFICIAL PARODY',C,tagY+1,1,white,'center',1,2);
  for(let k of [-1,1])star(C+69*k,tagY+4,2,gold);
  const y=round(.722*H);
  homeActions(y);
  if(H>=398||W>400)controls(max(y+79,round(H*.93)));
}
function selectLevel(){
  rect(0,0,W,H,'#060720bd');
  const wide=W>=536,full=wide?490:min(344,W-14),height=332;
  const x=round(C-full/2),y=round((H-height)/2),listW=wide?309:full-20;
  const left=x+10;
  slab(x,y,full,height,'#8275b3');
  word('LEVEL SELECT',left+5,y+14,2,white,'left',1,2);
  smallAction('back',x+full-70,y+10,58,'BACK');
  const first=levelPage*perPage;
  let selected=first;
  for(let i=0;i<perPage;i++){
    const idx=first+i,m=roster[idx];if(!m)break;
    const ay=y+43+i*34;
    const hot=region('level'+m.level,left,ay,listW,30);
    if(hot)selected=idx;
    frame(left,ay,listW,30,3,hot?m.tint:'#302957');
    frame(left+1,ay+1,listW-2,28,2,hot?'#392d5b':m===bossModel?'#3f152f':'#1d1c40');
    rect(left+2,ay+3,2,24,m.tint);
    word(pad(m.level),left+11,ay+11,1,m.tint,'left',1,2);
    word(m.name,left+36,ay+11,1,hot?white:'#e6e9ff','left',1,2);
    word(m.date,left+listW-10,ay+11,1,m===bossModel?'#ff8292':purple,'right',0,2);
  }
  smallAction('prev',left,y+294,75,'PREV');
  word('PAGE '+(levelPage+1)+' / '+pages,left+listW/2,y+302,1,white,'center',1,2);
  smallAction('next',left+listW-75,y+294,75,'NEXT');
  if(wide){
    const cx=left+listW+86,cy=y+155,m=roster[selected];
    frame(cx-72,y+43,144,235,3,'#0d0b24');
    for(let i=-6;i<=6;i++)rect(cx+10*i,cy-64,1,128,'#1c193f');
    for(let i=-6;i<=6;i++)rect(cx-68,cy+10*i,136,1,'#1c193f');
    word('LEVEL '+pad(m.level),cx,y+59,1,purple,'center',1,2);
    const w=88;
    haze(cx,cy,84,m.tint,.17);
    bugShadow(cx,cy+43,w,0);
    const attack=m===bossModel?.9:0;
    bug(cx,cy+37,w,0,0,'demo',0,attack);
    regalia(cx,cy+37,w,0,0,m.family,attack);
    word(m.family,cx,y+211,2,m.tint,'center',1,2);
    word(m.trait,cx,y+239,1,white,'center',0,1);
    word(m.tip,cx,y+256,1,purple,'center',0,1);
    word('TOP LEVEL '+pad(furthest),cx,y+302,1,gold,'center',1,2);
  }
}
function campaignHud(r,mini){
  const model=r.model,boss=r.finale;
  const w=mini?min(194,W-168):min(302,W-235);
  const x=C-w/2;
  const h=mini?40:48;
  slab(x,8,w,h,boss?'#fa4758':'#73699f');
  const name=boss?'MODEL '+boss.version:model.name;
  const size=name.length*13<w-6&&!mini?2:1;
  const spacing=(5+2)*size*name.length>=w-5?1:2;
  const textTop=mini?24:size===2?24:27;
  const tint=model.tint;
  const subtitle=boss?(floor(boss.age)+'S / NEXT '+(boss.version+1)+' IN '+Math.ceil(EVOLVE-boss.age%EVOLVE)+'S'):'LV '+pad(r.wave)+'  /  '+model.date;
  word(subtitle,C,14,1,tint,'center',0,subtitle.length*7>w-8?1:2);
  word(name,C,textTop,size,white,'center',1,spacing);
  const lead=r.bugs.find(b=>b.lead&&!b.dead);
  const fraction=boss?(boss.age%EVOLVE)/EVOLVE:lead?lead.hp/lead.maxHp:0;
  rect(x+7,h, w-14,4,'#483052');
  rect(x+7,h,(w-14)*fraction,4,tint);
  if(!boss){
    const remaining=r.left+r.bugs.filter(b=>!b.dead).length;
    if(!r.between){
      const left=mini?11:17,base=H-61;
      const clear=!lead&&model.family!=='Sonnet'&&model.family!=='Classic';
      word('SPIES '+remaining,left,base-(mini?13:25),1,white,'left',1,2);
      word(clear?'LEAD DOWN':model.trait,left,base-(mini?0:12),1,clear?cyan:tint,'left',1,2);
      if(!mini){
        const tip=clear?'Clear the rooftop':lead?.locks?.every(n=>!n)?'Shield down. Fire!':model.tip;
        word(tip,left,base,1,white,'left',0,1);
      }else if(r.intro>0&&r.wave>1&&!r.rage&&!clear){
        frame(C-80,H-118,160,19,3,'#0e0d29e6');
        word(model.tip,C,H-112,1,tint,'center',0,1);
      }
    }
    if(r.wave===1&&r.intro>0&&!r.rage){
      g.save();g.globalAlpha=clamp(r.intro*4);
      const hintX=W>512?W-114:C,hintY=W>512?77:H-117;
      slab(hintX-95,hintY,190,22,'#605589');
      word(tapMode?'TAP TO SHOOT':'HOLD CLICK TO SHOOT',hintX,hintY+7,1,white,'center',1,2);
      g.restore();
    }
    if(r.between>0)nextPanel(r);
  }else{
    const msg=boss.safe>0?'EMP BLOCKING SCANS':boss.eyes.some(e=>e.armor)?'BLUE EYES TAKE 2 HITS':'SHOOT THE SCAN EYES';
    const tx=mini?C:17;
    const shouting=r.rage>0&&r.t-r.rageAt<=1.65;
    if(shouting&&W<555){
      // Keep the prompt clear of the sight line and of the player's speech bubble.
      if(!r.intro){
        slab(C-84,76,168,18,'#fe5071');
        word(msg,C,81,1,white,'center',1,2);
      }
    }else if(!mini){
      slab(15,H-82,161,29,'#87304c');
      word(bossTrait(boss.version),tx+5,H-77,1,'#ff8597','left',1,2);
      word(msg,tx+5,H-66,1,white,'left',1,2);
    }else{
      slab(C-84,H-93,168,18,'#fe5071');
      word(msg,C,H-88,1,white,'center',1,2);
    }
    if(r.intro>0){
      const yy=max(76,h+19);
      g.save();g.globalAlpha=clamp(r.intro*4);
      const prompt=boss.version===7?'IMMORTAL  /  SHOOT THE EYES':'EVOLVED TO MODEL '+boss.version;
      const pw=prompt.length*8+17;
      slab(C-pw/2,yy,pw,23,'#ff6171');
      word(prompt,C,yy+8,1,white,'center',1,2);
      g.restore();
    }
  }
}
function nextPanel(r){
  const next=roster[r.wave],boss=next===bossModel;
  const w=min(W-24,346),x=C-w/2,y=round(.444*H)-50;
  const f=clamp((2.15-r.between)*5);
  g.save();g.globalAlpha=f;
  slab(x,y,w,119,boss?'#ff4a69':next.tint);
  const tx=C+41,tw=w-99;
  const label=boss?'FINAL BOSS':'NEXT MODEL';
  word('LEVEL '+pad(r.wave)+' CLEAR',C,y+12,1,cyan,'center',1,3);
  rect(x+12,y+27,w-24,1,'#403960');
  const cx=x+48,foot=y+94,ww=61;
  haze(cx,foot-25,52,next.tint,.18);
  bug(cx,foot,ww,0,0,'demo',0,boss?1:0);
  regalia(cx,foot,ww,0,0,next.family,boss?1:0);
  word(boss?label:label+'  /  '+next.date,tx,y+35,1,next.tint,'center',1,2);
  const size=next.name.length*14<tw?2:1;
  word(next.name,tx,y+(size===2?51:55),size,white,'center',1,2);
  word(boss?'IMMORTAL  /  ENDLESS':next.trait,tx,y+75,1,next.tint,'center',1,2);
  word(next.tip,tx,y+90,1,white,'center',0,2);
  rect(x+9,y+108,w-18,3,'#39305b');rect(x+9,y+108,(w-18)*(1-r.between/2.15),3,next.tint);
  g.restore();
}
