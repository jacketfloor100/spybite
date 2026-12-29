// Spy bugs use the reference's 16 by 10 silhouette, four feet and two one-unit eyes.
// "unit" is continuous. Only projected edges snap, so growing bugs do not jump in size.
function bugShadow(x,y,w,t){
  const d=clamp(w/68,.3,1);
  oval(x,y,w*.46,w*.062,'#07081e77');
  oval(x,y,w*.385,w*.048,'#09051ec4');
  haze(x,y+1,w*.64,'#f8441d',.23*d,.24);
  for(let i=0;i<7;i++){
    const yy=y+w*(.02+i*.021);
    rect(x+sin(i*42.5)*w*.18-w*.135,yy,w*(.09+.13*abs(cos(i*14.8))),1,'#ff996b37');
  }
}
function bug(x,y,w,t,id,kind='bug',hurt=0,attack=0,speech=0,angry=false){
  const unit=w/16,step=sin(11*t+id*5),walk=abs(step),b=round(y-w*.66-walk*unit*.56);
  x=round(x);
  const back=x>C?-1:1,side=x>C?1:-1,shift=clamp(abs(C-x)/W*3,.16,1);
  const edge=max(1,round(w/46)),z=max(1,round(shift*unit*.94)),rise=max(1,round(unit*.5));
  const bodyX=round(x+back*z*.5);
  const bright=kind==='dash',tank=kind==='tank',fl=!!hurt&&w<95;
  const ink='#200e24',dark=fl?'#ffbfc9':angry?'#730e40':tank?'#8c2e1b':bright?'#a01843':'#af341f',dim=fl?'#ffe0d6':angry?'#bd0e35':tank?'#ef6d0f':bright?'#e72b52':'#e55227';
  const main=fl?'#fffce1':hurt?'#ff9352':angry?'#ff303c':tank?'#ffac20':bright?'#ff4060':'#ff7940',light=fl?'#fff':tank?'#fff190':bright?'#ff9b97':'#ffb463';
  const pale=fl?'#fff':tank?'#fffada':bright?'#ffd4ba':'#ffdf9b';
  const e=(u)=>bodyX+round(u*unit),f=v=>b+round(v*unit);
  function box(a,v,dx,dy,c){
    rect(e(a),f(v),max(1,e(a+dx)-e(a)),max(1,f(v+dy)-f(v)),c);
  }
  function cube(a,v,dx,dy){
    const l=e(a),r=e(a+dx),u=f(v),bot=f(v+dy);
    rect(l-edge+min(0,side*z),u-rise-edge,r-l+z+2*edge,bot-u+rise+2*edge,ink);
    rect(l+min(0,side*z),u-rise,r-l+z,bot-u+rise,dark);
    rect(l+min(0,side*z),u-rise,r-l+z,rise,light);
    rect(l,u,r-l,bot-u,main);
    rect(l,bot-max(1,round(unit*.45)),r-l,max(1,round(unit*.45)),dim);
    rect(l+max(0,round(unit*.13)),u,round(unit*.22),bot-u-2,light);
  }
  for(let [i,a] of [-5,-3,2,4].entries()){
    const dy=(i%2?step:-step)*.47;
    cube(a,7.48,1,2.4+dy);
  }
  const arm=step*.26-attack*.62;
  cube(-8,3.95-arm,2.5,2.05);cube(5.5,3.95+arm,2.5,2.05);
  cube(-6,0,12,8);
  // Hard cel shading and a few broken pixels on the sunlit edges.
  box(-6,0,12,.28,pale);box(-6,.27,.24,6.85,light);
  box(5.68,.28,.32,7.28,dim);
  box(-6,7.46,12,.55,dim);
  box(-5.98,7.96,12,.1,dark);
  box(-6,6.93,1.1,.6,dim);box(4.77,6.97,1.23,.7,dim);
  if(w>52){
    box(-5.7,.44,1.37,.25,light);box(-5.44,.32,.69,.27,pale);box(-5.61,.62,.34,.63,light);
    box(-4,.41,.4,.25,light);
    box(5.27,6.45,.43,.57,dim);box(4.28,7.21,.29,.34,dim);
    box(-4.56,7.18,.4,.4,dim);
    box(-7.88,4.05-arm,.68,.23,pale);box(7.18,4.05+arm,.69,.23,pale);
    box(-1.4,7.36,1.5,.18,dim);
  }
  const blink=(t+id*2.19)%5.7>5.60&&!attack&&!angry&&kind!=='demo';
  for(let a of [-4,3]){
    const ex=a+back*.14,ey=blink?3.42:2,eh=blink?.32:1.98;
    box(ex-.12,ey-.13,1.21,eh+.23,dim);
    box(ex,ey+.17,1,eh,'#ffb667');box(ex,ey,1,eh,'#150e25');
    if(w>60&&!blink){
      box(ex+.16,ey+.13,.41,.3,'#45324a');
      if(attack>0){box(ex+.1,ey+.53,.83,.71,'#ff3548');box(ex+.1,ey+.7,.8,.26,'#ffedca')}
    }
    if(angry&&kind!=='giant'){
      const s=a<0?-1:1;
      box(ex-.49,2.27,1.98,1.69,ink);
      box(ex-.26,2.65,1.55,.94,'#fff593');
      box(ex+.17-s*.27,2.58,.57,1.06,ink);
      for(let j=0;j<4;j++)box(ex+.06+s*(j-1.5)*.72,2.23-j*.34,.93,.64,ink);
    }
  }
  if(attack>0||speech>.05||angry){
    let open=speech>.05?.26+speech*1.7:angry?1.55+.33*sin(9*t):.45+attack*.85;
    box(-2.5,5.58-open*.4,5,open,'#260e22');
    box(-1.36,5.58+open*.31,2.72,open*.27,'#ee3053');
    for(let i=-2;i<=2;i+=2)box(i-.32,5.58-open*.4,.64,open*.45,'#ffffdd');
    if(angry)for(let i of [-1,1])box(i-.3,5.58+open*.25,.6,open*.35,'#ffffdd');
  }
  if(tank){
    box(-5.8,.34,11.6,1.03,'#2c1f42');box(-5.6,.49,11.2,.58,'#614372');
    for(let i=-5;i<6;i+=2)box(i-.4,.51,.74,.58,'#ffd050');
    box(-1,0,2,1.83,'#302041');box(-.7,.2,1.4,1.28,'#f64b30');box(-.34,.37,.62,.75,'#fff191');
  }
  if(bright){
    for(let a of [-6,4.4]){box(a,2,1.64,.45,pale);box(a,2.82,1.64,.41,pale);}
  }
}
function stageDemo(t){
  const mob=W/H<1.12;
  const figures=mob?[[.56,.503,.1],[.396,.521,.14],[.746,.59,.243],[.232,.657,.365]]:
   [[.5,.497,.047],[.60,.543,.081],[.397,.56,.088],[.768,.595,.155],[.217,.709,.216]];
  for(let [i,[a,b,c]] of figures.entries()){
    if(i===0)continue; // The owner commands from the center of the sunset.
    const w=min(W*c, H*c*1.9),x=W*a+sin(t*.83+i)*1.8,y=H*b;
    bugShadow(x,y,w,t);
    const bottom=y-w*(.013+.009*cos(t*2+i)),time=t*.40+1;
    const family=(mob?['Sonnet','Haiku','Opus','Classic']:['Sonnet','Fable','Haiku','Opus','Classic'])[i];
    bug(x,bottom,w,time,i+12,'demo');
    regalia(x,bottom,w,time,i+12,family);
  }
}
