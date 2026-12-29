'use strict';
const assert = require('node:assert/strict');
const { createArena } = require('./arena.cjs');

const team = [{id:'one',name:'Max'}, {id:'two',name:'Muse'}];
const close = (actual, expected) => assert(Math.abs(actual-expected)<1e-8, `${actual} differs from ${expected}`);
const taunt = (arena,id) => arena.action(id,{type:'taunt'});
function elapsed(arena, seconds) {
  while(seconds>1e-10){
    const dt=Math.min(.25,seconds);
    arena.step(dt);
    seconds-=dt;
  }
}

const arena=createArena(team);
const control=createArena(team);
assert.equal(taunt(arena,'one'),false,'intro blocks taunts');
assert(!arena.snapshot().events.some(event=>event.kind==='taunt'));
arena.skip();
control.skip();
let before=arena.snapshot();
assert.equal(taunt(arena,'unknown'),false);
assert.equal(taunt(arena,'one'),true);
let after=arena.snapshot();
assert.equal(after.r.rage,5);
assert.equal(after.r.taunter,'Max');
assert.deepEqual(after.players,before.players);
assert.equal(after.r.score,before.r.score);
assert.equal(after.r.kills,before.r.kills);
assert.equal(after.r.hp,before.r.hp);
assert.equal(after.events.filter(event=>event.kind==='taunt').length,1);
assert.equal(after.events.find(event=>event.kind==='taunt').by,'one');
assert.equal(taunt(arena,'one'),false);
assert.equal(taunt(arena,'two'),false);
elapsed(arena,.25);
elapsed(control,.25);
const active=arena.snapshot();
const normal=control.snapshot();
const lead=state=>state.r.bugs.find(bug=>bug.lead);
close(lead(active).p,2*lead(normal).p);
close(active.r.t,normal.r.t);
close(active.r.rage,4.75);
assert(!active.events.some(event=>event.kind==='taunt'));
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=['world','models','game','boss'].map(name=>
  fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')).join('\n');
const context=vm.createContext({ArcadeFX:class{mute(){}},best:0,muted:false,tapMode:false});
vm.runInContext(source,context);
const select=vm.runInContext(`(r,b)=>{
  W=640;H=360;C=320;Y=168;run=r;
  const aim=r.finale?eyeSpot(b):locate(b);
  return {type:'shoot',x:aim.x/W,y:(r.finale?aim.y:aim.mid)/H,w:W,h:H};
}`,context);
const final=vm.runInContext('FINAL',context);
function defend(arena, predicate=()=>true, keepOne=false){
  for(const member of team){
    const snapshot=arena.snapshot();
    if(snapshot.over)return;
    const bugs=snapshot.r.bugs.filter(bug=>!bug.dead);
    if(keepOne && !snapshot.r.left && bugs.length<=1)return;
    // This test needs to reach the endless encounter. Spend available EMPs
    // in crowded waves and focus the two guns on the closest threat.
    if(!keepOne&&bugs.length>=5&&snapshot.players.find(p=>p.id===member.id).charge>=10){
      arena.action(member.id,{type:'pulse'});continue;
    }
    bugs.sort((a,b)=>b.p-a.p);
    const target=bugs.find(predicate);
    if(target)arena.action(member.id,select(snapshot.r,target));
  }
}
for(let i=0;i<94;i++){
  defend(arena,bug=>bug.p>.42,true);
  elapsed(arena,.05);
}
assert.equal(taunt(arena,'two'),false);
elapsed(arena,.1);
after=arena.snapshot();
assert.equal(after.r.rage,0);
assert.equal(after.over,false);
assert.equal(taunt(arena,'two'),true);
after=arena.snapshot();
assert.equal(after.r.rage,5);
assert.equal(after.r.taunter,'Muse');
assert.equal(after.events.filter(event=>event.kind==='taunt').length,1);
elapsed(arena,40);
assert.equal(arena.snapshot().over,true);
assert.equal(taunt(arena,'one'),false);
assert(!arena.snapshot().events.some(event=>event.kind==='taunt'));
console.log('Taunt checks passed for intro, attribution, shared cooldown, speed, clock, and defeat');

function reachBoss(){
  const match=createArena(team);
  match.skip();
  for(let i=0;i<20000;i++){
    const current=match.snapshot();
    assert.equal(current.over,false,'test team survives to boss');
    if(current.r.wave===final) return match;
    defend(match);
    elapsed(match,.05);
  }
  assert.fail('test team did not reach final stage');
}
const boss=reachBoss();
const idleBoss=reachBoss();
const ageBefore=boss.snapshot().r.finale.age;
const idleAgeBefore=idleBoss.snapshot().r.finale.age;
assert.equal(taunt(boss,'two'),true);
elapsed(boss,.8);
elapsed(idleBoss,.8);
const sped=boss.snapshot();
const idle=idleBoss.snapshot();
close(sped.r.finale.age-ageBefore,.8);
close(idle.r.finale.age-idleAgeBefore,.8);
assert(sped.r.finale.eyes.length>0,'rage brings first boss scan forward');
assert.equal(idle.r.finale.eyes.length,0);
assert.equal(sped.r.finale.version,idle.r.finale.version);
assert.equal(sped.r.finale.scans,0);
assert.equal(sped.r.hp,100);
console.log('Boss rage speeds up scan spawning while the survival clock advances normally');
