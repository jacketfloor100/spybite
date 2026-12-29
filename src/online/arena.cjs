'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const sources = ['world', 'models', 'game', 'boss'];
const engine = new vm.Script(typeof PACKED_SOURCE==='string'?PACKED_SOURCE:sources.map(name =>
  readFileSync(join(__dirname, '..', name + '.js'), 'utf8')
).join('\n'), { filename: 'arena-engine.js' });

const MATCH = new vm.Script(`
  const SERVER_W=640, SERVER_H=360, MAX_STEP=1/120;
  const playerState=new Map();
  const weaponFields=['ammo','charge','delay','reload','shot','streak','streakLeft','marker','confirmed','hint','kick'];
  let actor=null, point=null, dryFireAt=new Map(), playersAtWave=1;
  function viewport(w=SERVER_W,h=SERVER_H,touch=false){
    W=w;H=h;C=round(w/2);Y=round(h*.467);tapMode=touch;
  }
  function pos(x,y){
    return {x:clamp(x/W),y:clamp(y/H)};
  }
  function emit(kind,extra={}){
    const location=point||(actor?{x:actor.x,y:actor.y}:{x:.5,y:.5});
    pushEvent({kind,by:actor?.id??null,...location,...extra});
  }
  function newPlayer(id,name){
    return {id,name,x:.5,y:.487,w:SERVER_W,h:SERVER_H,touch:false,inside:false,
      score:0,kills:0,scans:0,ammo:MAG,charge:0,delay:0,reload:0,shot:0,
      streak:0,streakLeft:0,marker:0,confirmed:false,hint:0,kick:0};
  }
  function copyWeapon(from,to){
    for(const field of weaponFields)to[field]=from[field];
  }
  function tickWeapons(dt){
    for(const p of playerState.values()){
      for(const k of ['delay','marker','hint','streakLeft'])p[k]=max(0,p[k]-dt);
      p.kick=max(0,p.kick-6*dt);
      if(p.reload>0){
        p.reload=max(0,p.reload-dt);
        if(!p.reload)p.ammo=MAG;
      }
    }
  }
  function morePlayers(){return max(0,playersAtWave-1);}
  const soloArrive=arrive;
  arrive=function(...args){
    const bug=soloArrive(...args);
    if(bug&&morePlayers()){
      const extra=morePlayers();
      // Rounded health used to give three shooters the same targets as a duo.
      const scale=bug.lead?1+extra*.33+max(0,extra-1)*.2:1+extra*.25+max(0,extra-1)*.18;
      bug.hp=bug.maxHp=Math.ceil(bug.hp*scale);
      bug.duration/=1+extra*.075+max(0,extra-1)*.065;
    }
    return bug;
  };
  const soloNextWave=nextWave;
  nextWave=function(){
    playersAtWave=max(1,playerState.size);
    soloNextWave();
    for(const p of playerState.values()){
      const charge=p.charge;
      copyWeapon(run,p);
      p.charge=charge;
      p.kick=0;p.confirmed=false;
    }
    if(!run.finale){
      const extra=morePlayers();
      const more=extra*Math.ceil(run.total*.2);
      run.total+=more;
      run.left+=more;
      run.interval/=1+.23*extra+.13*max(0,extra-1);
      run.limit+=extra;
    }
    dryFireAt.clear();
  };
  const soloScatterEye=scatterEye;
  scatterEye=function(f){
    soloScatterEye(f);
    if(morePlayers()&&f.serial%max(2,5-morePlayers())===0)soloScatterEye(f);
  };

  // The client reconstructs short-lived visual effects from target positions and alerts.
  burst=function(){};
  showText=function(str,x,y){
    if(str.startsWith('+'))emit('points',{...pos(x,y),points:Number(str.slice(1))});
    else if(str.startsWith('-'))emit('damage',{...pos(x,y),damage:parseInt(str.slice(1),10)});
    else if(str==='IMMUNE')emit('immune',pos(x,y));
  };
  const soloKill=kill;
  kill=function(b,emp){
    const a=locate(b);
    point=pos(a.x,a.mid);
    try{
      soloKill(b,emp);
      if(b.dead&&emp)emit('kill',{silent:true,emp:true});
    }finally{
      point=null;
      // A hit must not freeze the other shooters' cooldowns or the match clock.
      freeze=0;
    }
  };
  const soloBreakEye=breakEye;
  breakEye=function(e,emp){
    const {x,y}=eyeSpot(e);
    point=pos(x,y);
    try{
      soloBreakEye(e,emp);
      if(e.dead&&actor)actor.scans++;
      if(e.dead&&emp)emit('kill',{silent:true,emp:true,eye:true});
    }finally{point=null;}
  };
  const soloDamage=damage;
  damage=function(n){
    soloDamage(n);
    if(run.hp===0)for(const p of playerState.values())p.kick=0;
  };
  const playSound=(kind)=>emit(kind);

  function skip(){
    if(mode!=='playing'||!run.command)return false;
    skipCommand();
    return true;
  }
  function step(seconds){
    if(!Number.isFinite(seconds)||seconds<=0||mode!=='playing')return;
    const dt=clamp(seconds,0,.25);
    const count=Math.ceil(dt/MAX_STEP);
    const tick=dt/count;
    for(let i=0;i<count&&mode==='playing';i++){
      if(!run.command)tickWeapons(tick);
      const wasBetween=run.between>0;
      update(tick);
      if(!wasBetween&&run.between>0)for(const p of playerState.values())p.reload=0;
      // Shared placeholders are never used for player cooldowns or shot trails.
      run.tracer=null;
    }
  }
  function setAim(player,data){
    if(Number.isFinite(data.x)&&Number.isFinite(data.y)){
      player.x=clamp(data.x);player.y=clamp(data.y);player.inside=true;
    }
    if(Number.isInteger(data.w)&&Number.isInteger(data.h)&&
       data.w>=320&&data.w<=4096&&data.h>=270&&data.h<=4096){
      player.w=data.w;player.h=data.h;
    }
    if(typeof data.touch==='boolean')player.touch=data.touch;
  }
  function action(id,data){
    const player=playerState.get(id);
    if(!player||!data||mode!=='playing')return false;
    const type=data.type;
    if(type==='taunt'){
      actor=player;
      try{return taunt(player.name)}finally{actor=null}
    }
    if(type!=='aim'&&type!=='shoot'&&type!=='reload'&&type!=='pulse')return false;
    setAim(player,data);
    if(type==='aim')return true;
    if(run.command||run.between>0)return false;
    if(type==='shoot'&&(player.delay>0||player.reload>0))return false;
    // Empty pulse attempts may play a sound, so rate-limit them as well.
    if(type==='pulse'&&player.charge<CHARGE){
      if(run.t<(dryFireAt.get(id)??-Infinity))return false;
      dryFireAt.set(id,run.t+.30);
    }
    actor=player;
    viewport(player.w,player.h,player.touch);
    mouse={x:min(W-1,player.x*W),y:min(H-1,player.y*H),inside:player.inside};
    const shared={score:run.score,kills:run.kills};
    copyWeapon(run,shared);
    copyWeapon(player,run);
    run.score=player.score;run.kills=player.kills;
    const previousScore=player.score,previousKills=player.kills;
    try{
      if(type==='shoot')shoot();
      else if(type==='reload')reload();
      else pulse();
    }finally{
      copyWeapon(run,player);
      player.score=run.score;player.kills=run.kills;
      copyWeapon(shared,run);
      run.score=shared.score+(player.score-previousScore);
      run.kills=shared.kills+(player.kills-previousKills);
      run.tracer=null;
      actor=null;point=null;
      viewport();
    }
    return true;
  }
  function remove(id){
    dryFireAt.delete(id);
    return playerState.delete(id);
  }
  function snapshot(publish=true){
    const { parts,texts,tracer,...r }=run;
    return {r,players:[...playerState.values()],over:mode==='over',events:publish?takeEvents():[]};
  }

  viewport();
  for(const {id,name} of initialPlayers)playerState.set(id,newPlayer(id,name));
  soundBus.play=playSound;
  startRun(1,true);
  exportsApi({step,action,remove,skip,snapshot});
`, { filename: 'arena-online.js' });

