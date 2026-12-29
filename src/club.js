// Pixel menus for team play. Text fields use native editing and the system keyboard.
const clubLabels={
  multi:'Multiplayer',league:'League leaderboard',boardPrev:'Previous ranks',boardNext:'Next ranks',myRank:'Find my rank',
  newroom:'Create room',joinroom:'Join room',invite:'Copy invite link',launch:'Start match',again:'Return team to lobby',
  depart:'Leave room',resume:'Resume',openhost:'Open multiplayer server'
};
const mint='#6dffc0',coral='#ff8874';
function arcadeButton(id,x,y,w,label,blue=false){
  const hot=region(id,x-1,y-2,w+2,44);
  y+=held===id?3:hot?-2:0;
  const a=blue?'#47e1ff':'#ffde3f',b=blue?'#17bcf7':'#ffc435',d=blue?'#2855aa':'#bd3a24',h=blue?'#bdfaff':'#fff5a0';
  haze(x+w/2,y+20,w*.68,blue?'#299cff':'#ff7830',hot?.4:.23,.38);
  frame(x-3,y-3,w+6,47,6,ink);frame(x-1,y-1,w+2,43,5,b);
  frame(x,y,w,41,5,d);frame(x,y,w,38,4,blue?'#217ecd':'#ff7718');frame(x,y,w,36,4,h);
  frame(x+1,y+2,w-2,33,3,hot?h:a);
  rect(x+1,y+19,w-2,13,hot?a:b);rect(x+4,y+33,w-8,2,blue?'#2f9cfa':'#ff9e1d');rect(x+5,y+1,w-10,2,white);
  const symbol=w>=label.length*12+38,spacing=w>=label.length*14+(symbol?39:15)?2:1;
  const sx=round(x+(w-label.length*2*(5+spacing)-(symbol?23:0))/2);
  if(symbol){
    if(id==='multi'){
      for(const [dx,dy] of [[8,2],[0,0]]){
        frame(sx+dx+2,y+10+dy,6,6,1,ink);
        frame(sx+dx,y+17+dy,10,6,2,ink);
      }
    }else for(let i=0;i<7;i++)rect(sx+i*2,y+11+i,2,15-i*2,ink);
  }
  word(label,x+w/2+(symbol?12:0),y+11,2,'#16132c','center',1,spacing,null);
}
function homeActions(y){
  const width=min(W-24,366),left=C-width/2,solo=floor((width-10)*.445);
  arcadeButton('start',left,y,solo,'CAMPAIGN');
  arcadeButton('multi',left+solo+10,y,width-solo-10,'MULTIPLAYER',true);
  const gap=6,side=floor((width-2*gap)*.30);
  smallAction('levels',left,y+51,side,'LEVELS',cyan);
  smallAction('boss',left+width-side,y+51,side,'MODEL 7','#ff9285');
  const x=left+side+gap,w=width-2*(side+gap);
  const hot=region('league',x,y+51,w,22);
  slab(x,y+51,w,22,hot?white:gold);
  if(hot)rect(x+2,y+53,w-4,18,'#493358');
  trophy(C-39,y+55);word('LEAGUE',C+10,y+58,1,hot?white:gold,'center',1,3);
}
function clubPanel(title,width=399,height=316,back='back',color=cyan){
  const w=min(width,W-16),x=round(C-w/2),y=round((H-height)/2);
  rect(0,0,W,H,'#05061ebd');
  frame(x-3,y-3,w+6,height+7,6,ink);
  slab(x,y,w,height,'#9184cf');rect(x+5,y+2,w-10,1,'#494981');
  word(title,x+14,y+15,2,color,'left',1,2);
  if(back)smallAction(back,x+w-74,y+11,61,back==='depart'?'LEAVE':'BACK',back==='depart'?coral:purple);
  rect(x+12,y+42,w-24,1,'#45406d');
  return {w,x,y,left:x+14,room:w-28};
}
function clubField(id,x,y,w){
  const isName=id==='name',focused=coop.fields[id]&&document.activeElement===coop.fields[id];
  slab(x,y,w,33,focused?gold:'#6270a5');frame(x+1,y+1,w-2,31,2,'#0a0b22');
  if(isName)word('@',x+9,y+9,2,cyan,'left',0);
  if(typeof document.getElementById!=='function')return;
  let node=coop.fields[id];
  if(!node){
    node=coop.fields[id]=document.createElement('input');
    node.type='text';node.maxLength=isName?13:5;node.autocomplete='off';node.spellcheck=false;
    node.setAttribute('autocorrect','off');node.setAttribute('autocapitalize',isName?'none':'characters');
    node.setAttribute('aria-label',isName?'Player name':'Room code');
    node.className='club-field';node.value=coop[id]||'';node.placeholder=isName?'your name':'ABCDE';
    node.addEventListener('input',()=>{
      if(!isName)node.value=node.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
      else if(node.value.startsWith('@'))node.value=node.value.slice(1);
      coop[id]=node.value;coop.error='';needsRedraw=true;
    });
    node.addEventListener('focus',()=>{node.select();needsRedraw=true});
    node.addEventListener('blur',()=>{needsRedraw=true});
    node.addEventListener('keydown',e=>{
      if(e.key==='Enter'){e.preventDefault();node.blur();activate(!isName||coop.joinCode?'joinroom':'newroom')}
      if(e.key==='Escape'){e.preventDefault();node.blur()}
    });
    stage.appendChild(node);
  }
  const margin=isName?26:9;
  node.style.cssText='left:'+(x+margin)/W*100+'%;top:'+(y+2)/H*100+'%;width:'+(w-margin-6)/W*100+'%;height:'+29/H*100+'%;font-size:'+max(16,round(16*stage.clientHeight/H))+'px;'+(isName?'':'letter-spacing:.16em;text-transform:uppercase');
  node.disabled=coop.busy;
}
function tidyFields(){
  if(mode==='multiplayer')return;
  for(const id of Object.keys(coop.fields)){coop.fields[id].remove();delete coop.fields[id]}
}
function multiplayerPage(){
  const {x,y,w,left,room}=clubPanel('MULTIPLAYER',374,320);
  if(!canHost()){
    word('MULTIPLAYER NEEDS THE HOST',C,y+86,1,gold,'center',1,2);
    word('START THE SERVER ON ONE COMPUTER.',C,y+116,1,white,'center',0,2);
    word('OPEN ITS LINK ON THE SAME WI-FI.',C,y+136,1,white,'center',0,2);
    arcadeButton('openhost',C-105,y+183,210,'OPEN SERVER',true);
    word('CAMPAIGN WORKS OFFLINE.',C,y+260,1,purple,'center',0,2);
    return;
  }
  word('YOUR NAME',left,y+57,1,white,'left',1,2);
  word('2-4 PLAYERS',left+room,y+57,1,mint,'right',1,2);
  clubField('name',left,y+72,room);
  if(coop.invited){
    word('ROOM CODE',left,y+122,1,white,'left',1,2);
    clubField('joinCode',left,y+136,room);
    arcadeButton('joinroom',left,y+190,room,'JOIN ROOM',true);
    word(coop.busy?'CONNECTING...':coop.error||'YOU HAVE A TEAM INVITE',C,y+252,1,coop.error?coral:gold,'center',1,2);
    word('ENTER YOUR NAME AND JOIN THE ROOM.',C,y+278,1,purple,'center',0,2);
    return;
  }
  arcadeButton('newroom',left,y+119,room,'CREATE ROOM',true);
  rect(left,y+182,room,1,'#494573');rect(C-69,y+176,138,13,'#141634');
  word('OR JOIN WITH CODE',C,y+179,1,purple,'center',0,2);
  const codeWidth=floor(room*.5);
  clubField('joinCode',left,y+202,codeWidth);
  arcadeButton('joinroom',left+codeWidth+10,y+200,room-codeWidth-10,'JOIN');
  word(coop.busy?'CONNECTING...':coop.error||'ONE TEAM  /  SHARED HEALTH',C,y+261,1,coop.error?coral:gold,'center',1,2);
  word('INDIVIDUAL SCORES COUNT IN THE LEAGUE.',C,y+283,1,white,'center',0,2);
  word(typeof location!=='undefined'&&location.hostname==='noclaude.pixerful.com'?'USE A NICKNAME. SCORES ARE PUBLIC.':'PLAY ON THE SAME NETWORK.',C,y+299,1,purple,'center',0,2);
}
function joinMatrix(qr,cx,cy){
  const k=qr.length,unit=3,d=(k+8)*unit,x=round(cx-d/2),y=round(cy-d/2);
  rect(x,y,d,d,'#fff');
  for(let j=0;j<k;j++)for(let i=0;i<k;i++)if(qr[j][i]==='1')rect(x+(i+4)*unit,y+(j+4)*unit,unit,unit,'#06071a');
}
function teamRoom(){
  const {x,y,w,left,room}=clubPanel('TEAM ROOM',411,330,'depart');
  const cx=x+w-78;
  word('ROOM CODE',left,y+56,1,purple,'left',1,3);
  word(coop.code,left,y+72,3,gold,'left',2,2);
  smallAction('invite',left,y+106,min(147,w-158),'COPY INVITE',cyan);
  const local=coop.url.includes('127.0.0.1:');
  if(!local){
    joinMatrix(coop.qr,cx,y+105);word('SCAN TO JOIN',cx,y+166,1,mint,'center',0,2);
  }else{
    word('SAME DEVICE',cx,y+81,1,mint,'center',1,1);
    word('OPEN THE LINK',cx,y+101,1,white,'center',0,1);
    word('IN A NEW TAB',cx,y+114,1,white,'center',0,1);
  }
  word('SQUAD  '+coop.members.length+'/4',left,y+163,1,purple,'left',1,2);
  for(let i=0;i<4;i++){
    const p=coop.members[i],col=p?myColor(p.id):'#716f99',cw=floor((room-6)/2);
    const px=left+(i%2)*(cw+6),py=y+181+floor(i/2)*26;
    frame(px,py,cw,22,2,p?'#28264d':'#1b1b39');rect(px+4,py+5,2,12,col);
    const self=p&&p.id===coop.id;
    word(p?'@'+p.name:'OPEN SLOT',px+11,py+7,1,col,'left',self?1:0,1);
    if(p)word(p.id===coop.host?'HOST':self?'YOU':'',px+cw-5,py+7,1,white,'right',0,1);
  }
  const waiting=coop.members.length===1;
  word(coop.roomNote||(!isHost()?'WAITING FOR THE HOST':waiting?'INVITE A FRIEND OR PLAY RANKED SOLO':'ALL SET. START WHEN READY.'),C,y+242,1,coop.roomNote?gold:mint,'center',0,2);
  if(isHost())arcadeButton('launch',C-112,y+262,224,waiting?'START SOLO':'START MATCH');
  else{
    word('READY',C,y+266,2,cyan,'center',1,2);
    word('THE MATCH STARTS FOR EVERYONE.',C,y+293,1,purple,'center',0,2);
  }
}
function boardPage(){
  const {x,y,w,left,room}=clubPanel('LEAGUE BOARD',435,341,'back',gold);
  const rows=coop.rows,mine=rows.findIndex(row=>row.name===coop.profile);
  const pages=max(1,Math.ceil(rows.length/10));
  coop.page=clamp(coop.page,0,pages-1);
  const rankX=left+14,nameX=left+39,waveX=left+room-94,scoreX=left+room-9;
  const headers=[['RANK',rankX,'center'],['PLAYER',nameX,'left'],['LV',waveX,'center'],['SCORE',scoreX,'right']];
  for(const [txt,px,align] of headers)word(txt,px,y+52,1,purple,align,0,2);
  for(let j=0;j<10;j++){
    const idx=coop.page*10+j,p=rows[idx];if(!p)break;
    const py=y+66+j*21;
    const col=idx===mine?cyan:[gold,'#d6e2ff','#ff9765'][idx]||'#adadd6';
    frame(left-3,py,room+6,19,2,idx===mine?'#164461':['#433348','#2b3054','#382541'][idx]||(j%2?'#1d1d40':'#252347'));
    rect(left-2,py+3,2,13,col);
    if(idx===0)trophy(rankX-9,py+2);
    else word(pad(idx+1),rankX,py+6,1,col,'center',1,2);
    word('@'+p.name,nameX,py+6,1,idx===mine||idx<3?col:white,'left',1,2);
    const label=p.seed?'SEED':idx===mine?'YOU':'';
    word(label,waveX-18,py+6,1,p.seed?'#aaa3c6':cyan,'right',0,1);
    word(p.wave,waveX,py+6,1,purple,'center',0,2);
    word(p.score.toLocaleString('en-US'),scoreX,py+6,1,col,'right',1,2);
  }
  const line=coop.local?'OFFLINE  /  STARTER SCORES ONLY':'BEST ROOM SCORE   /   SEED = FICTIONAL';
  word(line,C,y+283,1,purple,'center',0,1);
  if(coop.page>0)smallAction('boardPrev',left,y+303,62,'PREV');
  if(coop.page<pages-1)smallAction('boardNext',left+room-62,y+303,62,'NEXT');
  if(mine>=0)smallAction('myRank',C-67,y+303,134,'YOUR RANK  '+(mine+1),cyan);
  else if(coop.from==='title')smallAction('multi',C-65,y+303,130,'PLAY RANKED',cyan);
  else word('PAGE '+(coop.page+1)+' / '+pages,C,y+310,1,white);
}
function resultsPage(){
  const {w,y,left,room}=clubPanel('ROUND OVER',390,312,'depart',coral);
  word('TEAM SCORE '+coop.total+'   /   LV '+pad(run.wave),C,y+60,1,gold,'center',1,2);
  const part=lineText(run);
  if(part)word(part.text,C,y+73,1,'#ffad8c','center',0,1);
  const top=[...coop.players].sort((a,b)=>b.score-a.score);
  for(const [i,p] of top.entries()){
    const by=y+86+i*29;
    frame(left,by,room,25,3,p.id===coop.id?'#253859':'#252246');
    if(!i)trophy(left+6,by+5);else word(i+1,left+15,by+8,1,white);
    word('@'+p.name,left+37,by+8,1,myColor(p.id),'left',1,2);
    word(p.score+' PTS',left+room-9,by+8,1,white,'right',1,2);
  }
  const pos=coop.rows.findIndex(p=>p.name===coop.profile);
  word(pos<0?'YOUR SCORE  '+run.score:'YOUR LEAGUE RANK  '+(pos+1),C,y+208,1,mint,'center',1,2);
  const half=floor((room-10)/2);
  smallAction('league',left,y+232,half,'LEAGUE BOARD',gold);
  shareAction(left+half+10,y+230,half);
  if(isHost())smallAction('again',C-70,y+269,140,'TEAM LOBBY',cyan);
  else word('WAITING FOR HOST',C,y+276,1,purple,'center',0,2);
}
function matchMenu(){
  const {y}=clubPanel('MATCH LIVE',300,190,null,coral);
  word('YOUR TEAM IS STILL PLAYING.',C,y+58,1,white,'center',0,2);
  primary('RESUME',y+83,'resume');
  smallAction('depart',C-61,y+145,122,'LEAVE ROOM',coral);
}
function clubInfo(){
  if(mode==='multiplayer')return 'Multiplayer. Choose a name, create a room or enter a five character code. '+coop.error;
  if(mode==='room')return 'Room '+coop.code+'. '+coop.members.map(p=>p.name).join(', ')+'. '+coop.roomNote;
  if(mode==='league')return 'League leaderboard. '+coop.rows.slice(coop.page*10,coop.page*10+10).map((p,i)=>(coop.page*10+i+1)+'. @'+p.name+' '+p.score+(p.seed?' starter':'')).join('. ');
  if(mode==='results')return 'Round over. Team score '+coop.total+'. Your score '+run.score;
  if(mode==='tactics')return 'Match continues. Resume or leave.';
  return '';
}
