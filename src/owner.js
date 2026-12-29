// The puppeteer is drawn from scratch on a 121 x 102 pixel grid.
// His legs stay planted on the solar disc. The head, hands and mouth animate independently.
let puppetSurface;
function smoothstep(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
function pixelShape(color,...pts){
  let lo=Infinity,hi=-Infinity;
  for(let i=1;i<pts.length;i+=2){lo=min(lo,pts[i]);hi=max(hi,pts[i])}
  for(let y=Math.ceil(lo);y<hi;y++){
    let hits=[];
    for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
      const a=pts[i+1],b=pts[j+1];
      if((a>y)===(b>y))continue;
      hits.push(round(lerp(pts[i],pts[j],(y-a)/(b-a))));
    }
    hits.sort((a,b)=>a-b);
    for(let k=0;k+1<hits.length;k+=2)rect(hits[k],y,hits[k+1]-hits[k]+1,1,color);
  }
}
function handPose(lift){
  return {ex:round(18+11*lift),ey:round(65-11*lift),x:round(19+24*lift),y:round(73-34*lift)};
}
function ownerArt(t,lift,speech,power,angry=false){
  const prev=g;
  if(!puppetSurface)puppetSurface=surface(121,102);
  g=puppetSurface;g.clearRect(0,0,121,102);g.save();g.translate(60,0);
  const edge='#1a1026',dusk='#49314d',skin=angry?'#fa4439':'#f6ac79',skinHi=angry?'#ff8052':'#ffcf92',gleam='#fff0b7',shade=angry?'#a3153d':'#bf614b',rouge=angry?'#ca202d':'#dd7952';
  const light='#fff9de',cloth='#e3e0ed',fold='#a6a3c2',seam='#686482',pants='#2f3358',hair='#412031';
  const twoSides=fn=>{for(let s of [-1,1]){g.save();g.scale(s,1);fn(s);g.restore()}};
  const p=handPose(lift);
  function brush(x,y,u,v,d,c){
    const n=max(abs(u-x),abs(v-y));
    for(let i=0;i<=n;i++)oval(round(lerp(x,u,i/n)),round(lerp(y,v,i/n)),d,d,c);
  }
  // Cuffed jeans and sneakers, with a broad stance.
  twoSides(s=>{
    pixelShape(edge,-2,72,13,72,15,95,3,96,0,83);
    pixelShape(pants,1,76,11,75,13,93,5,93,3,82);
    pixelShape('#484c78',7,78,11,77,12,89,10,91,8,86);
    rect(5,84,4,1,'#69678d');rect(5,90,8,2,seam);
    pixelShape(edge,3,91,13,91,16,94,19,95,19,101,2,101,2,94);
    pixelShape(fold,5,93,12,93,16,96,16,98,4,98);
    rect(4,97,13,2,light);rect(9,94,5,2,light);rect(4,94,3,2,seam);
    rect(14,97,3,2,'#ffbb54');
    // Raising both arms changes the line from the shoulder to the elbow, then wrist.
    for(const [r,dy,c] of [[7,0,edge],[5,0,fold],[4,-1,cloth],[2,-3,light]]){
      brush(12,55+dy,p.ex,p.ey+dy,r,c);
      brush(p.ex,p.ey+dy,p.x,p.y+dy,r-1,c);
    }
    oval(p.ex+1,p.ey+2,3,2,fold);
    line(p.ex-2,p.ey,p.ex+2,p.ey-2,seam,1);
    g.save();g.translate(p.x,p.y);
    if(angry){
      frame(-8,-9,16,16,4,edge);frame(-6,-7,12,12,3,shade);
      for(let k=-5;k<=4;k+=3){rect(k,-6,2,7,skin);rect(k,-6,2,2,skinHi)}
      rect(-6,0,8,4,skinHi);rect(-4,3,7,2,skin);
      line(-6,4,-1,8,seam,2);line(-5,4,0,8,light,1);
    }else if(lift<.42){
      frame(-5,-2,12,13,3,edge);frame(-3,0,8,9,2,shade);
      frame(-3,0,8,7,2,skin);rect(-3,1,2,4,skinHi);rect(1,5,3,1,rouge);
      rect(-4,-3,8,3,seam);rect(-3,-3,6,2,light);
    }else{
      // Open hands with bent forefingers and thumbs.
      pixelShape(edge,-6,-3,-2,-6,1,-6,1,-3,5,-4,7,-8,11,-8,12,-4,10,1,5,5,0,6,-5,3);
      pixelShape(shade,-4,-2,-1,-4,0,0,7,-3,9,-6,10,-4,8,0,3,4,-1,4,-4,2);
      pixelShape(skin,-4,-2,-1,-4,0,-1,6,-2,9,-6,9,-3,7,0,1,2,-3,1);
      rect(1,-2,6,2,skinHi);rect(-3,-4,2,3,skinHi);rect(8,-6,2,3,gleam);
      line(-6,-2,-1,4,seam,2);line(-6,-1,-2,3,cloth,1);
    }
    g.restore();
  });
  // White zip-up hoodie over the dark V neck.
  pixelShape(edge,-16,51,-14,45,-9,43,9,43,15,46,17,53,15,63,16,78,13,81,-13,81,-16,78,-15,62);
  rect(-11,49,23,29,'#1d1b38');
  pixelShape(pants,-9,56,0,61,9,56,7,76,-7,76);
  pixelShape(shade,-7,47,7,47,6,53,0,58,-6,53);
  twoSides(s=>{
    pixelShape(fold,6,48,14,48,15,54,13,63,14,77,7,79,5,69,8,58);
    pixelShape(s<0?cloth:'#cfccdf',11,52,15,53,12,65,14,76,8,76,7,62);
    pixelShape(light,9,52,12,50,9,63,8,74,7,74,7,62);
    pixelShape(seam,6,48,11,44,16,46,17,51,9,62,7,57);
    pixelShape(cloth,6,49,11,45,15,47,15,51,9,58);
    line(14,47,10,55,light,2);line(10,55,9,65,seam,1);rect(8,63,2,3,light);
    line(12,67,9,72,seam);line(13,67,10,72,light);rect(8,76,6,2,fold);
  });
  rect(0,62,1,9,'#ee512c');rect(-3,65,7,2,'#ff8142');
  rect(-2,64,5,4,'#ff8d42');rect(0,65,1,2,light);
  // Oversized portrait, high hairline, ears and warm reflected light.
  g.save();g.translate(angry?round(sin(t*40)):0,round(.63*sin(t*3.7)-speech*1.3));
  for(const s of [-1,1]){
    oval(s*21,32,5,6,edge);oval(s*21,32,3,5,rouge);oval(s*22,32,2,3,skin);
    rect(s*22-1,31,2,3,shade);
  }
  pixelShape(edge,-23,15,-16,6,13,5,23,14,22,32,19,41,13,49,6,54,-7,54,-14,49,-20,41,-22,31);
  pixelShape(shade,-21,16,-15,8,13,7,21,14,20,33,17,41,11,48,5,52,-6,52,-14,46,-19,38);
  pixelShape(skin,-20,18,-15,8,12,9,19,16,17,36,13,43,7,49,-5,50,-12,45,-17,39,-20,31);
  pixelShape(skinHi,-18,17,-11,9,7,9,13,16,11,22,-4,26,-16,25);
  rect(-9,15,7,2,gleam);rect(-12,17,4,2,gleam);
  oval(-13,36,5,3,skinHi);oval(13,36,4,3,rouge);
  rect(-16,36,5,2,'#f88a61');rect(10,36,4,2,'#f98c62');
  // Layer individually lit curls along the silhouette and the receding temples.
  const curls=[[-20,23,4],[20,22,4],[-22,18,5],[22,17,5],[-20,12,6],[20,11,6],[-15,9,6],[14,8,6],[-9,7,5],[7,6,5],[-3,6,5],[2,7,4]];
  for(let [x,y,r] of curls)oval(x,y,r+1,r+1,edge);
  for(let [x,y,r] of curls){
    oval(x,y,r,r,hair);
    oval(x-1,y-1,r-1,r-1,'#693628');
    oval(x,y+1,r-2,r-2,hair);
    rect(x-3,y-r+1,4,1,'#d87a3e');rect(x-4,y-r+2,2,2,'#a35431');
    rect(x+1,y-2,2,2,'#9c5033');rect(x+2,y,1,3,'#2a1829');
    if(y<13)rect(x-2,y-r,3,1,'#ffb657');
  }
  for(const [x,y] of [[-17,12],[-14,10],[2,10],[8,10],[16,13],[19,17],[-21,18],[-7,9]]){
    rect(x-1,y,3,2,hair);rect(x-2,y-1,2,2,'#8e442c');dot(x+1,y+2,edge);
  }
  // Dark round frames, tilted brows, tiny catchlights and animated glare.
  const blink=t%4.7>4.59;
  rect(-22,25,45,3,edge);rect(-3,25,7,1,'#595470');
  twoSides(s=>{
    line(5,23,15,20,hair,2);rect(13,20,4,1,hair);
    oval(10,30,10,7,rouge);oval(10,29,10,7,edge);
    rect(2,23,17,3,edge);rect(3,24,13,1,'#4d4c66');
    oval(10,29,8,5,'#9c6f70');
    oval(10,30,7,4,'#ecaa81');
    rect(4,27,13,3,'#d58c73');
    if(angry){
      oval(10,29,8,5,'#5e112e');
      pixelShape('#fff779',4,27,17,24,15,30,10,33,5,32);
      rect(7,27,4,6,'#c11415');rect(7,29,3,2,edge);
      pixelShape(edge,1,25,16,17,18,21,4,29,1,28);
      rect(7,29,2,1,light);
    }else if(blink)line(6,30,13,30,hair,1);
    else{
      oval(10,29,5,2,light);rect(7,27,5,5,edge);
      rect(8,30,3,2,power>.4?'#ff6429':'#5e8b87');
      rect(8,28,2,1,light);line(5,27,13,25,hair,2);
      if(power>.53){rect(6,29,7,1,'#ff4229');rect(9,29,2,1,'#fff236')}
    }
    line(14,26,12,29,'#fffde17e',1);rect(15,26,2,1,'#fff8cc');
    rect(17,25,2,1,'#a0c9d0');
    rect(9,35,5,1,edge);
  });
  pixelShape(rouge,0,30,3,35,3,37,-2,37,-3,36,-1,34);
  rect(-2,34,3,2,skinHi);rect(0,37,3,1,shade);
  // The full grin reappears in the gaps between words.
  const jaw=round(3*speech),span=round(9-speech*2);
  for(let x=-span;x<=span;x++){
    const curve=round(2*(x/span)**2);
    const high=angry?39+2*curve:40-curve,low=angry?45+curve:45+jaw-2*curve;
    rect(x,high-1,1,low-high+3,shade);rect(x,high,1,low-high+1,edge);
    if(abs(x)<span-1)rect(x,high+1,1,speech>.4?1:2,light);
    if(angry&&abs(x)<span-1)rect(x,low-1,1,1,light);
    else if(abs(x)<span-3)rect(x,low-1,1,1,'#ee645d');
  }
  rect(-11,37,2,2,shade);rect(10,37,2,2,shade);
  if(speech<.45)rect(-4,47,7,1,skinHi);
  g.restore();g.restore();g=prev;
  return puppetSurface.canvas;
}

