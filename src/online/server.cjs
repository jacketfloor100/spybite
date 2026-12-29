'use strict';
// Serve just the game and public scores. Rooms, weapons and hit detection live here.
const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {randomInt,randomUUID}=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws'),makeQR=require('qrcode-generator');
const {createArena}=require('./arena.cjs'),{createLeague,seeds}=require('./league.cjs');
const port=Number(process.env.PORT||58432);
function parsePublicOrigin(value){
  if(!value)return null;
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash){
    throw new Error('PUBLIC_ORIGIN must be a bare HTTPS origin');
  }
  return url;
}
const publicOrigin=parsePublicOrigin(process.env.PUBLIC_ORIGIN);
const defaultGame=typeof PACKED_SOURCE==='string'?'SpyBite.html':'../../outputs/SpyBite.html';
const page=path.resolve(process.env.GAME_FILE||path.join(__dirname,defaultGame));
fs.accessSync(page,fs.constants.R_OK);
const scoreImage=path.resolve(process.env.SCORE_FILE||path.join(path.dirname(page),'score.png'));
const staticPages=new Set(['/','/SpyBite.html','/Capture.html','/Release.html']);
const maxClients=64,maxPublicMatches=12;
const league=createLeague(process.env.LEAGUE_FILE||path.join(__dirname,'scores.json'));
const all=publicOrigin?{}:os.networkInterfaces();
const ipv4=Object.entries(all).filter(([key])=>/^(en|eth|wl|wi-fi|ethernet)/i.test(key)).flatMap(([,a])=>a)
  .filter(a=>a.family==='IPv4'&&!a.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(a.address));
