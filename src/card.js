// Render at low resolution, then scale by an integer to preserve the pixel edges.
function scoreCanvas(snapshot,story=false){
  const live={g,W,H,S,C,Y,sky,deck,glints,stars,lights,logoCache};
  const n=value=>Number.isFinite(value)?max(0,floor(value)):0;
  const fmt=value=>n(value).toLocaleString('en-US');
  const boss=n(snapshot.version)>=7;
  const scans=boss&&n(snapshot.kills)===0;
  const accent=boss?'#ff7b9b':'#69f7fd';
  const paper='#fff5db',golden='#ffda60',dim='#abb4d9';
  const mode=(snapshot.team?'CO-OP':'SOLO')+(boss?' / SURVIVAL':' / CAMPAIGN');
  const model=String(snapshot.model??'').toUpperCase().replace(/[^A-Z0-9 .+_-]/g,'').trim();
  const topModel=boss?'MODEL '+fmt(snapshot.version):model||'CLAUDE';
  const heading=scans?['Look at how many','scan eyes I destroyed:']:['Look at how many','spyware Claudes I killed:'];
  const count=fmt(scans?snapshot.scans:snapshot.kills);
  const time=n(snapshot.seconds);
  const survival=String(floor(time/60)).padStart(2,'0')+':'+String(time%60).padStart(2,'0');
  const stats=boss?[['SCORE',fmt(snapshot.score)],['TIME',survival],['THREAT',topModel]]:
    [['SCORE',fmt(snapshot.score)],['STAGE',fmt(snapshot.wave)],['MODEL',topModel]];
  const label=(text,x,y,color=dim,align='left')=>word(text,x,y,1,color,align,0,2,null);
  function number(text,x,y,maxWidth,largest,align){
    const size=max(1,min(largest,floor(maxWidth/max(1,text.length*6))));
    word(text,x,y+3,size,'#cc582e',align,1,1,'#060619');
    word(text,x,y,size,grad(y,size*7,['#fff6b0','#ffdb53','#ff9b2c']),align,1,1,null);
  }
  function stat([title,value],x,y,width,height){
    rect(x+2,y,width-4,height,'#10112de8');
    rect(x,y+2,width,height-4,'#10112de8');
    rect(x+2,y,width-4,1,'#525674');
    rect(x+2,y,16,1,accent);
    rect(x,y+2,1,10,accent);
    rect(x+2,y+height-1,width-4,1,'#27294b');
    label(title,x+7,y+7);
    const size=value.length*12<=width-13?2:1;
    const limit=floor((width-13)/(6*size));
    if(value.length<=limit){
      word(value,x+7,y+18,size,paper,'left',0,1,null);
    }else{
      const space=value.lastIndexOf(' ',limit);
      const cut=space>0?space:limit;
      const tail=value.slice(cut).trim();
      word(value.slice(0,cut),x+7,y+18,1,paper,'left',0,1,null);
      word(tail.length>limit?tail.slice(0,limit-3)+'...':tail,x+7,y+27,1,paper,'left',0,1,null);
    }
  }
  function corners(x,y,w,h,color){
    for(const [a,b,dx,dy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){
      line(a,b,a+dx*14,b,color);line(a,b,a,b+dy*9,color);
    }
  }
  function creature(x,foot,w){
    haze(x,foot-w*.27,w*.79,boss?'#ff3658':'#ff673e',.28,.8);
    bugShadow(x,foot,w,1.2);
    bug(x,foot,w,0,7,boss?'giant':'bug',0,boss?.95:.32,0,boss);
  }
  function skyline(){
    city();rooftop();drawWorld(1.66);
    for(const [x,y,r] of (story?
      [[38,280,3],[315,254,3],[298,329,2],[74,369,2],[291,443,3],[58,424,2]]:
      [[345,59,4],[485,47,3],[520,91,2],[555,146,3],[332,185,2],[472,75,1],[550,216,2]])){
      haze(x,y,r*4,accent,.34);star(x,y,r,paper);
    }
  }
  try{
    W=story?360:600;H=story?640:315;S=story?.66:.92;
    C=story?180:390;Y=story?363:145;
    g=surface(W,H);
    skyline();
    if(!logoCache)logo();
    if(story){
      // Main typography and action remain inside the social-story overlay margins.
      rect(0,0,W,328,grad(0,328,[[0,'#080820'],[.63,'#090a22f0'],[1,'#08082000']]));
      rect(0,435,W,205,grad(435,205,[[0,'#09092000'],[.28,'#090921e6'],[.6,'#080919'],[1,'#060718']]));
      corners(19,67,321,501,accent);
      g.drawImage(logoCache,51,77,258,56);
      label(mode,180,142,accent,'center');
      word(heading[0],180,174,2,paper,'center',0,1,null);
      word(heading[1],180,196,2,paper,'center',0,1,null);
      number(count,180,222,310,7,'center');
      corners(61,300,237,144,boss?'#ff83a1':'#ffc361');
      creature(180,438,188);
      stat(stats[0],29,466,102,42);
      stat(stats[1],138,466,69,42);
      stat(stats[2],214,466,117,42);
      rect(29,521,302,1,'#4f5276');
      word('BEAT MY RUN',180,534,2,golden,'center',0,2,null);
    }else{
      const shade=g.createLinearGradient(0,0,W,0);
      [[0,'#090921'],[.39,'#0a0a25f0'],[.53,'#0b0d2899'],[.74,'#0a0b2000'],[1,'#0a0b2045']]
        .forEach(([at,color])=>shade.addColorStop(at,color));
      rect(0,0,W,H,shade);
      rect(0,218,W,97,grad(218,97,['#00000000','#050619f3']));
      corners(12,12,575,290,accent);
      g.drawImage(logoCache,23,24,226,49);
      rect(26,85,3,8,accent);label(mode,36,85,accent);
      word(heading[0],26,109,2,paper,'left',0,1,null);
      word(heading[1],26,130,2,paper,'left',0,1,null);
      number(count,26,156,290,7,'left');
      corners(337,94,211,128,boss?'#ff83a1':'#ffc361');
      creature(442,217,156);
      stat(stats[0],26,230,99,43);
      stat(stats[1],131,230,57,43);
      stat(stats[2],194,230,135,43);
      rect(351,240,183,1,'#656285');
      word('BEAT MY RUN',442,253,2,golden,'center',0,2,null);
    }
    const scale=story?3:2;
    const output=surface(W*scale,H*scale);
    output.imageSmoothingEnabled=false;
    output.drawImage(g.canvas,0,0,W*scale,H*scale);
    return output.canvas;
  }finally{
    ({g,W,H,S,C,Y,sky,deck,glints,stars,lights,logoCache}=live);
  }
}