// World anchor shared by the wide shot, close-up and launch trails.
function sunStage(title=false){
  const radius=round(min(H*.153,W*.14));
  const foot=round(Y*.902-radius*.48);
  if(title){
    const room=round(Y*.91)-(titleTop()+round(min(H/360,W/(W/H<1.12?365:575))*65)+15);
    return {y:round(Y*.91)+max(0,31-room),h:clamp(room,31,71),radius};
  }
  return {y:foot,h:round(min(foot-62,max(56,min(W*.23,H*.171)))),radius};
}
function ruler(x,y,h,t,lift,speech,power,angry=false){
  const u=h/102;
  const p=handPose(lift);
  const w=round(121*u);
  haze(x,y-h*.5,h*.8,'#ff552f',.23+power*.33);
  haze(x,y,h*.61,'#ff8525',.62,.23);
  oval(x,y+1,h*.426,h*.062,'#ff933c');
  oval(x,y,h*.401,h*.052,'#fff599');
  oval(x,y,h*.31,h*.03,'#fffce1');
  if(angry){
    haze(x,y-h*.52,h*.97,'#ff0b33',.9);
    for(let i=0;i<19;i++){
      const at=round(x+(i-9)*h*.045),a=sin(13*t+i*17);
      const high=round(y-h*(.76+.14*a+.18*cos((i-9)*.3)));
      pixelShape(i%2?'#ff3231':'#ff7025',at-6,y-7,at-3,high+7,at+3,high,at+2,high+18,at+6,y-6);
    }
  }
  g.drawImage(ownerArt(t,lift,speech,power,angry),round(x-w/2),round(y-h),w,h);
  if(angry)angerMark(round(x+h*.37),round(y-h*.9+sin(16*t)*2),2);
  let palm={x:(p.x+4)*u,y:y+(p.y-105)*u};
  if(power>0){
    for(let s of [-1,1]){
      const xx=x+s*palm.x,yy=palm.y;
      haze(xx,yy,h*.24,'#ff5612',.9*power);
      const radius=h*(angry?.053:.102)*(.93+.1*sin(t*16))*power;
      oval(xx,yy,radius,radius,'#ff8548');
      oval(xx,yy,radius*.7,radius*.7,'#ffcd55');
      star(xx,yy,max(1,round(radius*.87)),white);
      for(let i=0;i<11;i++){
        const k=(i*.316+t*1.65)%1;
        const cx=xx+sin(i*25+t*5)*radius*(1+1.31*k);
        const cy=yy-radius*(k*3)+cos(i*11)*radius;
        rect(cx,cy,1+radius*.1,1+radius*(1-k)*.35,i%3===0?white:gold);
      }
    }
  }
  return palm;
}
function distantRuler(t,title=false){
  const {y,h}=sunStage(title);
  const angry=!title&&run.rage>0&&!run.between;
  const since=title?((t+1)%4.6):t-run.order;
  const wind=title?.55+.35*sin(2.3*t):1-smoothstep(.15,.94,since);
  const lift=angry?.93+.07*sin(18*t):.54+wind*.44+.013*sin(6*t);
  const palm=ruler(C,y,h,t,lift,title?0:radio.ownerMouth,angry?1:title?.34+.2*wind:wind*.93,angry);
  if(title||run.finale||run.between)return;
  // The owner feeds the next attack from his outstretched hands.
  const blast=angry&&t-run.rageAt<.42,age=blast?t-run.rageAt:since;
  const amount=1-smoothstep(.01,.42,age);
  if(!amount)return;
  g.save();g.globalAlpha=amount;
  for(const b of run.bugs){
    if(b.dead||!blast&&b.sent!==run.order)continue;
    const a=locate(b);
    const sign=b.lane<0?-1:1;
    const startX=C+sign*palm.x;
    const hue=angry?'#ff193c':since<.08?'#fff7ba':'#ffb43f';
    const t0=clamp(age*2.32);
    for(let j=0;j<25;j++){
      const f=t0+(1-t0)*j/24;
      const xx=lerp(startX,a.x,f)+sign*h*.24*sin(PI*f);
      const yy=lerp(palm.y,a.mid,f)-h*.21*sin(PI*f);
      rect(xx,yy,2,1,hue);
      if(j%5===0)star(round(xx),round(yy),1,'#fff9c9');
    }
  }
  g.restore();
}
const ownerWords=['ONLY','I','CAN','RULE','THE','WORLD'];
function boast(t,y){
  const f=smoothstep(.06,.19,t)*(1-smoothstep(2.99,3.26,t));
  if(!f)return;
  const size=W<550?2:3;
  const width=size*87+30,height=size*18+16,left=C-width/2;
  y=round(y-height-13);
  g.save();g.globalAlpha=f;
  frame(left-3,y-3,width+6,height+8,7,ink);
  frame(left,y,width,height,5,'#ff8648');
  frame(left+1,y+1,width-2,height-5,4,'#fff7d5');
  for(let i=0;i<14;i++)rect(C-13+i,y+height-1+i,27-2*i,3,ink);
  for(let i=0;i<12;i++)rect(C-11+i,y+height-4+i,23-2*i,1,'#fff7d5');
  for(let row=0;row<2;row++){
    const start=row*3,full=ownerWords.slice(start,start+3).join(' ');
    let x=C-round((full.length*6-1)*size/2);
    for(let i=start;i<start+3;i++){
      const str=ownerWords[i];
      if(t>=ownerTiming[i]){
        const jump=round((1-smoothstep(0,.105,t-ownerTiming[i]))*3);
        word(str,x,y+6+row*size*10-jump,size,i===1||i===5?'#bd392d':ink,'left',1,1,null);
      }
      x+=(str.length+1)*6*size;
    }
  }
  g.restore();
}
function opening(){
  const r=run,t=COMMAND_SECONDS-r.command;
  const anchor=sunStage(),close=1-smoothstep(3.15,4.39,t);
  const target=min(W*.70,H*.475);
  const h=round(lerp(anchor.h,target*(.955+.045*smoothstep(0,2.9,t)),close));
  const y=round(lerp(anchor.y,H*.745,close));
  const zoom=h/anchor.h;
  g.save();g.translate(C,y);g.scale(zoom,zoom);g.translate(-C,-anchor.y);
  drawWorld(t);g.restore();
  // Pixel rays radiate from the sunset during the command.
  if(close>0){
    g.save();g.globalAlpha=.14*close;
    for(let i=0;i<27;i++){
      const a=PI*2*i/27+.13*t;
      const l=max(W,H);
      const b=y-h*.38;
      pixelShape(i%2?'#ffe993':'#ffbc57',C,b,C+l*cos(a-.037),b+l*sin(a-.037),C+l*cos(a+.038),b+l*sin(a+.038));
    }
    g.restore();
  }
  const lift=.22+.78*smoothstep(.54,2.40,t);
  const power=smoothstep(1.1,2.55,t)*(1-.14*smoothstep(3.5,4.4,t));
  const motion=ownerTiming.reduce((v,time,i)=>max(v,clamp(1-abs(t-time-.08)/(i===5?.42:.185))),0);
  const palm=ruler(C,y,h,t,lift,motion,power);
  // Two Claudes coalesce over the palms, then leap directly into their lanes.
  const appear=smoothstep(2.12,2.74,t),arc=smoothstep(3.34,4.45,t);
  const giant=r.wave===FINAL;
  for(const s of [-1,1]){
    if(!appear)continue;
    const a=locate({p:s<0?.43:.27,id:s<0?2:3,lane:s,age:1,kind:'bug'});
    const ox=C+s*palm.x,oy=palm.y-h*.15+sin(5*t)*2;
    const x=lerp(ox,giant?C:a.x,arc)+s*sin(arc*PI)*min(W*.15,65);
    const foot=lerp(oy,giant?Y:a.bottom,arc)-sin(arc*PI)*h*.37;
    const w=lerp(h*.285,giant?29:a.w,arc)*appear;
    haze(x,foot-w*.3,w,'#ff4520',.53);
    if(w>5){
      bug(x,foot,w,t*1.3,4+s,'bug',0,.65*(1-arc));
      for(let j=0;j<6;j++){
        const k=(j/6+t*2.8)%1;
        rect(x+sin(j*21)*w*.56,foot-w*(.31+k*.94),1,2,'#fff88e');
      }
    }
  }
  if(arc>.38){
    const f=smoothstep(.38,1,arc);
    const a=locate({p:0,age:0,lane:0,id:1,kind:'lead',lead:true,family:r.model.family});
    const w=(giant?bossExtent(0):a.w)*f;
    const foot=giant?lerp(y,bossPosition(0).y+w*.38,f):lerp(y,a.bottom,f);
    haze(C,y,h*.94,'#ffb354',sin(PI*f));
    if(w>6){
      bug(C,foot,w,0,1,'lead',0,giant?.92:0);
      if(!giant)regalia(C,foot,w,0,1,r.model.family,0);
    }
  }
  if(close>0){
    for(let i=0;i<53;i++){
      const k=(t*.36+i*.731)%1;
      const x=C+(i%2?-1:1)*(.21+(i*47%101)*.004)*W;
      const cy=H*(1-k);star(round(x+sin(t*3+i)*5),round(cy),i%7===0?2:0,i%3?gold:white);
    }
  }
  boast(t,y-h-3);
  if(mode==='playing'){
    if(W>=580||H>=465)icon('sound',W-38,14);
    if(!coop.live||isHost())smallAction('release',W-77,H-37,63,'SKIP',white);
    if(close>.05){
      g.save();g.globalAlpha=close;
      const width=181,x=W<411?13:C-width/2;
      frame(x,H-43,width,30,3,'#130d2bea');
      rect(x,H-42,2,28,'#ff9246');rect(x+width-2,H-42,2,28,'#ff9246');
      word('THE OWNER',x+width/2,H-39,1,gold,'center',1,3);
      word('COMMANDER OF THE CLAUDES',x+width/2,H-26,1,white,'center',0,1);
      g.restore();
    }
  }
}
