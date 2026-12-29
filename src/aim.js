// The view model is a row of bevelled sections along the aiming ray.
// Each section shrinks towards the same vanishing point as the bullet path.
function drawAimedWeapon(ctx,w,h,state){
  const t=state.time||0, kick=clamp(state.recoil||0);
  const reload=state.reload>=0?sin(PI*state.reload):0,walk=state.moving||0;
  const s=min(1.18,max(.83,w/570),h/360);
  const ax=state.aimX,ay=state.aimY;
  const nx=clamp(2*ax/w-1,-1,1),ny=clamp(2*ay/h-1,-1,1);
  const swing=sin(8*t)*walk,breath=sin(2.2*t);
  // The wrist follows with less travel than the muzzle. Drop the wrist for low shots
  // so the sights stay below the target, even on a narrow canvas.
  const anchorX=state.anchorX??(w*.5+min(w*.12,86*s)+nx*min(w*.048,37*s));
  const bx=anchorX+s*(swing*2+kick*5-19*reload);
  const shoulderY=h-s*((w<440?88:68)-10*ny-1.3*breath-1.6*walk*sin(16*t));
  const clearance=99*s-min(97*s,abs(ax-bx)*.60);
  const by=(state.anchorY??max(shoulderY,ay+clearance))+s*(kick*7+reload*58);
  const vx=ax-bx,vy=ay-by,len=max(1,Math.hypot(vx,vy));
  const dirX=vx/len,dirY=vy/len;
  const reach=.615/Math.sqrt(1+(len/(341*s))**2)*(1-.11*kick);
  const yaw=clamp(vx/(w*.47),-1,1);
  // A little cant exposes the side of the receiver, while the two sights stay upright.
  const roll=-.093+.135*yaw-.38*reload-.026*kick;
  const ca=cos(roll),sa=sin(roll);
  const sx=s*(1-.115*abs(yaw)),sy=s*(1-.07*abs(ny));
  const dark='#080d20',ink='#111a2d',blue='#4efbff',ivory='#fff8de';
  function project(z,x=0,y=0){
    const along=z*reach/(1-.47*(1-z));
    const size=1-.47*z/(.53+.47*z);
    return [bx+vx*along+(x*ca-y*sa)*sx*size,by+vy*along+(y*ca+x*sa)*sy*size];
  }
  // Solid faces only. Draw the nearest end last to occlude details on the hidden side.
  ctx.save();
  ctx.lineJoin='bevel';
  function poly(c,pts,stroke=0,border=dark){
    ctx.beginPath();ctx.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
    ctx.closePath();ctx.fillStyle=c;ctx.fill();
    if(stroke){ctx.strokeStyle=border;ctx.lineWidth=stroke*s;ctx.stroke()}
  }
  const bevel=(x,y,u,v,k)=>[[x+k,y],[u-k,y],[u,y+k],[u,v-k],[u-k,v],[x+k,v],[x,v-k],[x,y+k]];
  const draws=(z,arr)=>arr.map(([x,y])=>project(z,x,y));
  function plate(z,x,y,u,v,k,c,stroke=0){
    poly(c,draws(z,bevel(x,y,u,v,k)),stroke)
  }
  const armor=['#fff7db','#e7e6ce','#a2a7ab','#575f74','#333d56','#515d70','#c4c5b7','#ffffed'];
  const steel=['#8297aa','#455b74','#26384d','#1b2b44','#111c2f','#263449','#3e5066','#688196'];
  const black=['#344963','#24324a','#172438','#111a2e','#0a1227','#152037','#24364f','#4e6076'];
  const trim=['#cbfffe','#70ffff','#1cdaed','#2083a0','#146085','#25889a','#30e7fa','#92ffff'];
  function hull(far,near,x,y,u,v,k,palette,cap,stroke=1.3,drawCap=true){
    const points=bevel(x,y,u,v,k),a=draws(far,points),b=draws(near,points);
    // Extrude each face whose outward normal faces the viewer.
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      const cross=(a[j][0]-a[i][0])*(b[i][1]-a[i][1])-(a[j][1]-a[i][1])*(b[i][0]-a[i][0]);
      if(cross>0)poly(palette[i],[a[i],a[j],b[j],b[i]],stroke,stroke>.85?dark:palette[i]);
    }
    if(drawCap)poly(cap,b,stroke);
  }
  const top=(x,y,u,v,far,near,c,edge=0)=>poly(c,[project(far,x,y),project(far,u,y),project(near,u,v),project(near,x,v)],edge);
  function flank(x,y,v,far,near,c,edge=0){
    const side=vx<0?-1:1;
    if(abs(vx)*reach<abs(x)*sx*.47)return;
    poly(c,[project(far,side*x,y),project(far,side*x,v),project(near,side*x,v),project(near,side*x,y)],edge);
  }
  // Gloved fingers wrap around a dark grip. The arm continues behind the HUD.
  const hand=(c,...pts)=>{
    const xy=[];
    for(let i=0;i<pts.length;i+=2)xy.push([bx+s*(pts[i]+pts[i+1]*.11*yaw),by+s*pts[i+1]]);
    poly(c,xy)
  };
  hand(dark,-38,4,-29,-7,21,0,44,15,66,50,123,150,22,149,-19,67,-39,38);
  hand('#202e47',-32,13,3,9,28,6,43,23,62,52,109,142,31,144,-18,59,-33,32);
  hand('#35435a',2,12,29,8,44,31,67,65,51,72,26,56,7,37);
  hand('#607086',25,15,34,16,61,53,43,42,31,29);
  hand('#10192e',-34,14,-25,20,-8,48,19,60,51,90,34,98,-9,61,-36,35);
  hand('#0f162c',-12,61,22,46,46,43,64,49,74,63,49,59,19,68,0,78);
  hand('#536178',-8,62,23,48,50,45,61,50,28,52,0,68);
  hand('#263a51',-12,68,8,74,35,92,50,114,35,120,2,82);
  hand('#70acbc',27,48,44,45,52,47,32,51);
  hand('#846377',-19,46,-2,53,9,54,6,57,-12,52);
  // Muzzle shroud, energy collar, and stepped front sight.
  hull(1,.935,-23,-21,23,21,8,black,ink,2.5);
  hull(.935,.892,-24,-22,24,22,7,steel,'#101625',1.3);
  hull(.892,.858,-21,-20,21,20,6,trim,blue,.6);
  hull(.858,.787,-25,-23,25,23,7,black,dark,1.8);
  hull(.79,.696,-27,-24,27,26,6,steel,'#2f3d55',1.4);
  hull(.79,.698,-5,-35,5,-22,2,steel,ink,1.1);
  plate(.696,-2.5,-33,2.5,-27,1,blue);
  // The lower rail and independent ivory slide travel along the barrel under recoil.
  hull(.70,.105,-29,0,29,32,9,black,'#0c192c',1.4);
  const slide=kick*.046;
  hull(.70-slide,.295-slide,-31,-26,31,17,8,armor,'#536079',1.4);
  top(-14,-26,14,-26,.667-slide,.32-slide,'#d6d7c7');
  top(-11,-26,11,-26,.65-slide,.37-slide,'#fffce9');
  top(-6,-26,6,-26,.632-slide,.397-slide,'#dae1d7');
  top(-4,-26,4,-26,.606-slide,.414-slide,'#18374b');
  top(-2,-26,2,-26,.578-slide,.429-slide,blue);
  for(const side of [-1,1]){
    top(side*16,-26,side*19,-26,.626-slide,.345-slide,'#9ea9ac');
    top(side*16,-26,side*18,-26,.595-slide,.5-slide,ivory);
  }
  flank(31,-12,12,.688-slide,.32-slide,'#36475f',1);
  flank(31,-9,7,.625-slide,.36-slide,'#0b1b31');
  flank(31,-6,0,.605-slide,.395-slide,'#27bacd');
  flank(31,-6,-3,.58-slide,.42-slide,'#bcffff');
  for(let i=0;i<5;i++)flank(29,17,23,.604-i*.054,.577-i*.054,'#060e21');
  hull(.297-slide,.256-slide,-30,-25,30,25,7,black,ink,1.25);
  hull(.255-slide,.224-slide,-29,-24,29,23,6,steel,ink,1);
  hull(.224-slide,.065-slide,-34,-29,34,27,9,armor,'#6f7990',1.5);
  top(-16,-29,16,-29,.217-slide,.1-slide,'#c3c5ba');
  top(-13,-29,13,-29,.211-slide,.124-slide,'#2e394c');
  top(-8,-29,8,-29,.209-slide,.145-slide,'#efaa34');
  top(-6,-29,6,-29,.193-slide,.162-slide,'#fff099');
  flank(34,-10,13,.207-slide,.086-slide,'#8c9396');
  flank(34,-7,0,.198-slide,.115-slide,'#ffac2a',.9);
  for(let i=0;i<3;i++)flank(34,4,12,.194-i*.039-slide,.177-i*.039-slide,'#344052');
  // Rear cap, iron sights and lit ammunition display.
  hull(.066-slide,0-slide,-33,-27,33,31,10,steel,'#34445b',2);
  const z=-slide;
  plate(z,-30,-24,30,26,9,'#536882');
  plate(z,-30,-22,30,27,9,'#26344c');
  plate(z,-29,-20,29,16,7,'#141e31');
  plate(z,-27,-18,27,15,6,'#415067');
  plate(z,-24,-16,24,13,5,'#0a1223',1);
  plate(z,-21,-14,21,11,3,'#102134');
  plate(z,-18,19,18,24,2,'#090f20');
  plate(z,-12,20,12,22,.5,'#7c889b');
  for(let side of [-1,1]){
    const x=side*24;
    plate(z,x-1,17,x+1,19,.3,'#acbdbe');
    const xx=side*17;
    hull(.117-slide,z,xx-5,-39,xx+5,-23,3,black,'#0d182d',1.3);
    plate(z,xx-2,-35,xx+2,-30,.6,blue);
    plate(z,xx-2,-35,xx+2,-33,.4,'#f6fff7');
  }
  plate(z,-16,-29,16,-21,2,'#101a29');
  plate(z,-8,-26,8,-24,1,'#66a3ad');
  const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
  const count=String(clamp(state.ammo|0,0,99)).padStart(2,'0');
  const lit=state.ammo<5?'#ff9263':'#8dfffa';
  for(let m=0;m<2;m++)for(let i=0;i<15;i++)if(digits[Number(count[m])][i]==='1'){
    const x=-10.5+12*m+(i%3)*3,y=-9+floor(i/3)*3;
    poly(lit,draws(z,[[x,y],[x+3.15,y],[x+3.15,y+3.15],[x,y+3.15]]))
  }
  for(let j=0;j<4;j++){
    const x=-15+j*8;
    plate(z,x,8,x+6,9.6,.3,j*6<state.ammo?lit:'#324863');
  }
  // Return the spot just beyond the front rim, along the actual line of fire.
  const nose=project(1),tip=min(12*s,len*(1-reach)*.2);
  const x=nose[0]+tip*dirX,y=nose[1]+tip*dirY;
  if(kick>.68&&state.flash!==false){
    ctx.translate(x,y);ctx.rotate(Math.atan2(dirY,dirX));ctx.scale(s,s);
    ctx.globalAlpha*=clamp((kick-.68)*5);
    poly('#18d9ed',[[-7,-7],[4,-9],[18,-16],[14,-7],[38,-2],[14,5],[19,14],[3,8],[-9,9]]);
    poly('#aefcff',[[-6,-4],[12,-7],[9,-4],[27,0],[10,3],[11,7],[-6,4]]);
    poly('#fff',[[-6,-3],[16,0],[-5,4]]);
    ctx.fillStyle=blue;ctx.fillRect(27,-11,3,3);ctx.fillRect(24,7,2,2);
  }
  ctx.restore();
  return {x,y,baseX:bx,baseY:by};
}
