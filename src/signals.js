// Combat cues use projected enemy coordinates, even for different phone and desktop views in a room.
function beam(a,b,color,t,arc=7){
  let x=a.x,y=a.mid;
  const n=24;
  for(let j=1;j<=n;j++){
    const u=j/n,nx=lerp(a.x,b.x,u);
    const ny=lerp(a.mid,b.mid,u)-arc*sin(PI*u)+sin(t*9+u*17)*1.2;
    line(x,y,nx,ny,'#24123197',3);
    line(x,y,nx,ny,color,1);
    if((j+floor(t*18))%7===0)rect(nx-1,ny-1,3,3,white);
    x=nx;y=ny;
  }
}
function drawTricks(r,bugs){
  const t=r.t;
  for(const b of bugs){
    const a=locate(b),{x,y,mid,w,bottom}=a;
    if(b.twin>b.id){
      const twin=bugs.find(v=>v.id===b.twin);
      if(twin)beam(a,locate(twin),'#50efff',t,14);
    }
    if(!b.lead)continue;
    if(b.mark){
      const victim=bugs.find(v=>v.id===b.mark);
      if(victim)beam(a,locate(victim),'#ff315e',t,22);
    }
    if(b.mirror){
      const ox=2*C-x;
      g.save();g.globalAlpha=.71+.12*sin(t*14);
      bug(ox,bottom,w,b.age,b.id,b.kind,0,0,0,r.rage>0);
      regalia(ox,bottom,w,b.age,b.id,'Fable');
      for(let j=0;j<5;j++){
        const dy=((t*1.8+j*.238)%1)*w*.91;
        rect(ox+sin(j*34+t*6)*w*.25-w*.16,bottom-dy,w*.32,2,'#ccb5ffba');
      }
      g.restore();
      oval(x,y,w*.41,w*.055,'#120725');
      rect(x-w*.24,y+w*.037,w*.48,2,'#b66dff');
    }
    if(b.family==='Haiku'&&!b.pin){
      for(let j=2;j>0;j--){
        const past=locate({...b,age:max(0,b.age-.062*j)});
        g.save();g.globalAlpha=.36-j*.09;
        bug(past.x,bottom,w,b.age,b.id,b.kind);
        regalia(past.x,bottom,w,b.age,b.id,b.family);
        g.restore();
      }
    }
    if(b.family==='Instant'){
      const phase=surgePhase(b);
      if(phase<.57){
        const p=phase/.57;
        for(let s of [-1,1])for(let j=0;j<3;j++){
          const k=x+s*(w*.44+6+j*6+(1-p)*14);
          line(k,mid,k+s*4,mid-5,cyan,2);line(k,mid,k+s*4,mid+5,cyan,2);
        }
      }else if(phase<1.1){
        for(let j=0;j<11;j++){
          const dx=w*(j/10-.5),dy=w*(.15+.25*(sin(t*25+j)*.5+.5));
          line(x+dx,mid,x+dx*.88,mid-dy-w*.39,j%2?cyan:'#9ac1ff',2);
        }
      }
    }
    if(b.locks?.some(Boolean)){
      const c=b.flash?white:'#ffe473';
      haze(x,mid,w*.94,'#ffae2c',.29);
      for(let i=0;i<12;i++){
        const angle=PI*(i/6+1/12),r1=angle+PI/6;
        const point=a=>[x+cos(a)*w*.57,mid+sin(a)*w*.49];
        const [x1,y1]=point(angle),[x2,y2]=point(r1);
        line(x1,y1,x2,y2,'#69351b',3);
        line(x1,y1,x2,y2,c,1);
      }
    }
    if(b.laser||b.fired&&b.family==='Gov'){
      const ex=C+sin(t*5)*15,ey=H*.70;
      for(let side of [-1,1]){
        line(x+side*w*.22,mid-w*.1,ex,ey,b.fired?white:'#ff244b',b.fired?5:1);
      }
      const rad=6+18*b.laser;
      for(let s of [-1,1])for(let d of [-1,1]){
        const tx=ex+s*rad,ty=ey+d*rad;
        line(tx,ty,tx-6*s,ty,'#ff355b',2);
        line(tx,ty,tx,ty-6*d,'#ff355b',2);
      }
    }
  }
}
function lockSprite(b,i){
  const spot=lockSpot(b,i),x=round(spot.x),y=round(spot.y),u=round(spot.rad);
  const tint=b.flash?white:gold;
  haze(x,y,u*2,'#ff9518',.67);
  frame(x-u-1,y-u-1,2*u+3,2*u+4,5,ink);
  frame(x-u,y-u,2*u+1,2*u+1,4,tint);
  frame(x-u+2,y-u+2,2*u-3,2*u-3,3,'#7f3a2a');
  frame(x-4,y-6,9,10,2,white);rect(x-2,y-4,5,5,'#7f3a2a');
  rect(x-5,y-1,11,7,tint);rect(x-1,y,3,3,ink);rect(x,y+2,1,2,ink);
  for(let j=0;j<3;j++){
    rect(x-7+j*5,y+u+1,5,4,ink);
    rect(x-6+j*5,y+u+2,3,2,j<b.locks[i]?gold:'#a04d49');
  }
}
function drawSignals(r,bugs){
  const t=r.t,lead=bugs.find(b=>b.lead);
  function callout(a,msg,tint,ratio=1){
    const w=msg.length*6+14;
    const x=clamp(round(a.x-w/2),5,W-w-5),y=max(62,round(a.bottom-a.w*.93)-20-(a.scanning?17:0));
    frame(x-1,y-1,w+2,18,3,ink);
    frame(x,y,w,15,2,'#271530');
    rect(x+2,y+13,w-4,2,'#512342');rect(x+2,y+13,(w-4)*clamp(ratio),2,tint);
    word(msg,x+w/2,y+3,1,tint,'center',1,1);
  }
  for(const b of bugs){
    const a=locate(b),{x,mid,w}=a;
    if(b.twin>0){
      for(const s of [-1,1]){
        rect(x+s*w*.38-1,mid-3,3,6,cyan);rect(x+s*w*.38-2,mid-1,5,2,white);
      }
    }
    if(b.stun>0&&b.twin===-1){
      for(let j=0;j<3;j++)star(x+sin(t*8+j*2.1)*w*.31,mid-w*.5+cos(t*8+j*2.1)*3,2,cyan);
    }
    if(b.id===lead?.mark){
      const rad=w*.47;
      for(let s of [-1,1])for(let d of [-1,1]){
        const xx=x+s*rad,yy=mid+d*rad*.79;
        line(xx,yy,xx-6*s,yy,'#ff2157',3);
        line(xx,yy,xx,yy-6*d,'#ff2157',3);
        rect(xx-1,yy-1,2,2,white);
      }
      callout({...a,scanning:b.p>.89},'DRAIN','#ff869a',lead.drain/lead.drainTime);
    }
    if(!b.lead)continue;
    if(b.locks)for(let i=0;i<2;i++)if(b.locks[i])lockSprite(b,i);
    a.scanning=b.p>.89;
    if(b.laser)callout(a,'LASER  '+(b.jam?'1 HIT':'2 HITS'),'#ff768a',b.laser/1.55);
    else if(b.open>0)callout(a,b.family==='Gov'?'JAMMED':b.family==='Opus'?'SHIELD DOWN':'LINK CUT',cyan);
    else if(b.pin>0)for(let s of [-1,1])rect(x+s*w*.42-1,mid-w*.16,3,w*.3,'#87ffbf');
  }
}
