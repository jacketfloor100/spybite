function motes(t){
  const rd=randomStream(341);
  for(let i=0;i<69;i++){
    const speed=rd()*15+4,base=rd()*W,off=rd()*100;
    const y=Y+H*.37-(t*speed+off*3)%(H*.58);
    const x=base+sin(t*.7+i)*8;
    if(abs(x-C)<W*.127)continue;
    const amt=sin(t*1.7+i*3.76)*.39+.43;
    if(amt<.2)continue;
    g.globalAlpha=amt;
    if(i%6===0){haze(x,y,6,'#ff5123',.48);rect(x,y,2,2,'#ffb851')}
    else rect(x,y,1,i%7===0?2:1,i%3===0?'#ff772e':'#ffd87a');
  }
  g.globalAlpha=1;
}
function cross(x,y,r){
  const active=r.marker>0,c=active?(r.confirmed?'#ffde4d':'#ff9762'):'#e3ffff';
  if(active){
    for(let a of [-1,1])for(let b of [-1,1]){
      line(x+4*a-1,y+4*b-1,x+8*a-1,y+8*b-1,ink,3);
      line(x+4*a,y+4*b,x+8*a,y+8*b,c,2);
    }
  }else{
    const d=round(4+r.kick*4);
    for(let a of [-1,1]){
      const o=a===1?d:-d-4;
      rect(x+o-1,y-1,7,3,ink);rect(x-1,y+o-1,3,7,ink);
      rect(x+o,y,5,1,c);rect(x,y+o,1,5,c);
    }
  }
  rect(x-1,y-1,3,3,ink);dot(x,y,c);
}
function drawSpies(r){
  const visible=r.bugs.filter(b=>!b.dead).sort((a,b)=>(b.lead?1:0)-(a.lead?1:0)||a.p-b.p);
  for(let b of visible){const p=locate(b);bugShadow(p.x,p.y,p.w,r.t);}
  drawTricks(r,visible);
  const speaker=visible.find(b=>b.lead)||visible[visible.length-1];
  for(let b of visible){
    const {x,y,w,bottom,mid}=locate(b);
    // Arrival glitches settle into a solid target.
    if(b.age<.16){
      const rd=randomStream(floor(r.t*19)*b.id);
      for(let i=0;i<7;i++)rect(x+(rd()-.8)*w,mid+(rd()-.5)*w*.77,w*rd()*.71,1,rd()>.54?cyan:'#ff6388');
    }
    const hunger=b.p<.84?0:clamp((b.p-.84)*5)+b.bite*2;
    if(r.rage>0)chargeTrail(x,mid,w,r.t,b.id);
    else if(hunger)haze(x,mid,w*.83,'#ff234a',hunger*.22);
    bug(x,bottom,w,b.age*(b.kind==='dash'?1.7:1),b.id,b.kind,b.hit,hunger,b===speaker?radio.mouth:0,r.rage>0);
    if(b.lead)regalia(x,bottom,w,b.age,b.id,b.family,hunger);
    const top=bottom-w*(b.lead?.93:.74);
    if(b.lead&&b.p<.89&&b.family!=='Fable'&&!b.laser){
      const yy=round(top+(b.family==='Classic'?.18*w:0)-10+sin(r.t*6));
      for(let i=0;i<5;i++){
        rect(x-6+i,yy+i,13-2*i,3,ink);
        rect(x-5+i,yy+i,11-2*i,1,r.model.tint);
      }
    }
    if(b.maxHp>1&&!b.lead){
      const k=max(4,round(w*.12));
      const start=x-b.maxHp*k/2;
      rect(start-1,top-5,b.maxHp*k+2,5,ink);
      for(let i=0;i<b.maxHp;i++)rect(start+i*k,top-4,k-1,3,i<b.hp?gold:'#662d49');
    }
    if(b.p>.89&&!b.stun){
      const tx=round(x),ty=round(max(61,top-23));
      const leak=b.windup<0;
      slab(tx-35,ty,70,14,'#f74066');
      word(leak?'DATA LEAK':'SCANNING',tx,ty+3,1,leak?'#ff7782':white,'center',1,2);
      rect(tx-33,ty+12,66*clamp(b.windup/(b.lead&&b.family==='Gov'?.34:.73)),2,'#ff4762');
      // A hostile scan is visual only. The bite damages the in-game HP counter.
      for(let s of [-1,1]){
        const q=sin(r.t*9)*w*.08;
        const xx=x+s*w*.214,yy=mid-w*.098;
        const endX=x+s*w*.59+q,endY=min(y+9,H*.882);
        line(xx,yy,endX,endY,'#ff3657c4');
        rect(endX-5,endY,11,1,'#ff8874');haze(xx,yy,10,'#ff1439',.76);
        if(leak){
          const f=r.t*2%1;
          word(b.id%2===0?'01':'10',lerp(endX,xx,f),lerp(endY,yy,f),1,'#ffb9d0');
        }
      }
    }
  }
  drawSignals(r,visible);
}
function playScene(){
  const r=run;
  if(r.command){opening();return}
  const shake=r.flinch*9+r.kick*1.45;
  const ox=round(sin(r.t*105)*shake),oy=round(cos(r.t*90)*shake);
  drawWorld(r.t,ox,oy);motes(r.t);
  g.save();g.translate(ox,oy);
  distantRuler(r.t);
  if(r.finale)drawGiant();else drawSpies(r);
  for(let a of r.parts){
    const f=clamp(a.remaining*6),s=a.s*f;
    if(s>2)rect(a.x,a.y+1,s,s,'#35142b');
    rect(a.x,a.y,s,s,a.c);
  }
  g.restore();
  // Keep tracking input between shots. Previous tracers stay on their original paths.
  const fresh=r.tracer?.life>0&&!r.tracer.from;
  const aim=fresh?r.tracer:mouse;
  const muzzle=drawAimedWeapon(g,W,H,{
    time:r.t,recoil:r.kick,ammo:r.ammo,reload:r.reload>0?1-r.reload/RELOAD:-1,
    aimX:aim.x,aimY:aim.y,moving:.053,
    flash:fresh||!!(r.tracer&&Math.hypot(mouse.x-r.tracer.x,mouse.y-r.tracer.y)<9)
  });
  if(fresh)r.tracer.from=muzzle;
  if(r.finale)drawEyes();
  if(r.tracer?.life>0){
    const {x,y,life,from:{x:mX,y:mY}}=r.tracer;
    g.globalAlpha=clamp(life/.052);
    line(mX,mY,x,y,'#13c8ff7d',3);line(mX,mY,x,y,'#b8fffe');
    star(x,y,3,white);haze(mX,mY,43,'#2dfbff',.43);g.globalAlpha=1;
  }
  if(r.pulse>0){
    const amount=1-r.pulse/.58;
    rect(0,0,W,H,'rgba(89,244,255,'+(.48*(1-amount)**3)+')');
    g.save();g.globalAlpha=1-amount;
    for(let i=0;i<3;i++){
      const radius=amount*Math.hypot(W,H)*.72-i*14;
      if(radius<1)continue;
      g.beginPath();g.arc(C,H*.59,radius,0,PI*2);g.strokeStyle=cyan;g.lineWidth=i?2:5;g.stroke();
    }
    g.restore();
  }
  if(r.flinch>0||r.hp<29){
    const fade=clamp(r.flinch*2.6)+(r.hp<29?.18+.08*sin(r.t*6):0);
    const v=g.createRadialGradient(C,H*.5,H*.17,C,H*.5,max(W,H)*.56);
    v.addColorStop(0,'#ee003600');v.addColorStop(1,'#ee0036ec');
    g.globalAlpha=clamp(fade);rect(0,0,W,H,v);g.globalAlpha=1;
  }
  for(const a of r.texts){
    g.globalAlpha=clamp(a.remaining*5);
    if(a.str[0]==='-') {
      const n=a.str.length*(5+2)*a.size;
      frame(a.x-n/2-4,a.y-3,n+8,7*a.size+7,2,'#310e29');
    }
    word(a.str,a.x,a.y,a.size,a.color,'center',1,2);g.globalAlpha=1;
  }
  if(mode==='playing'){
    combatHud();
    if(coop.live)teamHud();
    radioHud();
    if(!r.between)tauntHud(r);
    if(!r.between&&!hover&&(mouse.inside||fireKey||(!tapMode&&r.shot===0))&&(!tapMode||firing||r.marker>0))cross(mouse.x,mouse.y,r);
  }
}
function paint(){
  buttons={};g.globalAlpha=1;
  if(['title','help','levels','jukebox',...onlinePages].includes(mode)){
    drawWorld(clock);motes(clock);distantRuler(clock,true);stageDemo(clock);
    introGun(clock,mouse.inside?mouse.x/C-1:0,mouse.inside?mouse.y/H*2-1:0);
    if(mode==='title')demoHud(clock);
  }else playScene();
  if(mode==='levels')selectLevel();
  else if(mode==='multiplayer')multiplayerPage();
  else if(mode==='room')teamRoom();
  else if(mode==='league')boardPage();
  else if(mode==='results')resultsPage();
  else if(mode==='tactics')matchMenu();
  else if(mode==='jukebox')jukebox();
  else if(mode!=='playing'&&mode!=='title')modal();
  if(mode==='over')speechStrip(round((H-272)/2)-31);
}