const lan=(publicOrigin||process.env.LOCAL_ONLY==='1')?'':ipv4[0]?.address||'';
const local='127.0.0.1';
const allowed=publicOrigin?new Set([publicOrigin.host]):new Set([local,'localhost',lan].filter(Boolean).map(x=>x+':'+port));
const inviteOrigin=publicOrigin?.origin||'http://'+(lan||local)+':'+port;
const seedNames=new Set(seeds.map(a=>a.name));
const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
const rooms=new Map(),listeners=[];
function send(c,d){if(c.readyState===WebSocket.OPEN)c.send(JSON.stringify(d))}
function fail(c,message){send(c,{type:'error',message})}
function announce(room,d){
  const body=JSON.stringify(d);
  for(const peer of room.peers)if(peer.readyState===WebSocket.OPEN){
    if(peer.bufferedAmount>1024*1024){peer.terminate();continue}
    peer.send(body);
  }
}
function roomCode(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do{code=Array.from({length:5},()=>chars[randomInt(chars.length)]).join('')}while(rooms.has(code));
  return code;
}
function newRoom(){
  const code=roomCode(),url=inviteOrigin+'/#join='+code;
  const qr=makeQR(0,'M');qr.addData(url);qr.make();
  const n=qr.getModuleCount();
  const matrix=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>qr.isDark(y,x)?1:0).join(''));
  const room={code,url,qr:matrix,peers:[],voiceDeck:{},status:'lobby',game:null,at:0,lastSave:0,latest:null};
  rooms.set(code,room);return room;
}
function roster(room){return room.peers.map(({id,name,color})=>({id,name,color}))}
function lobby(room){
  announce(room,{type:'lobby',code:room.code,url:room.url,qr:room.qr,host:room.peers[0].id,players:roster(room)});
}
function persist(room){
  if(!room.latest||room.latest.r.command)return;
  for(const p of room.latest.players){
    if(p.score<=0)continue;
    try{league.record(p.name,p.score,room.latest.r.wave)}
    catch(e){console.warn('Could not save league score:',e.message);announce(room,{type:'notice',message:'SCORE SAVE FAILED'})}
  }
}
function leave(c){
  const room=c.room;
  if(!room)return;
  c.room=null;
  if(room.status==='playing'){
    // Saving a departing player's score must leave pending sounds for the next broadcast.
    room.latest=room.game.snapshot(false);persist(room);room.game.remove(c.id);
  }
  room.peers=room.peers.filter(p=>p!==c);
  if(!room.peers.length){rooms.delete(room.code);return}
  if(room.status==='lobby')lobby(room);
  else announce(room,{type:'mates',host:room.peers[0].id,players:roster(room),left:c.name});
}
function publish(room,now){
  const state=room.latest=room.game.snapshot();
  if(state.over||now-room.lastSave>=3000||state.events.some(e=>e.kind==='level')){
    persist(room);room.lastSave=now;
  }
  if(state.over){room.status='ended';room.game=null}
  announce(room,{type:'state',...state});
}
function packet(c,msg){
  if(typeof msg?.type!=='string')return;
  if(msg.type==='leave'){leave(c);send(c,{type:'left'});return}
  if(msg.type==='create'||msg.type==='join'){
    if(c.room)return fail(c,'ALREADY IN A ROOM');
    const name=typeof msg.name==='string'?msg.name.trim().replace(/^@/,'').toLowerCase():'';
    if(!/^[a-z0-9_]{2,12}$/.test(name))return fail(c,'USE 2-12 LETTERS / DIGITS / _');
    if(seedNames.has(name))return fail(c,'STARTER NAME. PICK ANOTHER.');
    if([...wss.clients].some(p=>p.room&&p.name===name))return fail(c,'NAME IN USE. TRY ANOTHER.');
    const room=msg.type==='create'?newRoom():rooms.get(String(msg.code).trim().toUpperCase());
    if(!room)return fail(c,'ROOM NOT FOUND. CHECK CODE.');
    if(room.status!=='lobby')return fail(c,'MATCH ALREADY STARTED');
    if(room.peers.length>=4)return fail(c,'ROOM IS FULL');
    c.color=[0,1,2,3].find(i=>!room.peers.some(p=>p.color===i));
    c.room=room;c.name=name;room.peers.push(c);lobby(room);return;
  }
  const room=c.room;
  if(!room)return;
  const host=room.peers[0]===c;
  if(msg.type==='start'||msg.type==='again'){
    if(!host)return fail(c,'ONLY THE HOST CAN START');
    if(room.status==='playing')return;
    if(msg.type==='again'){
      room.game=null;room.status='lobby';room.latest=null;lobby(room);return;
    }
    if(publicOrigin&&[...rooms.values()].filter(r=>r.status==='playing').length>=maxPublicMatches){
      return fail(c,'SERVER BUSY. TRY AGAIN SHORTLY.');
    }
    room.game=createArena(roster(room),room.voiceDeck);room.status='playing';room.at=performance.now();room.lastSave=room.at;
    publish(room,room.at);return;
  }
  if(room.status!=='playing')return;
  if(msg.type==='skip'){if(host)room.game.skip();return}
  if(['aim','reload','pulse','shoot','taunt'].includes(msg.type))room.game.action(c.id,msg);
}
wss.on('connection',c=>{
  c.id=randomUUID().slice(0,10);c.live=true;c.budget=100;c.creditAt=performance.now();
  c.openedAt=c.creditAt;c.lobbyBudget=6;c.lobbyCreditAt=c.creditAt;
  send(c,{type:'hi',id:c.id});
  c.on('pong',()=>{c.live=true});
  c.on('close',()=>leave(c));c.on('error',()=>c.terminate());
  c.on('message',(data,binary)=>{
    if(binary)return;
    const now=performance.now();c.budget=Math.min(100,c.budget+(now-c.creditAt)*.075);c.creditAt=now;
    if(c.budget<1)return;c.budget--;
    let msg;try{msg=JSON.parse(data.toString())}catch{return}
    if(!msg||typeof msg.type!=='string')return;
    if(publicOrigin&&['create','join','start','again'].includes(msg.type)){
      c.lobbyBudget=Math.min(6,c.lobbyBudget+(now-c.lobbyCreditAt)*.001);c.lobbyCreditAt=now;
      if(c.lobbyBudget<1)return fail(c,'TOO MANY ROOM ACTIONS. TRY AGAIN SHORTLY.');
      c.lobbyBudget--;
    }
    try{packet(c,msg)}catch(error){console.error(error.message);fail(c,'ROOM ACTION FAILED')}
  });
});
setInterval(()=>{
  const now=performance.now();
  for(const room of rooms.values()){
    if(room.status!=='playing')continue;
    try{room.game.step((now-room.at)/1000);room.at=now;publish(room,now)}
    catch(error){console.error(error.message);room.status='lobby';room.game=null;lobby(room);announce(room,{type:'error',message:'MATCH STOPPED. START AGAIN.'})}
  }
},40);
setInterval(()=>{
  for(const c of wss.clients){
    if(!c.live||(publicOrigin&&!c.room&&performance.now()-c.openedAt>120000)){c.terminate();continue}
    c.live=false;c.ping();
  }
},12000);
function serve(host){
  const server=http.createServer({headersTimeout:10000,requestTimeout:15000},(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    if(!allowed.has(req.headers.host)||!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end();return}
    const route=req.url.split('?')[0];
    if(route==='/league'){
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.end(JSON.stringify({rows:league.list(),lan:!!lan}));return;
    }
    const image=route==='/score.png';
    if(!image&&!staticPages.has(route)){res.writeHead(404);res.end();return}
    const file=image?scoreImage:page;
    fs.stat(file,(error,info)=>{
      if(error||!info.isFile()){res.writeHead(404);res.end();return}
      res.setHeader('Content-Type',image?'image/png':'text/html; charset=utf-8');
      if(image)res.setHeader('Cache-Control','public, max-age=300');
      res.setHeader('Content-Length',info.size);
      if(req.method==='HEAD'){res.end();return}
      fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
    });
  });
  server.on('upgrade',(req,socket,head)=>{
    const origin=publicOrigin?.origin||'http://'+req.headers.host;
    if(req.url!=='/play'||!allowed.has(req.headers.host)||req.headers.origin!==origin||wss.clients.size>=maxClients){
      socket.destroy();return;
    }
    wss.handleUpgrade(req,socket,head,c=>wss.emit('connection',c,req));
  });
  server.on('error',err=>{console.error('Cannot host on '+host+' ('+err.code+')');if(host===local)process.exit(1)});
  server.listen(port,host,()=>console.log('SpyBite at http://'+host+':'+port+'/'));
  listeners.push(server);
}
serve(local);if(lan)serve(lan);
function quit(){
  for(const room of rooms.values()){
    if(room.game)room.latest=room.game.snapshot(false);
    persist(room);
  }
  for(const server of listeners)server.close();
  process.exit(0);
}
process.once('SIGINT',quit);process.once('SIGTERM',quit);
