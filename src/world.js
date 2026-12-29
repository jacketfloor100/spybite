// Everything is drawn on a low resolution grid. Static scenery is cached per resize.
const {floor,round,abs,sin,cos,max,min,pow,PI}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(x,a));
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(lo,hi)=>lo+Math.random()*(hi-lo);
function randomStream(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function surface(w,h){
  const el=document.createElement('canvas'); el.width=w; el.height=h;
  const ctx=el.getContext('2d');ctx.imageSmoothingEnabled=false;return ctx;
}
let g,W,H,S,C,Y,sky,deck,glints=[],stars=[],lights=[];

function rect(x,y,w,h,c){
  if(w<=0||h<=0)return;
  g.fillStyle=c;g.fillRect(round(x),round(y),max(1,round(w)),max(1,round(h)));
}
function grad(y,dy,stops){
  const col=g.createLinearGradient(0,y,0,y+dy);
  stops.forEach((s,i)=>Array.isArray(s)?col.addColorStop(...s):col.addColorStop(i/(stops.length-1),s));
  return col;
}
function dot(x,y,c){g.fillStyle=c;g.fillRect(round(x),round(y),1,1)}
function line(x1,y1,x2,y2,c,w=1){
  const n=max(1,Math.ceil(max(abs(x2-x1),abs(y2-y1))));
  g.fillStyle=c;for(let i=0;i<=n;i++)g.fillRect(round(lerp(x1,x2,i/n)),round(lerp(y1,y2,i/n)),w,w);
}
function haze(x,y,r,c,strength=1,sy=1){
  g.save();g.translate(x,y);g.scale(1,sy);g.globalCompositeOperation='lighter';g.globalAlpha*=strength;
  const f=g.createRadialGradient(0,0,0,0,0,r);f.addColorStop(0,c);f.addColorStop(1,'#00000000');
  g.fillStyle=f;g.fillRect(-r,-r,r*2,r*2);g.restore();
}
function oval(x,y,rx,ry,c){
  g.fillStyle=c;ry=round(max(1,ry));
  for(let i=-ry;i<=ry;i++){
    const half=round(rx*Math.sqrt(1-i*i/(ry*ry)));g.fillRect(round(x)-half,round(y)+i,2*half+1,1);
  }
}
function star(x,y,d,c){
  rect(x-d,y,d*2+1,1,c);rect(x,y-d,d*2+1,1,c);
  if(d>=3)rect(x-1,y-1,3,3,c);
}
function city(){
  const prev=g;
  g=sky=surface(W+24,H+16);g.translate(12,8);
  const rand=randomStream(54811),int=(a,b)=>floor(lerp(a,b+1,rand())),one=a=>a[floor(rand()*a.length)];
  stars=[];lights=[];glints=[];
  const left=-12,right=W+12,base=Y+6;
  rect(left,-8,W+24,Y+25,grad(0,Y,[[0,'#100e36'],[.30,'#342778'],[.55,'#7744ba'],[.715,'#d351a3'],[.85,'#ff796e'],[1,'#ffb966']]));
  haze(C,Y*.93,W*.43,'#ff5128',.48,Y/W*1.32);
  for(let i=0;i<W*Y/540;i++){
    const x=int(left,right),y=int(-2,Y*.64);
    if(rand()<.10)stars.push([x,y,rand()*PI*2]);
    else dot(x,y,one(['#fff6d8bb','#e6c7ff88','#d8ceff99','#60dbff77']));
  }
  // Sunset through banks of windswept pixel clouds.
  for(let i=0;i<45;i++){
    const u=rand(),x=int(left,right),y=round((.24+u*.67)*Y),l=int(9,78);
    if(abs(x-C)<W*.21 && y>Y*.6)continue;
    const dark=one(['#35217d77','#37267388','#6b319377']);
    for(let j=0;j<6;j++){
      const w=int(3,l),h=int(1,5),a=x+int(-l/3,l/3),b=y+int(-3,5);
      rect(a,b,w,h,dark);rect(a+1,b+h,w*.8,1,u>.35?'#ff94b273':'#a474f045');
    }
  }
  const r=round(min(H*.153,W*.14)),cy=round(Y*.902);
  haze(C,cy,r*2.4,'#ff7420',.58);
  let sun=grad(cy-r,r*1.05,['#ffffbc','#ffc353','#ff693f']);
  for(let i=-r;i<r;i++){
    if(i>-r*.49 && (i+r)%7<1+(i>-r*.22)+(i>r*.05)) continue;
    const d=round(Math.sqrt(r*r-i*i));rect(C-d,cy+i,d*2+1,1,sun);
  }
  for(let i=0;i<48;i++){
    let x=int(-12,right),y=int(.58*Y,Y);if(abs(x-C)<r*.85)continue;
    rect(x,y,int(4,56),1,one(['#ffe6aa80','#ff98a6aa','#ffbb8480']));
  }
  function spire(x,y,h,c,lit=true){
    rect(x,y-h,1,h,c);rect(x-1,y-h*.49,3,h*.5,c);rect(x-2,y-3,5,4,c);
    if(lit){rect(x,y-h,1,2,'#ff87a2');lights.push([x,y-h,rand()*6])}
  }
  // Parallax is suggested by the different contrast and scale of each district.
  for(let layer=0;layer<3;layer++){
    const colors=[['#b05389','#ba557d','#cb5f84'],['#713f89','#85448c','#633d8d'],['#392c72','#482f76','#332968']][layer];
    for(let x=left;x<right;){
      const w=int(5+layer*4,14+layer*10),d=abs(x+w/2-C)/W*2;
      const h=round((int(6,28)-6*layer+pow(d,1.1)*int(18,96+layer*12))*S);
      const y=base-h,c=one(colors),b=layer==0?'#ff9766':layer==1?'#ff768c':'#ff759e';
      rect(x,y,w,h,c);
      if(rand()<.7)rect(x+2,y-int(2,6),w*.57,7,c);
      if(rand()<.48)spire(x+int(2,w-2),y,int(6,layer*12+14),c,layer>0);
      rect(x<C?x+w-2:x,y,2,h,b+'55');
      for(let j=y+2;j<base;j+=3+layer){
        if(rand()<.44)continue;
        for(let k=x+2;k<x+w-2;k+=3+layer){
          if(rand()<.53)rect(k,j,layer+1,1,one([b+'c2','#ffac9ca6','#908cff99','#7f66ce8c']));
        }
      }
      x+=w+int(-1,2);
    }
  }
  haze(C,Y,r*1.9,'#ff673c',.5,.69);
  function tower(cx,dy,w,style,side){
    let x=round(C+cx*W),y=base-round(dy*S);w=round(w*S);
    const c=['#151843','#1d2052','#251a4f','#111436'][style%4];
    const hi=['#463788','#39377e','#372e72','#2f2864'][style%4],d=base-y;
    const rim=side<0?x+w-2:x;
    rect(x,y,w,d,c);rect(x,y,w,2,hi);rect(rim,y,2,d,'#ba4f95');
    rect(rim,y+1,1,d,'#ff8894');rect(side<0?x+w*.72:x+2,y+1,w*.25,d,hi+'99');
    rect(x+4,y-6,w*.61,6,c);rect(x+5,y-5,w*.54,1,hi);
    rect(x+w*.29,y-9,w*.22,4,hi);
    spire(x+floor(w*.42),y-6,int(13,36),c);spire(x+6,y,int(6,18),c,false);
    const col=one(['#eb64ab','#6f8bed','#43b3ea','#ff916d']);
    for(let j=y+6;j<base-3;j+=5){
      if((j-y)%30===1){rect(x-1,j,w+2,3,'#101336');rect(x,j,w,1,hi);continue}
      for(let k=x+3;k<x+w-3;k+=5){
        let cc=rand()<.5?hi:rand()<.3?col:hi+'77';
        rect(k,j,3,2,cc);
        if(cc==col&&rand()<.13)glints.push([k,j,rand()*7]);
      }
    }
    if(style%2===1){
      rect(x+3,y+3,w-7,2,'#100d32');rect(x+3,y+3,w-7,1,col);
      rect(x+w*.62,y+1,3,d,c);
    }
    for(let j=0;j<3;j++)rect(x+w*.71,y+9+j*4,w*.23,2,'#161339');
  }
  for(let s of [-1,1]){
    tower(s*.17-.013,s>0?37:44,17,2,s);
    tower(s*.236-.022,s>0?84:67,28,1,s);
    tower(s*.298-.024,s>0?66:95,29,2,s);
    tower(s*.357-.03,s>0?111:78,40,1,s);
    tower(s*.426-.03,126,50,0,s);
    tower(s*.495-.044,156,56,3,s);
  }
  for(let side of [-1,1]){
    // Bulky rooftop service towers with conduits, louvers and neon signage.
    const x=side==-1?-12:W+12,bw=round(W*(side==-1?.107:.103))+12;
    const iy=round(Y-(side==-1?109:94)*S),h=base-iy,ix=x-side*bw;
    function box(a,b,w,h,c){rect(side<0?ix-a-w:ix+a,iy+b,w,h,c)}
    box(0,0,bw,h,'#0c1029');box(1,1,bw,h-1,'#141738');box(0,1,4,h-1,'#432d71');
    box(-1,0,2,h,'#96529f');box(2,-2,bw,5,'#11112c');box(-2,-3,bw,2,'#554396');
    box(10,-10,26,8,'#10112d');box(12,-12,22,2,'#303871');box(33,-6,30,4,'#292256');
    for(let i=0;i<7;i++){box(34,9+i*8,39,4,'#262658');box(35,10+i*8,35,1,'#43477d');}
    for(let i=0;i<3;i++){box(26+i*6,1,5,h-1,'#090d28');box(26+i*6,1,2,h-1,'#383372');}
    for(let i=35;i<h;i+=25){box(24,i,32,5,'#0b0c26');box(24,i,32,1,'#525495');}
    box(-6,h-34,bw,35,'#0b0c25');box(-5,h-33,bw,1,'#40437b');
    for(let i=0;i<4;i++){box(2,h-29+i*6,bw,4,'#1d2146');box(2,h-29+i*6,23,1,'#37386e')}
    let pink=side<0,neon=pink?'#ff3889':'#11def7',bulb=pink?'#fff0d8':'#c1ffff';
    const zip=round(ix+side*6);
    box(-11,5,34,61,'#090c29');box(-10,6,32,58,'#4c3f7a');box(-9,7,30,56,'#110f2e');
    box(-8,8,28,1,neon);box(-8,61,28,1,neon);box(-8,9,1,52,neon);box(19,9,1,52,neon);
    box(-7,9,26,52,pink?'#4b103c':'#0b2b53');
    const drawNeon=(xx,yy,dx,dy)=>{rect(zip+xx,iy+yy,dx,dy,neon);if(dy>1&&dx>1)rect(zip+xx,iy+yy,dx-1,dy-1,bulb)};
    // A watching eye and double chevrons.
    for(let i=0;i<4;i++){
      drawNeon(-4-i*2,16+i*2,i?3:9,3);if(i)drawNeon(2+i*2,16+i*2,3,3);
      drawNeon(-4-i*2,30-i*2,i?3:9,3);if(i)drawNeon(2+i*2,30-i*2,3,3);
    }
    drawNeon(-2,21,5,7);drawNeon(-3,22,7,5);
    for(let j=0;j<2;j++)for(let i=-4;i<=4;i++)drawNeon(i*2-1,43-abs(i)*1.5+10*j,3,4);
    haze(zip,iy+32,32,neon,.25,1.6);haze(zip,iy+25,15,neon,.38);
    // Sagging cables break up the skyline.
    for(let i=0;i<4;i++){
      const span=round(W*(i<2?.25:.175)),a=iy-int(45,70),end=Y-round(S*(side>0?87:69))-i*4;
      const sag=int(15,29);
      for(let j=0;j<span;j++){
        const t=j/span,k=lerp(a,end,t)+sag*4*t*(1-t);
        if(k>=iy+4&&j>bw-10&&j<bw+12)continue;rect(x-side*j,k,1,i==1?2:1,'#0f1231');
        if(i==1&&j%25==0)rect(x-side*j,k,3,4,'#0f1231');
      }
    }
  }
  rect(-12,Y-2,W+24,9,'#171533');rect(-12,Y-2,W+24,1,'#f583ab');
  for(let x=-8;x<W+12;x+=13){
    rect(x,Y-4,3,6,'#171638');rect(x,Y-4,3,1,'#746497');rect(x+3,Y,8,1,'#ae5393');
  }
  g=prev;
}
function rooftop(){
  const prev=g;
  g=deck=surface(W+24,H+16);g.translate(12,8);
  const rd=randomStream(8653),int=(a,b)=>floor(lerp(a,b+1,rd()));
  // Project world-space panel seams and guard rails through the same vanishing point.
  const start=Y+2,vp=start-round(29*S),end=H+8;
  const k=y=>(y-vp)/(start-vp);
  const ray=(x,y)=>round(C+x*k(y));
  rect(-12,start,W+24,end-start,grad(start,H-start,[[0,'#8a6396'],[.1,'#443e79'],[.3,'#262956'],[.7,'#14193a'],[1,'#090e26']]));
  const step=W*.067;
  for(let y=start;y<end;y++){
    const t=(y-start)/(H-start);
    for(let i=-10;i<10;i++){
      const p=ray((i+.5)*step,y),q=ray((i+1.5)*step,y),u=q-p;
      if(p>W+12||q<-12)continue;
      rect(p,y,u,1,i%2?'#110d321f':'#504f9019');
      rect(p,y,max(1,k(y)*.7),1,'#0a1031');
      rect(p+max(1,k(y)*.7),y,max(1,k(y)*.35),1,t<.6?'#8980c952':'#6558923d');
      if(rd()<.26)rect(p+int(2,u*.54),y,u*rd()*.4,1,'#5551972b');
      if(rd()<.34)rect(p+int(2,u*.55),y,u*rd()*.39,1,'#08112b38');
    }
  }
  haze(C,start-3,W*.18,'#ff593f',.48,.62);
  for(let i=0;i<300;i++){
    const t=rd()**2,y=round(lerp(start,H,t)),x=C+(rd()-rd())*W*.11;
    rect(x,y,int(1,20),1,'rgba(255,128,109,'+(.34*rd()*(1-t))+')');
  }
  for(let y=start, gap=4*S;y<end;y+=round(gap),gap*=1.42){
    const d=max(1,round(.6*k(y)));
    rect(-12,y,W+24,d,'#080c26');rect(-12,y+d,W+24,1,'#9899ec55');
    for(let i=-10;i<10;i++){
      const x=ray((i+.5)*step,y),sz=round(k(y));
      for(let s of [-1,1]){
        let x1=x+4*sz*s;
        rect(x1,y+2*d+1,max(1,sz*.6),max(1,sz*.4),'#0a0f2b');
        if(rd()<.44)rect(x1,y+2*d+1,sz,1,'#7f76b67c');
        if(s>0&&rd()<.5)rect(x1+sz*3,y+d+2,sz*4,sz*.4,'#10132cd9');
      }
    }
  }
  for(const s of [-1,1]){
    const bar=(offset,y,w,c)=>{
      const a=ray((offset)*W*s,y),b=ray((offset+w)*W*s,y);
      rect(min(a,b),y,abs(a-b),1,c);
    };
    for(let y=start;y<end;y++){
      bar(.178,y,.05,'#090d26');bar(.182,y,.029,'#3a437c');bar(.187,y,.018,'#111530');
      bar(.156,y,.002,'#6461ac');bar(.158,y,.006,'#090e28');
      bar(.171,y,.003,'#968abe');bar(.145,y,.005,'#ed9c55');
      bar(.134,y,.003,'#dd7858');bar(.19,y,.004,'#3ea5e5');
      let p=(y-vp)/S;
      if(floor(390/p)%3!=0){bar(.19,y,.009,'#36e5ff');bar(.192,y,.004,'#bcfffa')}
      if(floor(580/p)%2==0)bar(.133,y,.019,'#1e2146');
    }
    // Low sidewalls and runway lighting.
    for(let y=start-4;y<Y+H*.212;y++){
      const slope=(y-start+4)/(H*.212);
      const x=(.201+slope*.36)*W,l=s<0?C-x:C+x;
      const z=max(0,round(W*.55-x));
      rect(s<0?l-z:l,y,z,1,'#0c102c');rect(s<0?l-6:l,y,6,1,'#2d2f68');
      rect(s<0?l-3:l,y,3,1,'#454d96');
    }
    for(let i=0;i<17;i++){
      const t=i/16, x=round(C+s*(.21+.32*t)*W),y=round(start-5+H*.189*t),z=round(S*(7+t*11));
      rect(x-z/2,y-z,z,z,'#10122c');rect(x-z/2,y-z,z,1,'#8c6fba');
      rect(x-z/2,y-z+1,z,2,'#335093');rect(x-z/2,y-z+2,z*.88,1,'#5da0de');
      if(i%3==0){rect(x-z/2,y-z,z,2,'#38d9ff');rect(x-z/2,y-z,z,1,'#bcffff');haze(x,y-z,z*1.6,'#218afb',.6)}
    }
    for(let i=0;i<170;i++){
      const t=rd(),y=round(start+t*H*.25),x=C+s*(.19+.39*t)*W+int(-20,20);
      rect(x,y,int(1,15),1,rd()<.5?'#6badea39':'#4d69c22d');
    }
  }
  rect(-12,H*.7,W+24,H*.3+8,grad(H*.70,H*.30,['#05081d00','#03061cbd']));
  g=prev;
}
function drawWorld(time,dx=0,dy=0){
  const x=round(dx),y=round(dy);
  g.save();g.translate(x,y);g.drawImage(sky.canvas,-12,-8);
  for(let [sx,sy,t] of stars){
    if(sin(time*2+t)>.74)star(sx,sy,1,'#fff0dc');else dot(sx,sy,'#dedbfa9c');
  }
  for(let [sx,sy,t] of glints)if(sin(time+t*7)>.85)rect(sx,sy,3,1,'#fff0d2');
  for(let [sx,sy,t] of lights)if(sin(time*3+t)>.45){haze(sx,sy,4,'#ff334f',.9);dot(sx,sy,'#ffeec2')}
  g.drawImage(deck.canvas,-12,-8);g.restore();
}
