// Clients send aim and trigger actions only. The host owns the clock, hit tests and scores.
const teamColors=['#5df9fe','#ff9ac9','#ffda44','#71ffb7'];
const onlinePages=['multiplayer','room','league','results'];
const coop={live:false,socket:null,host:'',id:'',code:'',url:'',qr:[],members:[],players:[],error:'',roomNote:'',
  lastAim:0,nextShot:0,tracks:[],rows:seedTable,from:'title',page:0,refresh:0,local:false,busy:false,
  profile:savedNickname(), fields:{},status:'',queued:0};
function normalizeNickname(value){
  return value.trim().replace(/^@/,'').toLowerCase();
}
function nicknameIssue(name){
  if(!/^[a-z0-9_]{2,12}$/.test(name))return 'Use 2-12 letters, digits or _.';
  if(seedTable.some(row=>row.name===name))return 'Starter name. Pick another.';
  return '';
}
function savedNickname(){
  const name=normalizeNickname(load('nickname',''));
  return nicknameIssue(name)?'':name;
}
function rememberNickname(name){
  coop.profile=coop.name=name;
  save('nickname',name);
}
function myColor(id){return teamColors[coop.members.find(p=>p.id===id)?.color??0]}
function isHost(){return !!coop.id&&coop.id===coop.host}
function playerName(){return coop.profile||'nova'+String(1000+floor(Math.random()*9000))}
function canHost(){return typeof location!=='undefined'&&/^https?:$/.test(location.protocol)}
function sendArena(data){
  if(coop.socket?.readyState===1){coop.socket.send(JSON.stringify(data));return true}
  return false;
}
function resetConnection(){
  clearTimeout(coop.queued);
  const sock=coop.socket;coop.socket=null;
  if(sock){sock.onclose=sock.onmessage=sock.onerror=null;if(sock.readyState===1)sock.send(JSON.stringify({type:'leave'}));sock.close()}
  coop.live=false;coop.busy=false;coop.members=[];coop.players=[];coop.tracks=[];coop.code='';coop.id='';coop.host='';
}
function leaveArena(destination='title'){
  resetFire();radio.stop();resetConnection();run=null;mode=destination;coop.error='';coop.roomNote='';
  if(destination==='multiplayer')enterCoop();
}
function lostRoom(message){
  leaveArena('multiplayer');coop.error=message;renderNow();
}
function enterCoop(code=''){
  mode='multiplayer';coop.error='';coop.busy=false;
  coop.name=playerName();coop.joinCode=code;coop.invited=!!code;coop.roomNote='';
}
function connectRoom(join){
  if(coop.busy)return;
  if(!canHost()){location.href='http://127.0.0.1:58432/#multiplayer';return}
  const name=normalizeNickname(coop.name),code=coop.joinCode.trim().toUpperCase();
  const issue=nicknameIssue(name);
  if(issue){coop.error=issue;return}
  if(join&&!/^[A-Z0-9]{5}$/.test(code)){coop.error='ENTER THE FIVE CHARACTER CODE';return}
  resetConnection();coop.busy=true;coop.error='';
  const socket=coop.socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play');
  coop.queued=setTimeout(()=>{if(coop.busy&&coop.socket===socket)lostRoom('NO REPLY FROM HOST')},6000);
  socket.onclose=()=>{if(coop.socket===socket)lostRoom(coop.busy?'SERVER UNAVAILABLE':'DISCONNECTED FROM ROOM')};
  socket.onerror=()=>{};
  socket.onmessage=e=>{
    if(coop.socket!==socket)return;
    const msg=JSON.parse(e.data);
    if(msg.type==='hi'){
      coop.id=msg.id;sendArena({type:join?'join':'create',name,code});return;
    }
    if(msg.type==='error'||msg.type==='notice'){
      const joining=coop.busy;coop.error=msg.message;
      if(joining)resetConnection();
      coop.roomNote=msg.message;renderNow();return;
    }
    if(msg.type==='lobby'){
      clearTimeout(coop.queued);rememberNickname(name);
      if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
      Object.assign(coop,{host:msg.host,code:msg.code,members:msg.players,url:msg.url,qr:msg.qr,live:false,busy:false,roomNote:'',error:''});
      radio.stop();resetFire();mode='room';run=null;fx.play('click');renderNow();return;
    }
    if(msg.type==='mates'){
      coop.members=msg.players;coop.host=msg.host;
      coop.roomNote='@'+msg.left+' LEFT';coop.noteUntil=performance.now()+2300;needsRedraw=true;return;
    }
    if(msg.type==='state')receiveState(msg);
  };
}
async function invite(){
  let ok=false;
  try{await navigator.clipboard.writeText(coop.url);ok=true}catch{}
  if(!ok){
    const area=document.createElement('textarea');area.value=coop.url;
    area.style.cssText='position:fixed;left:-5000px;user-select:text;-webkit-user-select:text';
    stage.appendChild(area);area.select();
    try{ok=document.execCommand('copy')}catch{}area.remove();
  }
  coop.roomNote=ok?'INVITE LINK COPIED':'SHARE THE CODE OR SCAN THE QR';
  needsRedraw=true;
}
function leagueOpen(){
  coop.from=mode;coop.page=0;mode='league';
  coop.local=!canHost();coop.refresh=0;
  getScores();
}
async function getScores(){
  coop.refresh=performance.now()+4000;
  if(!canHost())return;
  try{
    const response=await fetch('/league',{cache:'no-store'});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!Array.isArray(data.rows))throw Error();
    coop.rows=data.rows;coop.local=false;
  }catch{coop.rows=seedTable;coop.local=true}
  needsRedraw=true;
}
function netActions(id){
  if(id==='openhost'){location.href='http://127.0.0.1:58432/#multiplayer';return true}
  if(id==='league'){leagueOpen();return true}
  if(id==='multi'){enterCoop();return true}
  if(id==='back'&&mode==='league'){mode=coop.from;return true}
  if(id==='back'&&mode==='multiplayer'){leaveArena();return true}
  if(id==='newroom'||id==='joinroom'){connectRoom(id==='joinroom');return true}
  if(id==='invite'){invite();return true}
  if(id==='launch'||id==='again'){sendArena({type:id==='again'?'again':'start'});return true}
  if(id==='depart'){leaveArena();return true}
  if(id==='boardPrev'||id==='boardNext'){coop.page+=id==='boardPrev'?-1:1;return true}
  if(id==='myRank'){coop.page=max(0,floor(coop.rows.findIndex(v=>v.name===coop.profile)/10));return true}
  if(!coop.live)return false;
  if(id==='release'){if(isHost())sendArena({type:'skip'});return true}
  if(id==='pause'||id==='resume'){resetFire();mode=mode==='tactics'?'playing':'tactics';return true}
  if(id==='reload'||id==='pulse'){if(mode==='playing')sendAim(id);return true}
  if(id==='taunt'){
    if(mode==='playing'&&!run.rage&&!run.command&&!run.between)sendArena({type:'taunt'});
    return true;
  }
  return false;
}
function sendAim(type){
  if(!coop.live||!run||run.command||mode!=='playing')return;
  sendArena({type,x:clamp(mouse.x/W),y:clamp(mouse.y/H),w:W,h:H,touch:tapMode});
  coop.lastAim=performance.now();coop.wasX=mouse.x;coop.wasY=mouse.y;
}
function pullTrigger(){
  if(!coop.live){shoot();return}
  const now=performance.now();
  if(now<coop.nextShot||run.between>0||run.reload>0||run.command)return;
  sendAim('shoot');coop.nextShot=now+156;
}
function receiveState(msg){
  const me=msg.players.find(p=>p.id===coop.id);if(!me)return;
  const first=!coop.live;
  if(first){
    mode='playing';coop.live=true;resetFire();coop.nextShot=0;coop.tracks=[];
    coop.roomNote='';coop.startBest=best;coop.wasX=coop.wasY=undefined;run=null;
  }
  const prev=run, data=msg.r;
  coop.total=data.score;coop.players=msg.players;
  run={...data,parts:prev?.parts||[],texts:prev?.texts||[],tracer:prev?.tracer||null,record:coop.startBest};
  run.wasTeam=!!prev?.wasTeam||msg.players.length>1;
  for(const prop of ['score','kills','charge','reload','delay','shot','ammo','kick','streak','streakLeft','marker','confirmed','hint'])run[prop]=me[prop];
  if(first&&run.command)radio.command();
  if(!run.command&&(first||prev?.command||prev?.wave!==run.wave)){
    radio.level(run.wave,!!run.finale);
    if(run.wave>furthest){furthest=run.wave;save('furthest',furthest)}
  }
  for(const event of msg.events)onlineEffect(event);
  if(run.score>best){best=run.score;save('best',best)}
  if(msg.over){
    mode='results';coop.live=false;radio.stop();resetFire();coop.roomNote='';needsRedraw=true;getScores();
  }
  radio.syncLine(run);
}
function onlineEffect(e){
  const mine=e.by===coop.id,x=e.x*W,y=e.y*H,tint=myColor(e.by);
  if(e.kind==='shot'){
    if(mine){run.tracer={x,y,life:.09};fx.play('shot')}
    else coop.tracks.push({x,y,c:tint,from:e.x<.5?0:W,life:.10});
  }else if(e.kind==='kill'||e.kind==='hit'){
    burst(x,y,e.kind==='kill'?55:23,e.kind==='kill'?22:7,[tint,white,gold,'#ff6f40']);
    if(!e.silent&&mine)fx.play(e.kind);
  }else if(e.kind==='points')showText('+'+e.points,x,y,mine?gold:tint);
  else if(e.kind==='damage')showText('-'+e.damage+' HP',x,y,'#ff8196');
  else if(e.kind==='immune'&&mine)showText('IMMUNE',x,y,white);
  else if((mine||!e.by||e.kind==='pulse'||e.kind==='taunt')&&e.kind!=='command'&&e.kind!=='level')fx.play(e.kind);
}
function onlineFrame(dt){
  if(mode==='playing'&&!run.command){
    if(firing||fireKey)pullTrigger();
    else if(mouse.inside&&(mouse.x!==coop.wasX||mouse.y!==coop.wasY)&&performance.now()-coop.lastAim>50)sendAim('aim');
  }
  if(run.tracer)run.tracer.life-=dt;
  for(const p of run.parts){p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=380*dt;p.remaining-=dt}
  for(const t of run.texts){t.y-=dt*29;t.remaining-=dt}
  for(const s of coop.tracks)s.life-=dt;
  run.parts=run.parts.filter(p=>p.remaining>0);run.texts=run.texts.filter(t=>t.remaining>0);
  coop.tracks=coop.tracks.filter(s=>s.life>0);
}
function teamHud(){
  for(const s of coop.tracks){
    g.save();g.globalAlpha=clamp(s.life*9);line(s.from,H*.83,s.x,s.y,s.c);star(s.x,s.y,3,s.c);g.restore();
  }
  for(const mate of coop.players){
    if(mate.id===coop.id||!mate.inside||run.between)continue;
    const c=myColor(mate.id),x=round(mate.x*W),y=round(mate.y*H);
    if(y<58||y>H-46)continue;
    for(const edge of [-1,1]){
      for(const side of [-1,1]){
        const xx=x+edge*6,yy=y+side*6;
        rect(xx-(edge>0?2:0),yy,3,1,c);rect(xx,yy-(side>0?2:0),1,3,c);
      }
    }
    word('@'+mate.name,clamp(x,46,W-46),max(5,y-17),1,c,'center',0,1);
  }
  const x=W<500?9:15,y=run.streakLeft>0&&run.streak>=3?64:47;
  const others=coop.players.filter(p=>p.id!==coop.id);
  if(!run.between&&others.length){
    const tiny=W<475,bw=tiny?78:120;
    frame(x-2,y,bw+3,others.length*12+5,2,'#111025d9');
    others.forEach((p,i)=>{
      const col=myColor(p.id);
      word('@'+p.name.slice(0,tiny?5:11),x+1,y+4+i*12,1,col,'left',0,1);
      word(p.score,x+bw-2,y+4+i*12,1,white,'right',0,1);
    });
  }
  if(coop.roomNote&&performance.now()<coop.noteUntil)word(coop.roomNote,C,63,1,gold,'center',1,2);
}
