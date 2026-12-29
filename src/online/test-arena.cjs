'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const { createArena } = require('./arena.cjs');

const players = [{id:'desktop',name:'Dora'}, {id:'phone',name:'Fetch'}];
const desktop = {w:640,h:360,touch:false};
const phone = {w:320,h:655,touch:true};
const geometry = vm.createContext({
  ArcadeFX: class { mute() {} play() {} },
  best: 0, muted: false, tapMode: false
});
const source = ['world','models','game','boss'].map(file =>
  readFileSync(join(__dirname,'..',file+'.js'),'utf8')
).join('\n');
vm.runInContext(source,geometry);
const project = vm.runInContext(`(r, b, {w,h,touch})=>{
  W=w;H=h;C=round(W/2);Y=round(H*.467);tapMode=touch;run=r;
  const a=r.finale?eyeSpot(b):locate(b);
  return {x:a.x/w,y:(r.finale?a.y:a.mid)/h};
}`,geometry);
const final = vm.runInContext('FINAL',geometry);
function aimAt(arena, snap, player, target, size) {
  return arena.action(player.id,{type:'shoot',...size,...project(snap.r,target,size)});
}
function playerBy(snap,id) { return snap.players.find(player => player.id===id); }

const arena=createArena(players);
const initial=arena.snapshot();
assert(initial.r.command>0);
assert.equal(initial.r.t,0);
assert.equal(initial.events[0].kind,'command');
assert.equal(arena.action(players[0].id,{type:'shoot',x:.5,y:.5,...desktop}),false);
arena.step(8);
const intro=arena.snapshot();
assert.equal(intro.r.t,0);
assert(Math.abs(initial.r.command-intro.r.command-.25)<1e-10,'step clamps backlog');
assert.equal(arena.skip(),true);
assert.equal(arena.skip(),false);

let state=arena.snapshot();
assert.equal(state.r.command,0);
assert.equal(state.events.filter(e=>e.kind==='level').length,1);
assert.equal(state.r.total,10,'eight attackers plus two for the second player');
const lead=state.r.bugs.find(bug=>bug.lead);
const desktopShot=project(state.r,lead,desktop);
const phoneShot=project(state.r,lead,phone);
assert(aimAt(arena,state,players[0],lead,desktop));
assert(aimAt(arena,state,players[1],lead,phone));
assert.equal(aimAt(arena,state,players[0],lead,desktop),false,'each shooter has a cooldown');
assert.equal(aimAt(arena,state,players[1],lead,phone),false);
state=arena.snapshot();
assert.equal(state.r.bugs.find(bug=>bug.lead).hp,lead.hp-2);
assert(state.players.every(player=>player.ammo===23));
const shots=state.events.filter(event=>event.kind==='shot');
assert.deepEqual(shots,[{kind:'shot',by:'desktop',...desktopShot},{kind:'shot',by:'phone',...phoneShot}]);
assert.equal(arena.snapshot().events.length,0);
arena.step(.15);
state=arena.snapshot();
assert(aimAt(arena,state,players[0],lead,desktop));
assert(aimAt(arena,state,players[1],lead,phone));
state=arena.snapshot();
assert.equal(playerBy(state,'desktop').kills,0);
assert.equal(playerBy(state,'phone').kills,1);
assert.equal(playerBy(state,'phone').score,500);
assert.equal(state.r.score,500);
assert.equal(state.r.kills,1);
assert(state.events.some(event=>event.kind==='points'&&event.by==='phone'&&event.points===500));
assert(arena.action(players[0].id,{type:'reload'}));
arena.step(.2);
state=arena.snapshot();
assert(playerBy(state,'desktop').reload>0);
assert.equal(playerBy(state,'phone').reload,0);
assert(arena.remove('desktop'));
assert(!arena.remove('desktop'));
arena.step(.03);
let afterRemove=arena.snapshot();
assert(afterRemove.r.t>state.r.t);
assert.equal(afterRemove.r.hp,state.r.hp);
assert.equal(afterRemove.r.score,state.r.score);
assert.equal(afterRemove.r.total,state.r.total);
assert.equal(afterRemove.players.length,1);
afterRemove.r.bugs.length=0;
assert(arena.snapshot().r.bugs.length>0,'snapshot is detached from match data');

const campaign=createArena(players);
let stage=1, events=0, shotsFired=0, damageTaken=0, bossStartedAt=0;
campaign.skip();
for(let i=0;i<30000;i++){
  campaign.step(.04);
  const snap=campaign.snapshot();
  if(snap.r.wave!==stage){
    assert.equal(snap.r.wave,stage+1);
    assert(snap.events.some(e=>e.kind==='level'&&e.wave===snap.r.wave));
    stage=snap.r.wave;
    assert(snap.players.every(p=>p.ammo===24));
  }
  events+=snap.events.length;
  if(snap.over)break;
  if(snap.r.finale&&!bossStartedAt)bossStartedAt=snap.r.t;
  if(snap.r.finale?.age>=16)break;
  damageTaken=Math.max(damageTaken,100-snap.r.hp);
  for(const player of snap.players){
    const size=player.id==='phone'?phone:desktop;
    const latest=campaign.snapshot();
    events+=latest.events.length;
    const targets=latest.r.finale
      ? latest.r.finale.eyes.filter(eye=>!eye.dead).sort((a,b)=>a.remaining-b.remaining)
      : latest.r.bugs.filter(b=>!b.dead).sort((a,b)=>b.p-a.p);
    const target=targets[0];
    if(latest.r.finale&&target&&target.id%2!==Number(player.id==='phone'))continue;
    if(player.charge>=10&&targets.length>=3)campaign.action(player.id,{type:'pulse',...size});
    else if(target&&player.delay===0&&player.reload===0){
      if(aimAt(campaign,latest,player,target,size))shotsFired++;
    }else if(!target&&player.ammo<14&&player.reload===0){
      campaign.action(player.id,{type:'reload'});
    }
  }
}
const end=campaign.snapshot();
assert.equal(stage,final);
assert.equal(end.r.finale.version,9);
assert.equal(end.over,false);
assert(end.r.finale.scans>0 && end.players.every(p=>p.scans>0));
assert(end.r.kills>300 && end.r.kills===end.players.reduce((sum,p)=>sum+p.kills,0));
assert(end.r.score===end.players.reduce((sum,p)=>sum+p.score,0));
console.log({stage, bossStartedAt:Math.round(bossStartedAt), bossSurvival:end.r.finale.age.toFixed(1), shotsFired, damageTaken,events});
