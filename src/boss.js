// The final encounter is one continuous survival round. Only the scan eyes have hit boxes.
// No amount of gunfire or EMP can reach the campaign's normal level-clear path here.
const EVOLVE=7;
function beginBoss(){
  const r=run;
  r.hp=100;r.total=0;r.left=0;r.intro=2.4;
  r.finale={age:0,version:7,eyes:[],spawn:1.5,glow:.74,hit:0,immune:0,safe:0,scans:0,serial:0};
  fx.play('pulse');
}
function bossExtent(){
  return leadWidth(1);
}
function bossTrait(version){
  if(version>=13)return 'SOLAR STORM';
  if(version>=10)return 'RELAY VOLLEYS';
  if(version>=9)return 'ARMORED SCANS';
  if(version>=8)return 'DRIFTING SCANS';
  return 'SCAN ARRAY';
}
function eyeSpot(eye){
  const life=eye.remaining/eye.life, elapsed=eye.life-eye.remaining;
  const drift=eye.drift||0, phase=eye.id*2.39, armed=clamp(elapsed*2);
  return {
    x:round(eye.u*W+sin(eye.remaining*3)*4+sin(elapsed*3.4+phase)*W*drift*armed),
    y:round(eye.v*H+sin(eye.id+eye.remaining*2)*3+cos(elapsed*2.7+phase)*H*drift*.74*armed),
    rad:round((tapMode?19:16)+(1-life)*5)
  };
}
function scatterEye(f){
  const id=++f.serial,life=max(1.38,3.25-.12*(f.version-7));
  const places=[[.26,.44],[.68,.55],[.51,.38],[.78,.34],[.32,.626],[.475,.56],[.18,.32],[.6,.29],[.83,.582]];
  const used=new Set(f.eyes.filter(e=>!e.dead).map(e=>e.slot));
  const available=places.map((_,i)=>i).filter(i=>!used.has(i));
  if(!available.length)return;
  const slot=mix(available),[u,v]=places[slot];
  const drift=f.version>=8?min(.046,.018+(f.version-8)*.004):0;
  const armor=f.version>=9&&(f.version===9?id%3===0:id%2===0)?1:0;
  f.eyes.push({id,slot,u:u+rnd(-.014,.014),v:v+rnd(-.018,.018),life,remaining:life,drift,armor,plated:armor>0});
}
function breakEye(e,emp=false){
  const r=run,f=r.finale,{x,y}=eyeSpot(e);
  e.dead=true;f.scans++;
  if(!emp){r.charge=min(CHARGE,r.charge+1);fx.play('kill');}
  award(125);showText('+125',x,y-17,cyan,1,.52);
  burst(x,y,45,15,[white,cyan,'#ff4099','#ff5525']);
}
function shootEye(x,y){
  const r=run,f=r.finale;
  for(let e of f.eyes){
    if(e.dead)continue;
    const spot=eyeSpot(e);
    if(Math.hypot(x-spot.x,y-spot.y)<=spot.rad+(tapMode?9:3)){
      if(e.armor){
        e.armor=0;e.flash=.18;
        fx.play('click');burst(spot.x,spot.y,25,9,[white,cyan,'#769bfd']);
      }else breakEye(e);
      r.marker=.16;r.confirmed=!!e.dead;return;
    }
  }
  f.hit=.13;
  burst(x,y,20,7,['#ffb02d',white,'#ff4282']);
  if(!f.immune){
    f.immune=.87;
    showText('IMMUNE',clamp(x,32,W-32),clamp(y-13,76,H-70),'#fff6ab',1,.56);
  }
}
function disrupt(){
  const f=run.finale;
  for(let e of f.eyes)if(!e.dead)breakEye(e,true);
  f.eyes=[];f.safe=2.1;f.spawn=.12;
}
function advanceBoss(dt,attackDt=dt){
  const r=run,f=r.finale;
  f.age+=dt;
  for(let key of ['glow','hit','immune','safe'])f[key]=max(0,f[key]-dt);
  if(f.age>longest){
    longest=f.age;
    if(floor(f.age)>floor(f.age-dt))save('survival',longest);
  }
  const version=7+floor(f.age/EVOLVE);
  if(f.version!==version){
    f.version=version;f.glow=.82;r.intro=1.23;fx.play('pulse');
    burst(C,H*.32,100,22,['#ff313c',gold,white]);
  }
  if(!f.safe)f.spawn-=attackDt;
  if(f.spawn<=0){
    scatterEye(f);
    const volley=f.version>=13?3:4;
    if(f.version>=10&&f.serial%volley===0&&f.eyes.filter(e=>!e.dead).length<6){
      scatterEye(f);
    }
    f.spawn=max(.34,1.58-.13*(f.version-7));
  }
  for(const e of f.eyes){
    if(e.dead)continue;
    e.remaining-=attackDt;
    if(e.flash)e.flash=max(0,e.flash-dt);
    if(e.remaining<=0){
      const {x,y}=eyeSpot(e);
      const n=min(24,8+(f.version-7)*2);
      showText('-'+n+' HP',x,y,'#ff8997',2);
      burst(x,y,32,11,['#ff3491','#ff3838',gold]);e.dead=true;
      damage(n);if(!r.hp)break;
    }
  }
  f.eyes=f.eyes.filter(e=>!e.dead);
}
const bossColors=[
  ['#ffb157','#ff5936','#963049'],
  ['#b8ffff','#3de6ff','#405aa5'],
  ['#ffeccf','#ffa160','#ad4466'],
  ['#fbc9ff','#da67fa','#773eaf'],
  ['#ffffac','#ffd04e','#ab4b46']
];

