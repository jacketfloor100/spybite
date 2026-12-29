// Only share personal, numeric run stats. Omit location, room data and nicknames.
const shareBox=typeof document==='undefined'?null:document.getElementById('sharebox');
function sharedStats(){
  const online=mode==='results',boss=run.finale;
  const me=online&&coop.players.find(p=>p.id===coop.id);
  return {
    team:online&&!!(run.wasTeam||coop.players.length>1),
    score:run.score,kills:run.kills,wave:run.wave,model:run.model.name,
    version:boss?.version||0,seconds:floor(boss?.age||0),
    scans:online?me?.scans||0:boss?.scans||0
  };
}
function scoreCaption(s){
  const fmt=v=>v.toLocaleString('en-US');
  const eyes=s.version>=7&&!s.kills;
  const headline=eyes?'Look at how many scan eyes I destroyed: '+fmt(s.scans):'Look at how many spyware Claudes I killed: '+fmt(s.kills);
  const stage=s.version?'Model '+s.version+' · '+floor(s.seconds/60)+':'+pad(s.seconds%60):'Level '+s.wave;
  const invite=typeof location!=='undefined'&&location.hostname==='noclaude.pixerful.com'?'\nhttps://noclaude.pixerful.com/':'';
  return headline+'!\n'+fmt(s.score)+' points · '+stage+(s.team?' · Co-op':'')+'\nCan you beat my run? #SpyBite'+invite;
}
const shareTargets={
  x:'https://x.com/intent/tweet?text=',
  linkedin:'https://www.linkedin.com/feed/?shareActive=true&text=',
  threads:'https://www.threads.com/intent/post?text=',
  whatsapp:'https://wa.me/?text=',
  bluesky:'https://bsky.app/intent/compose?text='
};
function shareRun(){
  if(!shareBox||shareBox.open||!run||run.command||!['paused','results','over'].includes(mode))return;
  const s=sharedStats(),source=mode;
  const find=selector=>shareBox.querySelector(selector);
  const caption=find('#post-text'),preview=find('.print-preview img'),native=find('.native');
  const saveFile=find('.save-file'),copyImage=find('.copy-image'),feedback=find('.feedback');
  const layouts=[...shareBox.querySelectorAll('[data-layout]')];
  const links=[...shareBox.querySelectorAll('[data-post]')];
  const files={},canShare=typeof navigator.share==='function';
  let layout='post',ig=false,disposed=false;
  function notice(msg){if(!disposed)feedback.textContent=msg}
  function canSendFile(){
    try{
      const file=files[layout]?.file;
      return !!file&&canShare&&!!navigator.canShare?.({files:[file]});
    }catch{return false}
  }
  function updateLinks(){
    const content=encodeURIComponent(caption.value.trim()||scoreCaption(s));
    for(const link of links)link.href=shareTargets[link.dataset.post]+content;
  }
  function updateControls(){
    const ready=canSendFile();
    native.hidden=!canShare||(ig&&!ready);
    find('.native span').textContent=ig?'Choose Instagram':ready?'Share via device':'Share text via device';
    copyImage.hidden=!window.ClipboardItem||!navigator.clipboard?.write;
    copyImage.disabled=!files[layout].blob;
    if(ig)find('.ig-hint').textContent=ready?
      'Select Instagram in the share menu. If it is missing, save the PNG and add it to your Story.':
      'Save the vertical PNG, then choose it in Instagram Stories. The score is already on the image.';
  }
  // Pre-encode before a click. File sharing needs the original user gesture on mobile.
  function prepare(kind){
    if(files[kind])return;
    const render=scoreCanvas(s,kind==='story');
    const title='SpyBite-'+s.score+'-'+kind+'.png';
    const url=render.toDataURL('image/png');
    const entry=files[kind]={title,url};
    if(!render.toBlob)return;
    render.toBlob(blob=>{
      if(disposed||!blob)return;
      entry.blob=blob;
      if(typeof File==='function')entry.file=new File([blob],title,{type:'image/png'});
      if(layout===kind)updateControls();
    },'image/png');
  }
  function choose(kind,instagram=false){
    prepare(kind);
    ig=instagram;layout=kind;
    const file=files[kind];
    for(const btn of layouts){
      btn.setAttribute('aria-pressed',String(btn.dataset.layout===kind));
    }
    find('.resolution').textContent=kind==='story'?'1080 × 1920':'1200 × 630';
    find('.channels').hidden=ig;
    find('.ig-panel').hidden=!ig;
    preview.src=file.url;saveFile.href=file.url;saveFile.download=file.title;
    preview.alt=scoreCaption(s).replaceAll('\n',' ');
    updateControls();notice('');
  }
  async function send(){
    const current=files[layout],file=canSendFile();
    if(ig&&!file)return;
    const text=caption.value.trim()||scoreCaption(s);
    const payload=ig?{files:[current.file]}:{title:'SpyBite',text};
    if(file)payload.files=[current.file];
    try{
      await navigator.share(payload);
      notice('');
    }catch(error){
      if(error.name!=='AbortError')notice('Sharing unavailable. Save the PNG or copy the caption.');
    }
  }
  async function copyCaption(){
    const value=caption.value.trim()||scoreCaption(s);
    try{
      await navigator.clipboard.writeText(value);
      notice('Caption copied.');
    }catch{
      if(disposed)return;
      if(!caption.value.trim())caption.value=value;
      caption.focus();caption.select();
      let copied=false;
      try{copied=document.execCommand('copy')}catch{}
      notice(copied?'Caption copied.':'Caption selected. Use Copy on your device.');
    }
  }
  const heading=find('h2 canvas'),before=g;
  try{
    g=heading.getContext('2d');g.clearRect(0,0,heading.width,heading.height);
    word('Share score',1,0,2,gold,'left',1,2);
  }finally{g=before}
  caption.value=scoreCaption(s);caption.oninput=updateLinks;updateLinks();
  for(const btn of layouts)btn.onclick=()=>choose(btn.dataset.layout);
  for(const link of links)link.onclick=()=>notice(link.dataset.post==='linkedin'?
    'If LinkedIn opens a blank post, use Copy text and paste the caption.':'You decide when to post. Add the image from Save PNG.');
  find('.copy-text').onclick=copyCaption;
  copyImage.onclick=async()=>{
    try{
      await navigator.clipboard.write([new ClipboardItem({'image/png':files[layout].blob})]);
      notice('Image copied. Paste it into your post.');
    }catch{notice('Image copy unavailable. Use Save PNG instead.')}
  };
  saveFile.onclick=()=>notice(ig?'Choose the saved PNG in Instagram Stories.':'If the image opens, press and hold to save it.');
  native.onclick=send;
  find('.instagram').onclick=()=>{
    choose('story',true);
    if(canSendFile())send();
    else if(shareBox.scrollTop>0)shareBox.scrollTo({top:0,behavior:'smooth'});
  };
  find('.back-apps').onclick=()=>choose(layout);
  find('.dismiss').onclick=()=>shareBox.close();
  shareBox.onclick=event=>{
    if(event.target!==shareBox)return;
    const b=shareBox.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)shareBox.close();
  };
  // A new online round can replace the results view while the dialog is visible.
  shareBox.onclose=()=>{
    disposed=true;
    for(const el of shareBox.querySelectorAll('button,a'))el.onclick=null;
    shareBox.onclick=shareBox.onclose=caption.oninput=null;
    preview.removeAttribute('src');saveFile.removeAttribute('href');
    for(const link of links)link.removeAttribute('href');
    caption.value='';
    if(source===mode&&usingKeys)actions.get('shareScore')?.focus?.({preventScroll:true});
  };
  choose('post');
  shareBox.showModal();
  shareBox.scrollTop=0;
  // Preload the story image so Instagram can launch in one tap.
  if(canShare)requestAnimationFrame(()=>{if(!disposed&&shareBox.open)prepare('story')});
}
