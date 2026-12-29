const screenCanvas=document.getElementById('screen'),stage=document.getElementById('playfield'),layer=document.getElementById('actions');
const statusLine=document.getElementById('status'),actions=new Map();
const projectLinks=document.getElementById('project-links');
const nicknameDialog=document.getElementById('nickname-dialog');
const nicknameInput=document.getElementById('nickname-input');
const nicknameAlert=document.getElementById('nickname-error');
const captions={help:'How to play',back:'Back',start:'Start campaign',levels:'Level select',boss:'Play Model 7',prev:'Previous page',next:'Next page',pause:'Pause',resume:'Resume',home:'Main menu',retry:'Retry',pulse:'EMP',reload:'Reload'};
let lastStatus='',pointer=null,usingKeys=false,then=0,needsRedraw=true;
tapMode=matchMedia('(pointer:coarse)').matches;
function showNicknameIssue(message=''){
  nicknameAlert.textContent=message;
  nicknameInput.setAttribute('aria-invalid',String(Boolean(message)));
}
function openNickname(){
  if(!nicknameDialog?.showModal||nicknameDialog.open)return;
  const editing=Boolean(coop.profile);
  nicknameInput.value=coop.profile;
  showNicknameIssue();
  document.getElementById('nickname-title').textContent=editing?'Change your nickname':'Choose a nickname';
  document.getElementById('nickname-secondary').textContent=editing?'Cancel':'Use a guest name';
  document.getElementById('nickname-submit').textContent=editing?'Save nickname':'Continue';
  nicknameDialog.showModal();
}
function acceptNickname(name){
  const firstVisit=!coop.profile;
  rememberNickname(name);
  nicknameDialog.close();
  if(firstVisit)loadRoute();
  renderNow();
}
if(nicknameDialog){
  document.getElementById('nickname-form').addEventListener('submit',event=>{
    event.preventDefault();
    const name=normalizeNickname(nicknameInput.value),issue=nicknameIssue(name);
    if(issue){showNicknameIssue(issue);nicknameInput.focus();return}
    acceptNickname(name);
  });
  nicknameInput.addEventListener('input',()=>showNicknameIssue());
  document.getElementById('nickname-secondary').addEventListener('click',()=>{
    if(coop.profile)nicknameDialog.close();
    else acceptNickname(playerName());
  });
  nicknameDialog.addEventListener('cancel',event=>{
    if(coop.profile)return;
    event.preventDefault();
    acceptNickname(playerName());
  });
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  const width=max(w/h*360,320),height=width*h/w;
  W=round(width);H=round(height);S=min(W/545,H/360);
  C=round(W/2);Y=round(H*.467);
  screenCanvas.width=W;screenCanvas.height=H;
  g=screenCanvas.getContext('2d',{alpha:false});g.imageSmoothingEnabled=false;
  mouse.x=C;mouse.y=round(H*.487);mouse.inside=false;hover='';
  if(run)run.tracer=null;
  city();rooftop();needsRedraw=true;renderNow();
}
function doPause(){
  if(mode==='playing'){
    mode='paused';radio.pause();resetFire();save('best',best);
    if(run.finale)save('survival',longest);
  }
}
function setSilent(value){
  muted=value;fx.mute(muted);radio.mute();save('silent',muted?1:0);
}
function activate(id){
  if(id==='nickname'){openNickname();return}
  if(id==='shareScore'){shareRun();return}
  if(mode!=='paused'||id!=='sound')fx.unlock();
  hover='';held='';focusId='';
  if(netActions(id)){if(id!=='release'&&id!=='taunt')fx.play('click');renderNow();return}
  if(id==='start')startRun(1,true);
  else if(id==='release')skipCommand();
  else if(id==='retry')startRun(run.wave);
  else if(id==='boss')startRun(FINAL,true);
  else if(id==='levels'){mode='levels';levelPage=0;fx.play('click')}
  else if(id==='prev'||id==='next'){levelPage=(levelPage+pages+(id==='prev'?-1:1))%pages;fx.play('click')}
  else if(/^level[0-9]+$/.test(id))startRun(Number(id.slice(5)),true);
  else if(id==='sound'){setSilent(!muted);fx.play('click')}
  else if(id==='jukebox'){
    radio.previewFrom=mode;radio.silenceVoice();radio.preview=null;mode='jukebox';
    if(radio.track<0)radio.play(0);
  }
  else if(id==='music'){
    if(!radio.musicOn&&muted)setSilent(false);
    radio.setMusic(!radio.musicOn);fx.play('click');
  }
  else if(id==='voice'){
    if(muted)setSilent(false);
    radio.sample();
  }
  else if(/^song\d+$/.test(id)){
    const i=Number(id.slice(4));
    if(muted)setSilent(false);
    if(!radio.musicOn){radio.track=i;radio.setMusic(true)}
    else if(radio.track!==i||!radio.player)radio.play(i);
  }
  else if(id==='skip')radio.next();
  else if(id==='fullscreen'){
    const op=document.fullscreenElement?document.exitFullscreen?.():stage.requestFullscreen?.();
    op?.catch(()=>{});fx.play('click');
  }else if(id==='pause'||id==='resume'){if(mode==='playing')doPause();else if(mode==='paused'){mode='playing';radio.resume();fx.play('click')}}
  else if(id==='home'){mode='title';radio.stop();run=null;resetFire();fx.play('click')}
  else if(id==='help'){mode='help';fx.play('click')}
  else if(id==='back'){
    if(mode==='jukebox'&&radio.previewFrom==='paused'){
      radio.silenceVoice();radio.preview=null;mode='paused';radio.pause();
    }else{if(mode==='jukebox')radio.stop();mode='title';fx.play('click')}
  }
  if(mode==='paused'&&id==='fullscreen')radio.pause();
  else if(id==='reload')reload();
  else if(id==='pulse')pulse();
  else if(id==='taunt')taunt();
  renderNow();
}
function labelFor(id){
  if(id==='nickname')return 'Change nickname (@'+coop.profile+')';
  if(id==='shareScore')return 'Share score';
  if(id==='pause'&&coop.live)return 'Match menu';
  if(id==='launch'&&coop.members.length===1)return 'Start solo';
  if(clubLabels[id])return clubLabels[id];
  if(id==='release')return 'Skip introduction';
  if(id==='taunt')return run.rage>0?'Rage active. Claude attacks twice as fast.':'Taunt Claude (T) — shout “Fuck Claude!” and double enemy speed for 5 seconds';
  if(id==='jukebox')return 'Jukebox';
  if(id==='voice')return 'Play a random voice line';
  if(id==='music')return radio.musicOn?'Turn music off':'Turn music on';
  if(/^song\d+$/.test(id))return 'Play '+songNames[+id.slice(4)];
  if(/^level[0-9]+$/.test(id)){const m=roster[Number(id.slice(5))-1];return 'Level '+m.level+' · '+m.name+' · '+m.date+' · '+m.trait+'. '+m.tip;}
  if(id==='retry')return run.finale?'Retry Model 7':'Retry level '+run.wave;
  return id==='sound'?(muted?'Turn sound on':'Mute sound'):id==='fullscreen'?(expanded?'Exit fullscreen':'Fullscreen'):captions[id];
}
function syncControls(){
  if(projectLinks)projectLinks.hidden=mode!=='title';
  tidyFields();
  for(const [id,b] of actions)if(!buttons[id]){b.remove();actions.delete(id);}
  for(const id in buttons){
    const [x,y,w,h]=buttons[id],label=labelFor(id);
    let b=actions.get(id);
    if(!b){
      b=document.createElement('button');b.type='button';b.dataset.action=id;actions.set(id,b);
      b.addEventListener('pointerenter',()=>{hover=id;needsRedraw=true});
      b.addEventListener('pointerleave',()=>{if(hover===id)hover='';held='';needsRedraw=true});
      b.addEventListener('focus',()=>{if(usingKeys)focusId=id;needsRedraw=true});
      b.addEventListener('blur',()=>{if(focusId===id)focusId='';needsRedraw=true});
      b.addEventListener('pointerdown',()=>{held=id;needsRedraw=true});
      b.addEventListener('click',()=>{b.blur();activate(id)});
      layer.appendChild(b);
    }
    if(b.title!==label){b.title=label;b.setAttribute('aria-label',label)}
    const xywh=[x,y,w,h,W,H].join(',');
    if(b.dataset.box!==xywh){
      b.dataset.box=xywh;
      b.style.cssText='left:'+x/W*100+'%;top:'+y/H*100+'%;width:'+w/W*100+'%;height:'+h/H*100+'%;';
    }
  }
  const info=clubInfo()||(mode==='jukebox'?'Jukebox. '+(radio.preview?speakerName(radio.preview)+'. '+radio.preview.text:muted?'Muted.':radio.musicOn?songNames[radio.track]:'Music off.'):mode==='title'?'SpyBite. Choose campaign, multiplayer, league, level select, Model 7, or jukebox.':mode==='levels'?'Level select. Page '+(levelPage+1)+' of '+pages:mode==='help'?'Aim and hold click to shoot. R reloads. Escape pauses. N skips tracks. M mutes sound. Ten kills charge the EMP. Press Space to fire it.':
    mode==='playing'&&run.command?'The owner of the Claudes says “Only I can rule the world” and releases his army. Press Enter to skip.':
    mode==='playing'?((run.finale?'Immortal Model '+run.finale.version+'. Shoot the scan eyes.':'Level '+run.wave+'. '+run.model.name+'.')+' Health '+run.hp+'.'+(run.charge===CHARGE?' EMP ready.':'')+(run.between?' Next up. '+roster[run.wave].name+'.':'')):
    mode==='paused'?'Paused.':'Game over. Score '+run.score+'.');
  const part=['playing','over','results','tactics'].includes(mode)&&lineText(run);
  let announcement=mode==='playing'&&run.rage>0&&!run.between?info+' '+(run.taunter?'@'+run.taunter:'You')+' shouted “Fuck Claude!” Claude attacks twice as fast.':info;
  if(part)announcement+=' '+speakerName(part)+'. '+part.text;
  if(lastStatus!==announcement){statusLine.textContent=announcement;lastStatus=announcement;}
  const k=mode==='playing'&&!run.command?'none':'default';
  if(screenCanvas.style.cursor!==k)screenCanvas.style.cursor=k;
}
function renderNow(){
  if(shareBox?.open&&!['over','paused','results'].includes(mode))shareBox.close();
  if(run?.line&&['playing','over','results','tactics'].includes(mode))radio.syncLine(run);
  paint();syncControls();needsRedraw=false;
}
function frameTick(now){
  const dt=clamp((now-then)*.001,0,.06);then=now;
  if(coop.live){
    onlineFrame(dt);renderNow();
  }else if(mode==='playing'){
    let n=Math.ceil(dt*100);for(let i=0;i<n&&mode==='playing';i++)update(dt/n);
    renderNow();
  }else if(mode==='title'||mode==='jukebox'){
    clock+=dt;renderNow();
  }else if(needsRedraw)renderNow();
  if(mode==='league'&&now>=coop.refresh)getScores();
  requestAnimationFrame(frameTick);
}
function point(e){
  const box=screenCanvas.getBoundingClientRect();
  mouse.x=clamp((e.clientX-box.left)*W/box.width,0,W-1);
  mouse.y=clamp((e.clientY-box.top)*H/box.height,0,H-1);
  mouse.inside=true;
}
stage.addEventListener('pointerdown',e=>{
  usingKeys=false;focusId='';needsRedraw=true;
  if(e.pointerType==='touch')tapMode=true;
  if(e.target!==screenCanvas||e.button!==0||!e.isPrimary)return;
  point(e);focusId='';hover='';
  if(mode==='playing'&&!run.command){
    fx.unlock();
    if(screenCanvas.hasPointerCapture(e.pointerId)||e.isTrusted)screenCanvas.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    firing=true;pullTrigger();renderNow();
  }
});
screenCanvas.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return;
  point(e);hover='';focusId='';usingKeys=false;
});
screenCanvas.addEventListener('pointerleave',()=>{if(!firing)mouse.inside=false});
function release(e){
  if(pointer===e.pointerId){pointer=null;firing=false}
  held='';needsRedraw=true;
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
screenCanvas.addEventListener('lostpointercapture',release);
stage.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if(shareBox?.open||nicknameDialog?.open)return;
  if(e.target?.tagName==='INPUT')return;
  if(e.code==='Enter'&&e.target?.tagName==='A')return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  usingKeys=true;
  if(e.code==='Tab')return;
  if(mode==='league'&&['ArrowLeft','ArrowRight'].includes(e.code)){
    e.preventDefault();activate(e.code==='ArrowLeft'?'boardPrev':'boardNext');return;
  }
  if(mode==='levels'&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){
    e.preventDefault();activate(e.code==='ArrowLeft'?'prev':'next');return;
  }
  if((e.code==='Enter'||e.code==='Space')&&document.activeElement?.tagName==='BUTTON')return;
  if(!['KeyM','KeyN','KeyP','Escape','Enter','Space','KeyR','KeyF','KeyZ','KeyT'].includes(e.code))return;
  e.preventDefault();if(e.repeat)return;
  if(e.code==='KeyM')activate('sound');
  else if(mode==='playing'&&run.command&&['Enter','Space'].includes(e.code))activate('release');
  else if(e.code==='KeyN'&&(mode==='playing'||mode==='jukebox'))activate('skip');
  else if(e.code==='KeyF'&&document.fullscreenEnabled)activate('fullscreen');
  else if(e.code==='Escape'||e.code==='KeyP'){
    if(['help','levels','jukebox','league','multiplayer'].includes(mode))activate('back');
    else if(mode==='playing'||mode==='paused'||mode==='tactics')activate('pause');
    else if(mode==='room'||mode==='results')activate('depart');
  }else if(e.code==='Enter'){
    if(mode==='title')activate('start');
    else if(mode==='multiplayer')activate(coop.joinCode?'joinroom':'newroom');
    else if(mode==='room'&&isHost())activate('launch');
    else if(mode==='tactics')activate('resume');
    else if(mode==='over')activate('retry');
    else if(mode==='paused')activate('resume');
    else if(mode==='help')activate('back');
  }else if(mode==='playing'&&!run.command){
    if(e.code==='KeyR')activate('reload');
    if(e.code==='KeyT')activate('taunt');
    if(e.code==='Space')activate('pulse');
    if(e.code==='KeyZ'){fx.unlock();fireKey=true;pullTrigger()}
  }
});
window.addEventListener('keyup',e=>{if(e.code==='KeyZ')fireKey=false});
function suspend(){resetFire();if(!coop.live)doPause();if(mode==='jukebox'||coop.live)radio.pause();held='';hover='';needsRedraw=true;renderNow();}
window.addEventListener('focus',()=>{if((mode==='jukebox'||coop.live)&&!document.hidden)radio.resume()});
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();then=performance.now()});
document.addEventListener('fullscreenchange',()=>{expanded=!!document.fullscreenElement;resize()});
window.addEventListener('resize',resize);
function loadRoute(){
  if(mode!=='title'||nicknameDialog?.open||typeof location==='undefined')return;
  const code=location.hash.match(/^#join=([a-z0-9]{5})$/i);
  if(code||location.hash==='#multiplayer')enterCoop(code?code[1].toUpperCase():'');
  else if(location.hash==='#league')leagueOpen();
  needsRedraw=true;
}
window.addEventListener('hashchange',loadRoute);
if(!coop.profile)openNickname();
loadRoute();resize();then=performance.now();requestAnimationFrame(frameTick);