function bossPosition(t){
  const w=bossExtent();
  return {w,x:C+sin(t*.8)*w*.09,y:H*.548+sin(t*2.4)*w*.038};
}

function drawGiant(){
  const f=run.finale,t=f.age;
  const {w,x,y}=bossPosition(t);
  const [light,fire,shadow]=bossColors[min(f.version-7,4)];
  const flare=f.glow/.82;
  const mark=max(1,round(w*.024));
  const centerY=y+w*.085;
  const orbit=.62+flare*.11;
  haze(x,centerY,w*(.92+flare*.27),fire,.35+flare*.21,.74);
  for(const eye of f.eyes){
    if(eye.dead)continue;
    const p=eyeSpot(eye),a=p.x>x?1:-1;
    const x0=x+a*w*.36, y0=y+w*.13;
    const midX=(x0+p.x)*.5+a*w*.085;
    const midY=(y0+p.y)*.5-w*.08;
    line(x0,y0,midX,midY,shadow+'77',2);
    line(midX,midY,p.x,p.y,fire+'55');
    const step=(t*2.4+eye.id*.37)%1;
    const tx=step<.5?lerp(x0,midX,step*2):lerp(midX,p.x,step*2-1);
    const ty=step<.5?lerp(y0,midY,step*2):lerp(midY,p.y,step*2-1);
    rect(tx,ty,mark,mark,light);
  }

  // Back half of the orbit. Broken horizontal bars keep the silhouette pixel-sharp.
  function arc(back){
    for(let i=0;i<56;i++){
      const a=i*PI/28;
      if((sin(a)<0)!==back)continue;
      if((i+floor(t*11))%7>=5)continue;
      const ax=x+cos(a)*w*orbit,ay=centerY+sin(a)*w*.29+cos(a)*w*.13;
      rect(ax-mark,ay,w*.052,mark,back?shadow:fire+'aa');
      if(i%4===0)rect(ax,ay,mark,1,light);
    }
    const count=f.version>=10?7:5;
    for(let i=0;i<count;i++){
      const a=t*1.66+i*PI*2/count;
      if((sin(a)<0)!==back)continue;
      const ax=x+cos(a)*w*orbit,ay=centerY+sin(a)*w*.29+cos(a)*w*.13;
      rect(ax-mark*1.5,ay-mark,mark*3,mark*2,'#230c32');
      rect(ax-mark,ay-mark*1.45,mark*2,mark*3,shadow);
      rect(ax-mark,ay-mark*.55,mark*2,mark*1.5,fire);
      rect(ax-mark*.4,ay-mark*.72,mark,mark,light);
    }
  }
  arc(true);
  const foot=y+w*.38;
  const angry=run.rage>0;
  bug(x,foot,w,0,0,'giant',f.hit>0,.8+.14*sin(4*t),radio.mouth,angry);

  // Three points of a solar crown and a hot, recessed diamond at its center.
  const brow=foot-w*.66;
  for(const side of [-1,1]){
    const ax=x+side*w*.24;
    for(let i=0;i<4;i++){
      const size=mark*(1+i*.46),px=ax-side*i*mark*.75;
      rect(px-size,brow+(i-3)*mark*1.22,size*2,mark*1.22,shadow);
      rect(px-size*.8,brow+(i-3)*mark*1.22,mark,mark,fire);
    }
    line(ax,brow+mark,x+side*w*.072,brow+mark*2.5,shadow,mark);
    rect(x+side*w*.219-mark,brow+w*.177,mark*2,mark,light);
  }
  for(let i=-3;i<=3;i++){
    const size=mark*(4-abs(i));
    rect(x-size*.5,brow+i*mark-mark, size,mark,shadow);
    if(abs(i)<3)rect(x-size*.31,brow+i*mark-mark,size*.64,mark,fire);
  }
  rect(x-mark*.5,brow-mark*2,mark,mark*2,light);
  arc(false);
  if(f.safe>0)haze(x,centerY,w*.83,cyan,.43,.78);
}
function drawEyes(){
  const f=run.finale;
  for(const e of f.eyes){
    const {x,y,rad}=eyeSpot(e),p=e.remaining/e.life;
    const tint=e.armor?'#91b2ff':e.drift?'#ff489d':'#ff2353';
    const aura=(e.flash||p<.32&&sin(f.age*20)>0)?white:tint;
    haze(x,y,rad*1.9,'#ff1455',.64);
    oval(x,y,rad+2,rad+2,'#230b25');
    oval(x,y,rad,rad,e.armor?'#384f93':'#711236');
    oval(x,y,rad-2,rad-2,'#220c26');
    for(let i=0;i<32*p;i++){
      const a=2*PI*i/32-PI/2;
      rect(x+cos(a)*rad-1,y+sin(a)*rad-1,3,3,aura);
    }
    for(let i=-4;i<=4;i++){
      const ln=11-abs(i)*2;
      rect(x-ln,y+i*2,2*ln+1,2,'#fff9d9');
    }
    oval(x,y,6,6,e.armor?'#758fff':'#fd0b45');rect(x-2,y-4,5,9,ink);rect(x-3,y-4,3,3,white);
    if(e.plated){
      for(let i=0;i<2;i++){
        rect(x-7+i*8,y+rad+4,7,4,'#151735');
        rect(x-6+i*8,y+rad+5,5,2,i===0||e.armor?'#bfeaff':'#453454');
      }
    }
    for(let a of [-1,1])for(let b of [-1,1]){
      const xx=x+a*(rad+3),yy=y+b*(rad+3);
      rect(xx-(a>0?5:0),yy,7,2,white);rect(xx,yy-(b>0?5:0),2,7,white);
    }
  }
}
