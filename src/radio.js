// Everything plays locally through the same limiter as the gun. Decode on demand,
// retaining only the most recent music and speech buffers on phones.
const songNames=['Neon Bite','Packet Rush','Ghost Signal','Chrome Ronin','Code Red','Midnight Proxy','Hex Circuit','Night Protocol','Crown Crash','Infinite Hunger'];
const voiceIndex=songNames.length;
const stageMusic=wave=>min(9,floor((wave-1)*9/models.length));
class Radio{
  constructor(){
    this.cache=new Map();
    this.track=-1;this.group=-1;
    this.musicOn=load('music','1')!=='0';
    this.serial=0;this.cue=0;this.lastKey=null;this.previewDeck={};this.preview=null;
    this.previewFrom='title';this.notice=0;
  }
  connect(){
    if(this.ctx)return true;
    if(!fx.context||!fx.limiter)return false;
    const c=this.ctx=fx.context;
    this.bed=c.createGain();this.bed.connect(fx.limiter);
    this.dialogue=c.createGain();this.dialogue.connect(fx.limiter);
    this.bed.gain.value=muted||!this.musicOn?0:.46;
    this.dialogue.gain.value=muted?0:.88;
    return true;
  }
  async audio(i){
    if(!this.cache.has(i)){
      const str=atob(audioBank[i]),bytes=new Uint8Array(str.length);
      for(let j=0;j<str.length;j++)bytes[j]=str.charCodeAt(j);
      const decoded=this.ctx.decodeAudioData(bytes.buffer).catch(err=>{this.cache.delete(i);throw err});
      this.cache.set(i,decoded);
      const music=i<voiceIndex;
      const keys=[...this.cache.keys()].filter(k=>(k<voiceIndex)===music);
      if(keys.length>(music?2:8))this.cache.delete(keys[0]);
    }
    return this.cache.get(i);
  }
  get speaking(){
    const t=this.talker;
    return !!t&&!t.player&&!muted&&this.ctx.currentTime<t.end;
  }
  lips(owner){
    if(!this.speaking||this.talker.owner!==owner)return 0;
    const t=this.talker;
    return t.visemes[floor((this.ctx.currentTime-t.start)*40*t.rate)]||0;
  }
  get mouth(){return this.lips(false)}
  get ownerMouth(){return this.lips(true)}
  balance(){
    if(!this.ctx)return;
    const at=this.ctx.currentTime,talk=!!this.talker;
    const turn=(node,v,lag)=>{
      node.gain.cancelScheduledValues(at);
      node.gain.setTargetAtTime(muted?0:v,at,muted?.009:lag);
    };
    turn(this.bed,this.musicOn?(talk?.108:.46):0,talk?.035:.155);
    turn(this.dialogue,.88,.01);
    turn(fx.master,talk?.14:.27,talk?.03:.1);
  }
  fade(node,time){
    if(!node)return;
    const t=this.ctx.currentTime;
    const v=node.fader.gain;
    if(v.cancelAndHoldAtTime)v.cancelAndHoldAtTime(t);
    else {const val=v.value;v.cancelScheduledValues(t);v.setValueAtTime(val,t)}
    v.linearRampToValueAtTime(0,t+time);
    for(const src of node.sources||[node.src])src.stop(t+time+.01);
  }
  async play(i,announce=false){
    this.track=i;
    if(announce&&mode==='playing'){this.notice=run.t+1.9}
    const request=++this.serial;
    if(!this.connect()||!this.musicOn||muted)return;
    try{
      const clip=await this.audio(i);
      if(request!==this.serial||!this.musicOn||muted)return;
      const c=this.ctx,src=c.createBufferSource(),fader=c.createGain(),at=c.currentTime;
      src.buffer=clip;src.loop=true;
      // Each MP3 includes wrapped handles to keep encoder transients out of the loop.
      const span=min(clip.duration,audioLength[i]);
      src.loopStart=max(0,(clip.duration-span)*.5);
      src.loopEnd=src.loopStart+span;
      const fade=this.player ? .56 : .2;
      this.fade(this.player,fade);
      this.player={src,fader,i};
      fader.gain.setValueAtTime(0,at);fader.gain.linearRampToValueAtTime(1,at+fade);
      src.connect(fader).connect(this.bed);
      src.onended=()=>{src.disconnect();fader.disconnect()};
      src.start(at,src.loopStart);
    }catch(err){console.warn('Soundtrack unavailable',err)}
  }
  next(){
    if(!this.musicOn||muted||mode==='playing'&&run.command)return;
    this.play((this.track+1)%songNames.length,true);
  }
  setMusic(on){
    this.musicOn=on;save('music',on?1:0);
    if(!on){this.serial++;this.fade(this.player,.14);this.player=null}
    this.balance();
    if(on&&this.track>=0)this.play(this.track);
  }
  mute(){
    this.balance();
    if(!muted&&this.track>=0&&this.player?.i!==this.track)this.play(this.track);
  }
  pause(){this.ctx?.suspend().catch(()=>{})}
  resume(){this.ctx?.resume().catch(()=>{})}
  stop(){
    this.cue++;this.serial++;this.lastKey=null;this.preview=null;
    this.fade(this.player,.12);this.fade(this.talker,.055);
    this.player=null;this.talker=null;this.track=-1;this.group=-1;this.notice=0;
    this.balance();
  }
  command(){
    this.stop();this.group=stageMusic(run.wave);
    this.play(this.group);
  }
  level(wave,isBoss){
    if(!run.t&&this.group<0)this.stop();
    const next=isBoss?9:stageMusic(wave);
    if(this.group!==next){this.group=next;this.play(next)}
    if(!muted&&this.connect())this.audio(voiceIndex+1).catch(()=>{});
  }
  approach(r){this.syncLine(r)}
  syncLine(r){
    const line=r?.line;
    if(!line||muted||!this.connect())return;
    // Room snapshots repeat the cue on every packet. Play it exactly once.
    const key=line.id+'@'+line.started;
    if(this.lastKey===key)return;
    const item=scriptLines.find(c=>c.id===line.id);
    if(!item)return;
    this.lastKey=key;
    const actor=line.group!=='owner'&&r.bugs.find(b=>b.lead&&!b.dead);
    return this.say(item,line,actor?(locate(actor).x-C)/C:0);
  }
  silenceVoice(){
    this.cue++;this.fade(this.talker,.034);this.talker=null;
    this.balance();
  }
  shout(){return this.say(null)}
  sample(){
    const item=this.preview=pickLine('preview',this.previewDeck);
    const boss=item.group==='boss';
    return this.say(item,{boss,phase:boss?1:item.group==='owner'?0:.38,rate:boss?.86:1});
  }
  async say(item,settings={},pan=0){
    this.silenceVoice();
    if(!this.connect()||muted)return;
    const request=this.cue,player=!item,owner=item?.group==='owner';
    const {rate=1,phase=0,boss=false}=settings;
    try{
      const clip=await this.audio(player?voiceIndex+1:item.index);
      if(request!==this.cue||muted)return;
      const c=this.ctx,src=c.createBufferSource(),fader=c.createGain();
      const samples=clip.getChannelData(0),hop=round(clip.sampleRate/40),visemes=[];
      for(let a=0;a<samples.length;a+=hop){
        let e=0;
        for(let b=a;b<min(a+hop,samples.length);b+=4)e+=samples[b]*samples[b];
        visemes.push(clamp(Math.sqrt(4*e/hop)*4.6));
      }
      const at=c.currentTime,span=clip.duration/rate;
      const node=this.talker={src,fader,start:at,end:at+span,visemes,player,owner,item,rate,sources:[src]};
      this.balance();
      fader.connect(this.dialogue);
      const wire=(source,delay,pitch,volume,position,drive=0)=>{
        source.buffer=clip;source.playbackRate.value=rate*pitch;
        const layer=c.createGain();layer.gain.value=volume;
        let signal=source;
        if(drive&&c.createWaveShaper){
          const grit=c.createWaveShaper();
          grit.curve=Float32Array.from({length:513},(_,i)=>Math.tanh((i/256-1)*drive)/Math.sqrt(drive));
          signal=signal.connect(grit);
        }
        signal.connect(layer);
        if(c.createStereoPanner){
          const p=c.createStereoPanner();p.pan.value=clamp(position,-.9,.9);
          layer.connect(p).connect(fader);
        }else layer.connect(fader);
        if(source!==src)source.onended=()=>source.disconnect();
        source.start(at+delay);
      };
      // Keep consonants clear in the middle. Grow detuned shadows around them
      // and break the shadows into short digital stutters on advanced models.
      wire(src,0,1,1,clamp(pan,-.4,.4));
      if(phase>.04&&!player&&!owner){
        const thick=boss&&item.group!=='boss';
        const layers=thick?6:phase>.56?3:2;
        for(let i=0;i<layers;i++){
          const shadow=c.createBufferSource();node.sources.push(shadow);
          const side=i%2===0?-1:1;
          const offset=(i+1)*(.014+phase*.011);
          const drift=side*(.004+.009*phase)*(i+1);
          wire(shadow,offset,1+drift,(i===0?.24:.15)*phase,side*(.46+i*.074),i===0?1+phase*5:0);
          if(phase>.5&&i===0){
            for(let s=.37;s<span-.13;s+=.71){
              shadow.playbackRate.setValueAtTime(rate*(1+drift),at+s);
              shadow.playbackRate.linearRampToValueAtTime(rate*.53,at+s+.018);
              shadow.playbackRate.linearRampToValueAtTime(rate*1.43,at+s+.049);
              shadow.playbackRate.linearRampToValueAtTime(rate*(1+drift),at+s+.076);
            }
          }
        }
      }
      fader.gain.setValueAtTime(player||owner?1:.84,at);
      if(!player&&!owner)fader.gain.linearRampToValueAtTime(1.03,at+span*.72);
      fader.gain.setValueAtTime(player||owner?1:1.03,at+span-.03);
      fader.gain.linearRampToValueAtTime(0,at+span);
      src.onended=()=>{
        src.disconnect();fader.disconnect();
        if(node===this.talker){this.talker=null;this.balance()}
      };
    }catch(err){
      if(request===this.cue)this.silenceVoice();
      console.warn('Voice unavailable',err);
    }
  }
}
const radio=new Radio();