function createArena(players,roomDeck={}) {
  if (!Array.isArray(players) || players.length === 0) {
    throw new TypeError('createArena requires at least one player');
  }
  const ids = new Set();
  const initialPlayers = players.map(({ id, name }) => {
    if (typeof id !== 'string' || !id || typeof name !== 'string' || ids.has(id)) {
      throw new TypeError('Every arena player needs a unique string id and a string name');
    }
    ids.add(id);
    return { id, name };
  });
  const events = [];
  const soundBus = { play() {} };
  let implementation;
  const pushEvent = event => {
    if (events.length < 512) events.push(event);
  };
  const context = vm.createContext({
    lines:require('../vox/lines.json'),roomDeck,
    initialPlayers, pushEvent, takeEvents: () => events.splice(0), soundBus,
    exportsApi: value => { implementation = value; },
    ArcadeFX: class {
      mute() {}
      play(kind) { soundBus.play(kind); }
    },
    radio: {
      command() { pushEvent({ kind: 'command', by: null, x: .5, y: .5 }); },
      level(wave, finale) { pushEvent({ kind: 'level', wave, finale, by: null, x: .5, y: .5 }); },
      stop() {}, approach() {}
    },
    best: 0, muted: false, tapMode: false, white: '#fff', gold: '#ffd000', cyan: '#0ff'
  });
  engine.runInContext(context);
  MATCH.runInContext(context);
  return {
    step(seconds) { implementation.step(seconds); },
    action(id, data) { return implementation.action(id, data); },
    remove(id) { return implementation.remove(id); },
    skip() { return implementation.skip(); },
    snapshot(publish=true) { return JSON.parse(JSON.stringify(implementation.snapshot(publish))); }
  };
}

module.exports = { createArena };
