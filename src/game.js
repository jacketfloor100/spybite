const MAG=24,RELOAD=.92,INTERVAL=.138,CHARGE=10,COMMAND_SECONDS=4.45;
const RAGE_SECONDS=5;
const ownerTiming=[.18,.60,.98,1.28,1.79,2.04];
const fx=new ArcadeFX();
let mode='title',run=null,clock=0,freeze=0,mouse={x:0,y:0,inside:false},firing=false,fireKey=false;
const mix=a=>a[floor(Math.random()*a.length)];
const load=(k,v)=>{try{return localStorage.getItem('spybite.'+k)??v}catch{return v}};
const save=(k,v)=>{try{localStorage.setItem('spybite.'+k,String(v))}catch{}};
best=clamp(parseInt(load('best','0'))||0,0,999999999);
muted=load('silent','0')==='1';fx.mute(muted);
function resetFire(){firing=false;fireKey=false}
let furthest=clamp(parseInt(load('furthest','1'))||1,1,FINAL);
let longest=max(0,parseFloat(load('survival','0'))||0);
// The host deals each line once, then reshuffles. Keep the deck between runs
// but keep audio choices separate from movement and spawn randomness.
const scriptLines=typeof lines==='undefined'?[]:lines;
const voiceDeck=typeof roomDeck==='undefined'?{}:roomDeck;
let voiceRoll;
function pickLine(group,deck=voiceDeck){
  voiceRoll??=randomStream(floor(Math.random()*4294967296));
  const bag=deck[group]??={queue:[],last:null};
  if(!bag.queue.length){
    const ids=scriptLines.filter(c=>group==='preview'||c.group===group).map(c=>c.id);
    for(let i=ids.length-1;i>0;i--){
      const j=floor(voiceRoll()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];
    }
    if(ids.length>1&&ids[0]===bag.last)[ids[0],ids[1]]=[ids[1],ids[0]];
    bag.queue=ids;
  }
  bag.last=bag.queue.shift();
  return scriptLines.find(c=>c.id===bag.last);
}
function speakLine(group){
  const r=run;
  if(!scriptLines.length)return;
  const clip=pickLine(group),boss=!!r.finale;
  const phase=group==='owner'?0:boss?1:clamp(r.phase);
  const rate=group==='owner'?1:boss?.86:1.115-.235*phase;
  const until=r.t+clip.seconds/rate+(boss?.56:.15);
  r.line={id:clip.id,group,started:r.t,until,phase,rate,boss};
  r.quietUntil=until+1.75+voiceRoll()*1.7;
}
function dialogueTick(){
  if(!scriptLines.length)return;
  const r=run,t=r.t;
  if(r.line&&t>=r.line.until)r.line=null;
  if(r.replyAt){
    if(t>=r.replyAt){r.replyAt=0;speakLine('retort')}
    return;
  }
  if(r.line)return;
  if(r.between){
    if(r.wave>=r.ownerDue&&r.between>1.15){
      speakLine('owner');r.ownerDue=r.wave+2+floor(voiceRoll()*3);
    }
    return;
  }
  if(r.finale){
    const version=r.finale.version;
    if(r.bossSpoke!==version&&r.finale.age%EVOLVE>.36&&t>=r.quietUntil){
      r.bossSpoke=version;speakLine('boss');
    }
    return;
  }
  if(t<r.quietUntil||!r.bugs.some(b=>!b.dead))return;
  if(r.intro>0&&r.intro<1.24&&r.greeted!==r.wave){
    r.greeted=r.wave;speakLine('approach');
  }else if(t-r.lastHitAt<.36){
    speakLine('hit');
  }else if(r.intro<=0&&t>=r.quietUntil+2.4){
    speakLine('approach');
  }
}
function startRun(first=1,showIntro=false){
  resetFire();mode='playing';freeze=0;
  run={t:0,score:0,record:best,wave:first-1,kills:0,hp:100,ammo:MAG,charge:0,reload:0,delay:0,
    flinch:0,kick:0,streak:0,streakLeft:0,marker:0,confirmed:false,rage:0,rageAt:0,taunter:'',
    pulse:0,between:0,intro:0,id:0,bugs:[],parts:[],texts:[],tracer:null,hint:0,finale:null};
  Object.assign(run,{line:null,replyAt:0,quietUntil:0,lastHitAt:-10,ownerDue:first,greeted:0,bossSpoke:0});
  run.command=showIntro?COMMAND_SECONDS:0;
  if(showIntro){
    run.wave=first;run.model=roster[first-1];run.phase=(first-1)/(models.length-1);
    radio.command();
  }else nextWave();
}
function skipCommand(){
  if(mode!=='playing'||!run?.command)return;
  resetFire();run.command=0;run.wave--;nextWave();
}
function nextWave(){
  const r=run;r.wave++;r.model=roster[r.wave-1];r.phase=(r.wave-1)/(models.length-1);
  r.between=0;r.spawn=.7;r.intro=1.42;r.order=r.t;
  r.shot=0;r.ammo=MAG;r.reload=0;r.delay=0;r.streakLeft=0;r.streak=0;
  r.bugs=[];r.texts=[];r.parts=[];r.pulse=0;r.hint=0;r.marker=0;r.tracer=null;
  if(r.wave>furthest){furthest=r.wave;save('furthest',furthest)}
  radio.level(r.wave,r.wave===FINAL);
  if(r.wave===FINAL){beginBoss();return;}
  // Restore the original arcade ramp. Let later models add pressure without
  // dragging the 41-stage campaign out to 88 enemies in a single wave.
  const opening=min(10,r.wave),late=max(0,r.wave-opening);
  r.total=6+2*opening+floor(late/5)+(r.model.family==='Sonnet'?2:0);
  r.interval=max(.31,1.11-.092*opening)*(1-.002*late);
  r.limit=min(9,4+floor(opening/2));
  r.left=r.total;
  // The first pair lands where the owner threw it. Later waves can swap sides.
  const leftFirst=!r.t||Math.random()<.5;
  arrive(0,0,'lead');arrive(-1,leftFirst?.43:.27,'bug');arrive(1,leftFirst?.27:.43,'bug');
  fx.play('wave');
}
function arrive(lane,p=0,kind){
  const r=run,level=r.wave,lead=kind==='lead',family=r.model.family;
  if(!r.left)return;
  if(lane===undefined){
    const alleys=r.bugs.some(b=>b.lead)?[-1,-.54,.54,1]:[-1,-.5,0,.5,1];
    const sorted=alleys.map(l=>[l,Math.random()*.65+
      r.bugs.reduce((n,b)=>n+(abs(b.lane-l)<.38?(b.p<.32?3:1):0),0)]).sort((a,b)=>a[1]-b[1]);
    lane=sorted[0][0];
  }
  if(!kind)kind=(level>=3&&(r.total-r.left)%5===3)?'tank':level>=2&&(r.total-r.left)%4===0?'dash':'bug';
  const hp=lead?3+floor(r.phase*11):kind==='tank'?4:kind==='dash'?1:level>4?2:1;
  const duration=lead?max(3.42,6.45-.29*(level-1))*(family==='Instant'?.63:family==='Opus'?1.12:1):
    max(2.65,7.1-(level-1)*.47)*rnd(.89,1.09)*(kind==='dash'?.69:kind==='tank'?1.17:1);
  const b={id:++r.id,lane,p,hp,maxHp:hp,kind,lead,family,sent:r.t,age:lead?0:p?1:0,hit:0,duration,windup:0,bite:0};
  b.duration*=1-max(0,level-10)*(lead?.0025:.0015);
  if(lead){
    if(family==='Opus')b.locks=[3,3];
    if(family==='Haiku')b.pin=0;
    if(family==='Fable')b.mirror=true;
    if(family==='Gov'){b.laser=0;b.jam=0;b.wait=.6}
    if(family==='Mythos'){b.drain=0;b.mark=0;b.wait=.45;b.drainTime=2.25-(level-26)*.03}
  }else if(family==='Sonnet'){
    // Duets form across lanes, then charge together until one is taken out.
    const partner=r.bugs.find(a=>!a.lead&&!a.dead&&!a.twin&&a.lane*b.lane<0);
    if(partner){b.twin=partner.id;partner.twin=b.id}
  }
  r.bugs.push(b);r.left--;return b;
}
// A shared projection for every release. Only distance affects the apparent size.
function leadWidth(near){return min(W*.19,H*.177)+near*min(W*.116,H*.15)}
function blinkStep(b){return floor(b.age/(1.60-.36*run.phase))}
function surgePhase(b){return b.age%(1.85-.8*run.phase)}
function locate(b){
  const m=W/H<1.12,r=run;
  const p=clamp(b.p),near=p/(2.35-1.35*p),k=b.kind==='tank'?1.18:b.kind==='dash'?.87:1;
  if(b.lead){
    const w=leadWidth(near);
    const blink=b.family==='Fable'?(blinkStep(b)%2?-1:1)*.163:0;
    const drift=b.family==='Haiku'?.155*sin(b.age*(3.9+r.phase*1.8)):(blink?.022:.051)*sin(b.age*1.83);
    const x=clamp(C+W*(drift+blink),w*.53+2,W-w*.53-2);
    const y=H*(.57+near*.181);
    const bottom=y-w*(b.bite>0?.028:.009);
    return {x,y,w,bottom,mid:bottom-w*.38};
  }
  const far=max(21,min(W*.042,H*.084)),wide=min(W*(m?.245:.166),H*.31);
  const w=lerp(far,wide,near)*k;
  const laneScale=m?lerp(.29,.377,near):lerp(.2,.36,Math.sqrt(near));
  let dx=b.lane*laneScale;
  dx+=(b.kind==='dash'?.044:.013)*sin(b.age*(b.kind==='dash'?5:2.5)+b.id)*(.6+near*.4);
  const x=clamp(C+W*dx,w*.49+2,W-w*.49-2);
  const y=Y+H*lerp(.034,m?.234:.306,near)+sin(b.id*21+2)*2;
  const bottom=y-w*(b.bite>0?.08:.013);
  return {x,y,w,bottom,mid:bottom-w*.38};
}
function award(amount){
  const r=run;
  r.score+=amount;if(r.score>best){best=r.score;save('best',best)}
}
function damage(n){
  const r=run;
  r.flinch=.38;r.hp=max(0,r.hp-n);fx.play('hurt');
  if(!r.hp){
    mode='over';radio.stop();save('best',best);fx.play('over');resetFire();
    r.replyAt=0;speakLine('death');
    if(r.finale)save('survival',longest);
  }
}
function showText(str,x,y,color=gold,size=1,life=.62){
  run.texts.push({str,x,y,color,size,life,remaining:life});
}
function burst(x,y,w,n,colors){
  for(let i=0;i<n;i++){
    const life=rnd(.17,.56),ang=rnd(0,2*PI),velocity=rnd(20,160)*(w/220+.64);
    run.parts.push({x:x+rnd(-w*.14,w*.14),y:y+rnd(-w*.11,w*.11),dx:cos(ang)*velocity,dy:sin(ang)*velocity-36,
      s:rnd(1.2,3.5+w*.024),c:mix(colors),life,remaining:life});
  }
}
function kill(b,emp=false){
  const r=run;if(b.dead)return;
  const {x,mid,w}=locate(b);
  b.dead=true;r.kills++;
  if(b.twin>0&&!emp){
    const other=r.bugs.find(a=>!a.dead&&a.id===b.twin);
    if(other){
      other.twin=-1;other.stun=.83;other.windup=0;
      other.p=max(0,other.p-.105);
    }
  }
  if(!emp){
    r.streak=r.streakLeft>0?r.streak+1:1;r.streakLeft=1.65;
    r.charge=min(CHARGE,r.charge+1);
  }
  const point=(b.lead?500:b.kind==='tank'?300:b.kind==='dash'?150:100)*(emp?1:min(5,1+floor(r.streak/3)));
  award(point);
  burst(x,mid,w,emp?19:b.lead?45:27,emp?['#83e9ff',white,cyan,'#4598ff']:[gold,'#ff702a','#e3462e',white,'#ff9642']);
  showText('+'+point,x,mid-w*.23,emp?cyan:gold,w>77?2:1);
  if(!emp){fx.play('kill');freeze=.024;}
}
function reload(){
  const r=run;
  if(mode!=='playing'||r.command||r.ammo>=MAG||r.reload>0||r.between>0)return;
  r.reload=RELOAD;fx.play('reload');
}
function lockSpot(b,i){
  const a=locate(b),s=i?1:-1;
  return {x:a.x+s*a.w*.57,y:a.mid-a.w*(.34+s*.048*sin(b.age*4.5)),rad:clamp(a.w*.135,9,14)};
}
function breakLock(b,i,direct){
  const r=run,spot=lockSpot(b,i);
  r.lastHitAt=r.t;
  b.locks[i]=direct?0:b.locks[i]-1;
  r.marker=.12;r.confirmed=false;
  b.flash=.12;
  burst(spot.x,spot.y,22,b.locks[i]?4:16,[white,gold,'#ffc01f']);
  fx.play('hit');
  if(!b.locks[0]&&!b.locks[1]){b.stun=.38;b.windup=0;b.open=.48}
}
function interceptLock(x,y){
  const b=run.bugs.find(a=>!a.dead&&a.locks);
  if(!b)return false;
  for(const i of [0,1])if(b.locks[i]){
    const spot=lockSpot(b,i);
    if(Math.hypot(x-spot.x,y-spot.y)<spot.rad+(tapMode?8:2)){
      breakLock(b,i,true);return true;
    }
  }
  return false;
}
function strike(b,x){
  run.lastHitAt=run.t;
  if(b.locks?.some(Boolean)){
    const near=x<locate(b).x?0:1;
    breakLock(b,b.locks[near]?near:1-near,false);
    return;
  }
  if(b.lead&&b.family==='Haiku')b.pin=.27;
  if(b.laser>0&&++b.jam===2){b.laser=0;b.wait=1.65;b.open=.55}
  b.hp--;run.marker=.15;run.confirmed=b.hp<=0;
  if(run.confirmed)kill(b);
  else{
    b.p=max(0,b.p-(b.lead?.007:.026));b.hit=b.lead?.05:.085;b.windup=0;
    burst(x,mouse.y,25,12,[white,gold,'#ff7e2e']);fx.play('hit');
  }
}
function shoot(){
  const r=run;
  if(mode!=='playing'||r.command||r.delay>0||r.reload>0||r.between>0)return;
  if(!r.ammo){reload();return}
  const {x,y}=mouse;
  r.ammo--;r.shot++;r.delay=INTERVAL;r.kick=1;fx.play('shot');
  r.tracer={x,y,life:.077};
  if(r.finale){shootEye(x,y);if(!r.ammo)reload();return;}
  if(interceptLock(x,y)){if(!r.ammo)reload();return}
  let chosen=null,dist=Infinity;
  // Test the body, arms and feet separately. Prefer a direct hit over nearby touch padding.
  for(let b of r.bugs){
    if(b.dead)continue;
    const p=locate(b),ax=abs(p.x-x),ay=p.bottom-y,w=p.w,u=w/16;
    const pad=tapMode?max(5,13-u):max(2,5-u);
    const d=min(max(ax-u*6.7,ay-u*11,u*1.7-ay),max(ax-u*8.5,ay-u*7.35,u*3.6-ay),max(ax-u*5.7,ay-u*3.25,-ay-u*.45));
    const rank=max(0,d)-b.p*1.5-(b.lead?0:2);
    if(d<=pad&&rank<dist){dist=rank;chosen=b;}
  }
  if(chosen)strike(chosen,x);
  else{
    // A phantom never absorbs shots meant for real enemies.
    const caster=r.bugs.find(b=>b.mirror&&!b.dead);
    if(caster){
      const a=locate(caster);
      if(abs(2*C-a.x-x)<a.w*.51&&abs(a.mid-y)<a.w*.38){
        caster.mirror=false;burst(x,y,33,16,['#c28aff',white,'#ff60f0']);fx.play('hit');
      }
    }
    burst(x,y,10,6,['#53baff','#67eeff',white]);
  }
  if(!r.ammo)reload();
}
function taunt(name=''){
  const r=run;
  if(mode!=='playing'||r.command||r.between>0||r.rage>0)return false;
  r.rage=RAGE_SECONDS;r.rageAt=r.t;r.taunter=name;
  r.line=null;r.replyAt=r.t+1.68;
  fx.play('taunt');
  return true;
}
function pulse(){
  if(mode!=='playing')return;
  const r=run;if(r.command||r.between>0)return;
  if(r.charge<CHARGE){r.hint=1;fx.play('empty');return;}
  if(!r.finale&&!r.bugs.some(b=>!b.dead))return;
  r.charge=0;r.pulse=.58;r.hint=0;fx.play('pulse');
  if(r.finale){disrupt();return;}
  for(let b of r.bugs)kill(b,true);
  r.spawn=max(1.0,r.spawn);
}
function abilityTick(b,dt){
  if(b.wait===undefined)return;
  if(b.wait>0){b.wait=max(0,b.wait-dt);return}
  if(b.family==='Gov'){
    if(!b.laser){b.laser=1.55;b.jam=0;fx.play('click')}
    b.laser=max(0,b.laser-dt);
    if(!b.laser){
      b.wait=1.75;b.fired=.2;
      showText('-12 HP',C,H*.64,'#ff8597',2);damage(12);
    }
  }else if(b.family==='Mythos'){
    if(!b.mark){
      const victim=run.bugs.find(a=>!a.lead&&!a.dead);
      if(!victim)return;
      b.mark=victim.id;b.drain=b.drainTime;fx.play('click');
    }
    const victim=run.bugs.find(a=>a.id===b.mark&&!a.dead);
    if(!victim){b.mark=0;b.drain=0;b.wait=1.12;b.open=.45;return}
    b.drain=max(0,b.drain-dt);
    if(!b.drain){
      b.mark=0;b.wait=1.5;b.fired=.22;
      b.hp=min(b.maxHp,b.hp+3);
      const a=locate(victim);
      showText('-9 HP',a.x,a.mid,'#ff8597',2);damage(9);
    }
  }
}
function advanceSpy(b,dt,attackDt){
  b.hit=max(0,b.hit-dt);b.bite=max(0,b.bite-dt);
  for(const k of ['open','flash','fired','pin','stun'])if(b[k]>0)b[k]=max(0,b[k]-dt);
  if(b.stun>0)return 0;
  const before=b.age;
  if(!b.pin)b.age+=attackDt;
  if(b.lead){
    if(b.family==='Fable'&&blinkStep(b)!==floor(before/(1.60-.36*run.phase)))b.mirror=true;
    abilityTick(b,attackDt);
    if(b.family==='Instant'){
      const step=surgePhase(b);
      return attackDt*(step<.57?.45:step<1.10?2.9:1);
    }
  }
  return attackDt*(b.twin>0?1.22+.18*run.phase:1);
}
function update(dt){
  const r=run;
  if(r.command>0){
    if(r.command<=dt)skipCommand();
    else{
      const was=r.command;r.command-=dt;
      if(ownerTiming.some(at=>COMMAND_SECONDS-was<at&&COMMAND_SECONDS-r.command>=at))fx.play('click');
      if(was>1.02&&r.command<=1.02)fx.play('pulse');
    }
    return;
  }
  if(freeze>0){freeze-=dt;return;}
  r.t+=dt;
  for(let k of ['delay','flinch','marker','pulse','streakLeft','intro','hint'])r[k]=max(0,r[k]-dt);
  r.kick=max(0,r.kick-6*dt);
  if(r.tracer)r.tracer.life-=dt;
  for(let a of r.parts){a.x+=a.dx*dt;a.y+=a.dy*dt;a.dy+=380*dt;a.remaining-=dt;}
  for(let a of r.texts){a.y-=dt*29;a.remaining-=dt;}
  r.parts=r.parts.filter(p=>p.remaining>0);r.texts=r.texts.filter(p=>p.remaining>0);
  if(r.reload>0){
    r.reload=max(0,r.reload-dt);
    if(!r.reload)r.ammo=MAG;
  }
  if(r.between>0){
    dialogueTick();
    r.between=max(0,r.between-dt);if(!r.between)nextWave();
    return;
  }
  // Only the attackers run faster. Reloads, EMP protection and survival use game time.
  const attackDt=dt+min(dt,r.rage);
  r.rage=max(0,r.rage-dt);
  if(r.rage<1e-9)r.rage=0;
  if(firing||fireKey)shoot();
  if(r.finale){advanceBoss(dt,attackDt);if(mode==='playing'){dialogueTick();radio.approach(r)}return;}
  r.bugs=r.bugs.filter(b=>!b.dead);
  if(!r.bugs.length&&!r.left){
    r.between=2.15;r.healed=min(10,100-r.hp);r.hp+=r.healed;r.reload=0;
    save('best',best);furthest=max(furthest,min(FINAL,r.wave+1));save('furthest',furthest);fx.play('wave');
    return;
  }
  if(!r.bugs.length)r.spawn=min(.41,r.spawn);
  r.spawn-=attackDt;
  if(r.left&&r.spawn<=0&&r.bugs.length<r.limit){
    arrive();r.order=r.t;r.spawn=rnd(.84,1.12)*r.interval;
  }
  for(let b of r.bugs){
    const travel=advanceSpy(b,dt,attackDt);
    if(!r.hp)return;
    if(b.stun>0)continue;
    if(b.hit<=0){
      // Once at the edge, leave biting room. A waiting spy closes the gap when its neighbor dies.
      let proposed=min(1,b.p+travel/b.duration);
      if(proposed>.76){
        const blocked=!b.lead&&r.bugs.some(other=>other!==b && !other.lead && other.p>.76 &&
          abs(b.lane-other.lane)<(W/H<1.12?1.01:.8) &&
          (other.p>b.p||other.p===b.p&&other.id<b.id));
        if(blocked)proposed=b.p>.76?b.p:.76;
      }
      b.p=proposed;
    }
    if(b.p===1){
      b.windup+=dt;
      if(b.windup>(b.lead&&b.family==='Gov'?.34:.73)){
        const amount=b.lead?(b.family==='Mythos'?28:14):b.kind==='tank'?21:b.kind==='dash'?9:14;
        b.bite=.24;b.windup=-.72;
        const a=locate(b);showText('-'+amount+' HP',a.x,max(66,a.bottom-a.w*(b.lead?.91:.74)-44),'#ff8597',W<465?1:2,.54);
        damage(amount);if(!r.hp)return;
      }
    }
  }
  dialogueTick();radio.approach(r);
}
