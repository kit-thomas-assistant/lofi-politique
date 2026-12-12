import {channels} from './catalogue.js';
import {Jukebox,asset} from './player.js';
import {icon,hydrateIcons} from './icons.js';
import {Picture,drawWave} from './atmosphere.js';

const $=id=>document.getElementById(id);
const all=s=>[...document.querySelectorAll(s)];
const on=(id,fn)=>$(id).addEventListener('click',fn);
const label=(el,s)=>{el.setAttribute('aria-label',s); el.title=s};
const toggleState=(el,b)=>el.setAttribute('aria-pressed',String(b));
const show=(id,b=true)=>$(id).hidden=!b;
const classOn=(name,b)=>document.body.classList.toggle(name,!!b);
const num=n=>String(n+1).padStart(2,'0');
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]/g,'');
const wrap=i=>(i%channels.length+channels.length)%channels.length;
const getIndex=()=>channels.findIndex(c=>c.id===location.hash.slice(1).toLowerCase());
const imgPath=(c,small=false)=>asset('media/'+(small?'pochettes':'decors')+'/'+c.id+'.webp');
const defaults={volume:.78,mute:false,voice:1,beat:1,vinyl:0,space:0,autoplay:true,scanlines:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,alwaysShow:false,dim:false};
const storageKey='lofi-politique:salon-v1';
let saved={};
try{saved=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{}
const state={...defaults};
for(const key of Object.keys(state)){
  const value=saved.settings?.[key];
  if(typeof value==='boolean'&&typeof state[key]==='boolean')state[key]=value;
  if(typeof value==='number'&&typeof state[key]==='number')state[key]=Math.max(0,Math.min(value,1));
}
function knownCodes(arr){
  return new Set(Array.isArray(arr)?arr.filter(code=>channels.some(c=>c.id===code)):[]);
}
const favorites=knownCodes(saved.favorites), found=knownCodes(saved.found);
let index=getIndex();
if(index<0)index=Math.max(0,channels.findIndex(c=>c.id===saved.channel));
const item=()=>channels[index];
const remember=()=>{
  try{localStorage.setItem(storageKey,JSON.stringify({settings:state,channel:item().id,favorites:[...favorites],found:[...found]}))}catch{}
};
const player=new Jukebox(state,refreshPlayback);
const paint=new Picture($('effects'));
let wide=false, off=false, scrubbing=false, filter='all', chronological=false, dialAngle=index*30;
let toastTimer,bubbleTimer,idleTimer,tuneTimer,sourceTimer;
let animateID=0,lastDraw=-1,lastTick=0,playingMode='',actualPhoto=0;
const meterData=new Uint8Array(1024);
const dialog=()=>document.querySelector('dialog[open]');
const hasSound=()=>!state.mute && state.volume>0 && (state.voice+state.beat)>0;
hydrateIcons();
function toast(s,hold=2400){
  clearTimeout(toastTimer);
  $('toast').textContent=s;show('toast');
  toastTimer=setTimeout(()=>show('toast',false),hold);
}
function bubble(s,hold=1000){
  if(off)return;
  clearTimeout(bubbleTimer);
  $('statusBubble').innerHTML=s;show('statusBubble');
  bubbleTimer=setTimeout(()=>show('statusBubble',false),hold);
}
function wake(){
  clearTimeout(idleTimer);
  classOn('quiet',false);
  if(player.active&&!state.alwaysShow&&!dialog()&&$('objectNote').hidden){
    idleTimer=setTimeout(()=>{
      if(!scrubbing&&!dialog()&&$('objectNote').hidden&&!off&&player.active){
        if(document.activeElement.matches('button:focus:not(:focus-visible)'))document.activeElement.blur();
        classOn('quiet',true);
      }
    },wide?3600:5400);
  }
}
function refreshPlayback(){
  const mode=player.loading?'pending':player.active?'playing':'paused';
  if(mode!==playingMode){
    $('play').innerHTML=icon(player.active?'pause':'play');
    label($('play'),player.active?'Pause':'Lecture');
    label($('screenPlay'),off?'Rallumer':player.active?'Mettre en pause':'Lancer l’écoute');
    $('playHint').querySelector('span').textContent=player.active?'Pause':'Lecture';
    $('play').classList.toggle('pending',player.loading);
    classOn('playing',player.active&&!player.loading);
    if('mediaSession' in navigator)navigator.mediaSession.playbackState=player.active?'playing':'paused';
    playingMode=mode;
  }
  if(player.lastError)toast(player.lastError,4900);
  if(player.active&&!player.loading&&state.autoplay){
    clearTimeout(sourceTimer);
    const track=index;
    sourceTimer=setTimeout(()=>{
      if(player.active&&index===track)player.prefetch(wrap(index+1));
    },4800);
  }
  wake();
  updateClock();
}
function updateClock(t=player.position(),force=true){
  if(scrubbing&&force)return;
  if(force)$('seek').value=t;
  $('seek').setAttribute('aria-valuetext',fmt(t)+' sur '+fmt(item().duration));
  const txt=fmt(t);
  if($('clock').textContent!==txt)$('clock').textContent=txt;
  drawWave($('wave'),item(),t,state.beat===0&&state.voice>0);
  lastDraw=t;
}
function clockFrame(now){
  if(now-lastTick>48){
    const t=player.position();
    if(!scrubbing&&player.active&&Math.abs(t-lastDraw)>.072)updateClock(t);
    let level=0;
    if(state.motion&&player.active&&player.meter&&hasSound()){
      player.meter.getByteTimeDomainData(meterData);
      for(let i=0;i<1024;i+=5)level=Math.max(level,Math.abs(meterData[i]-128)/128);
    }
    paint.frame(now,state.motion&&!off&&!document.hidden,level);
    lastTick=now;
  }
  animateID=requestAnimationFrame(clockFrame);
}
function showPhoto(c){
  const revision=++actualPhoto;
  const full=imgPath(c),tile=imgPath(c,true);
  const target=$('scene');
  $('portraitInfo').textContent=c.place+' · '+c.date;
  $('portraitTitle').textContent=c.title;
  $('portraitArtist').textContent=c.artist;
  if(wide)$('glass').style.setProperty('--artwork','url("'+full+'")');
  target.alt=c.alt;
  if(target.getAttribute('src')&&target.getAttribute('src')!==full){
    target.src=tile;
    const im=new Image();
    im.fetchPriority='high';
    im.onload=()=>{if(revision===actualPhoto)target.src=full};
    im.onerror=()=>{if(revision===actualPhoto)toast('La grande image est indisponible.')};
    im.src=full;
  }else target.src=full;
  paint.set(c);
  $('picture').style.setProperty('--x',c.x+'%');
  $('picture').style.setProperty('--y',c.y+'%');
  const side=c.x>=50?'8%':'55%';
  $('picture').style.setProperty('--side',side);
  $('objectTitle').textContent=c.spot;
  $('objectText').textContent=c.discovery;
  $('object').classList.toggle('seen',found.has(c.id));
  label($('object'),'Découvrir « '+c.spot+' »');
  if(!navigator.connection?.saveData&&!window.__lpAssets){
    for(const delta of [-1,1]){
      const pic=new Image();pic.fetchPriority='low';pic.src=imgPath(channels[wrap(index+delta)],true);
    }
  }
}
function tune(i,{start=false,history=true,first=false,delta=null}={}){
  if(zoomed)setZoom(false);
  const prev=index;
  index=wrap(i);
  if(!first){
    if(off)setOff(false);
    closeObject();
    clearTimeout(tuneTimer);
    $('glass').classList.remove('tuning');
    if(state.motion&&index!==prev){
      void $('glass').offsetHeight;
      $('glass').classList.add('tuning');
      tuneTimer=setTimeout(()=>$('glass').classList.remove('tuning'),335);
    }
  }
  const c=item();
  if(history&&!first&&location.hash!=='#'+c.id){
    try{window.history.replaceState(null,'','#'+c.id)}catch{}
  }
  // À l’accueil, garder la signature du lien. Un titre sélectionné reste identifiable dans l’onglet.
  if(!first||getIndex()>=0)document.title=c.title+' · Lofi Politique';
  $('digits').textContent=num(index);
  $('year').textContent=c.year;
  $('city').textContent=c.place;
  $('trackTitle').textContent=c.title;
  $('trackTitle').className=c.title.length>20?'long':c.title.length>14?'medium':'';
  $('artist').textContent=c.artist;
  $('trackTitle').lang=c.region==='us'?'en':'fr';
  label($('storyBtn'),'Histoire de « '+c.title+' », '+c.artist);
  $('channelNumber').title='Chaîne '+num(index)+' — Ouvrir le guide TV';
  $('duration').textContent=fmt(c.duration);
  $('seek').max=c.duration;
  $('announcer').textContent='Chaîne '+num(index)+', '+c.title+', '+c.artist;
  dialAngle+=30*(delta??(index-prev));
  $('dialChannel').style.setProperty('--angle',dialAngle+'deg');
  $('gameBtn').href='https://history-on-vinyl.t-goubin.chatgpt.site/'+(c.region==='us'?'#piste-'+c.id.slice(2):'');
  showPhoto(c);refreshHeart();
  player.select(index);
  if(start&&!player.active)player.play();
  if('mediaSession'in navigator&&window.MediaMetadata){
    navigator.mediaSession.metadata=new MediaMetadata({title:c.title,artist:c.artist,album:'Lofi Politique · '+c.year,artwork:[{src:imgPath(c,true),type:'image/webp'}]});
  }
  if($('guide').open)renderGrid();
  if($('story').open)renderStory();
  renderTeasers();remember();wake();
  if(c.warning&&!dialog())toast(c.warning,6100);
}
function step(n){
  tune(index+n,{delta:n});
  if(wide)bubble('CH '+num(index)+' · '+item().place+' '+item().year,1450);
}
player.onEnd=()=>step(1);
function setOff(b){
  if(b)player.pause();
  off=b;
  document.querySelector('.standby').hidden=!off;
  $('osd').hidden=off;
  setDisabledForStandby(off);
  toggleState($('powerBtn'),off);
  label($('powerBtn'),off?'Rallumer':'Mettre en veille');
  label($('screenPlay'),off?'Rallumer':'Lancer l’écoute');
  if(off)show('statusBubble',false);
  wake();
}
function setDisabledForStandby(b){
  $('picture').inert=b;$('glass').classList.toggle('off',b);
}
function playback(){
  if(off)setOff(false);
  player.toggle();
  if(!player.lastError)bubble(icon(player.active?'play':'pause'),620);
}
function refreshHeart(){
  const active=favorites.has(item().id);
  for(const id of ['starBtn','wideFav']){
    toggleState($(id),active);
    label($(id),active?'Retirer des favoris':'Ajouter aux favoris');
  }
}
function favorite(i){
  const c=channels[i],liked=!favorites.has(c.id);
  if(liked)favorites.add(c.id);else favorites.delete(c.id);
  if(i===index)refreshHeart();
  remember();
  if($('guide').open){
    if(filter==='fav'&&!liked)renderGrid();
    else{
      const btn=$('grid').querySelector('[data-like="'+i+'"]');
      if(btn){toggleState(btn,liked);label(btn,(liked?'Retirer des favoris':'Ajouter aux favoris')+' · '+c.title)}
    }
  }else toast(liked?'Ajouté aux favoris':'Retiré des favoris',1400);
}

function openPanel(id){
  closeObject();
  const current=dialog();
  if(current&&current!==$(id))current.close();
  show('toast',false);
  if(!$(id).open)$(id).showModal();
  $(id).querySelector('.close').focus({preventScroll:true});
  if(id==='about')$('foundCount').textContent=found.size+' / '+channels.length+' détails découverts';
  if(id==='preferences')syncMixer();
  if(id==='story')renderStory();
  wake();
}
for(const modal of all('dialog')){
  modal.querySelector('.close').addEventListener('click',()=>modal.close());
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  });
  modal.addEventListener('close',wake);
}
function openGuide(tab='all'){
  filter=tab;
  $('query').value='';
  renderGrid();
  openPanel('guide');
  $('grid').scrollTop=0;
  if(index>3)requestAnimationFrame(()=>{
    const tile=$('grid').querySelector('.active-tile');
    if(tile&&tile.offsetTop>$('grid').clientHeight-30)tile.scrollIntoView({block:'center'});
  });
}
function tileMarkup(i,deck=false){
  const c=channels[i], liked=favorites.has(c.id);
  const title=c.title.replaceAll('"','&quot;');
  return '<article class="thumb '+(i===index?'active-tile':'')+'">'+
    '<button class="thumb-main" data-tune="'+i+'" '+(i===index?'aria-current="true"':'')+' title="Écouter · '+title+'">'+
      '<span class="cover"><img loading="lazy" decoding="async" src="'+imgPath(c,true)+'" alt="">'+
      '<span class="thumb-label">'+num(i)+' · '+c.year+'</span><span class="thumb-time">'+fmt(c.duration)+'</span></span>'+
      '<span class="thumb-name">'+c.title+'</span><span class="thumb-sub">'+c.artist+'</span></button>'+
    (deck?'':'<button class="thumb-like" data-like="'+i+'" aria-pressed="'+liked+'" aria-label="'+(liked?'Retirer des favoris':'Ajouter aux favoris')+' · '+title+'">'+icon('heart')+'</button>')+'</article>';
}
function filtered(){
  const q=fold($('query').value);
  const list=channels.map((c,i)=>i).filter(i=>{
    const c=channels[i];
    if(filter!=='all'&&(filter==='fav'?!favorites.has(c.id):c.region!==filter))return false;
    return !q||[c.artist,c.place,c.date,c.title,c.detail,c.musicTitle,c.instruments,num(i)].some(t=>fold(t).includes(q));
  });
  if(chronological)list.sort((i,j)=>channels[i].year-channels[j].year);
  return list;
}
function renderGrid(){
  const list=filtered();
  const n=list.length;
  for(const tab of all('[data-filter]'))toggleState(tab,tab.dataset.filter===filter);
  $('countLabel').textContent=n+(n===1?' chaîne':' chaînes');
  $('random').disabled=n===0;
  $('sort').lastElementChild.textContent=chronological?'Trier par chaîne':'Trier par date';
  if(n){
    $('grid').innerHTML=list.map(i=>tileMarkup(i)).join('');
  }else{
    const empty=filter==='fav'&&!favorites.size;
    $('grid').innerHTML='<div class="empty">'+icon(empty?'heart':'search')+'<h3>'+(empty?'Aucun favori pour le moment':'Aucune chaîne trouvée')+'</h3><p>'+(empty?'Le cœur sur un tableau permet de le garder ici.':'Essaie une autre année, un nom ou une ville.')+'</p><button class="link-btn" data-reset>Voir toutes les chaînes</button></div>';
  }
}
function renderTeasers(){
  if(!matchMedia('(max-aspect-ratio:11/10), (max-width:660px) and (min-height:520px)').matches||wide)return;
  const abroad=item().region==='fr'?13+(index%10):(index-13)%13;
  const list=[...new Set([wrap(index+1),abroad,wrap(index+3),wrap(abroad+7),wrap(index+6),wrap(index+12),wrap(index-1),wrap(index+5)])].filter(i=>i!==index);
  $('teasers').innerHTML=list.slice(0,6).map(i=>tileMarkup(i,true)).join('');
  $('teasers').scrollLeft=0;
}
function gridClick(e){
  const tap=e.target.closest('button');
  if(!tap)return;
  if(tap.hasAttribute('data-tune')){
    if($('guide').open)$('guide').close();
    tune(Number(tap.dataset.tune),{start:true});
  }else if(tap.hasAttribute('data-like'))favorite(Number(tap.dataset.like));
  else if(tap.hasAttribute('data-reset'))openGuide();
}
function pickRandom(list=channels.map((_,i)=>i)){
  if(list.length>1)list=list.filter(n=>n!==index);
  if(list.length){
    dialog()?.close();
    tune(list[Math.floor(Math.random()*list.length)],{start:true});
  }
}
on('random',()=>pickRandom(filtered()));
on('grid',gridClick);on('teasers',gridClick);
$('query').addEventListener('input',()=>{renderGrid();$('grid').scrollTop=0});
on('sort',()=>{chronological=!chronological;renderGrid();$('grid').scrollTop=0});
for(const tab of all('[data-filter]'))tab.addEventListener('click',()=>{
  filter=tab.dataset.filter;
  renderGrid();$('grid').scrollTop=0;
});
function renderStory(){
  const c=item();
  $('recordId').textContent='CH '+num(index)+'  /  '+c.place+' · '+c.date;
  function link(href,name){
    return '<a class="link-btn" target="_blank" rel="noopener noreferrer" href="'+href+'">'+name+icon('link')+'</a>';
  }
  $('details').innerHTML='<button class="art-link" id="viewArt" aria-label="Explorer le tableau"><img src="'+imgPath(c)+'" alt="'+c.alt+'"><span>'+icon('expand')+' Explorer</span></button>'+
    '<h2 id="recordTitle">'+c.title+'</h2><div class="meta-artist">'+c.artist+'</div>'+
    (c.warning?'<p class="caution">'+c.warning+'</p>':'')+'<p>'+c.detail+'</p>'+
    '<div class="jumps"><button id="speechCue">'+icon('mic')+'Archive <time>'+fmt(c.cue)+'</time></button>'+
    '<button id="soloCue">'+icon('note')+'Solo <time>'+fmt(c.solo)+'</time></button></div>'+
    '<h3>'+c.musicTitle+'</h3><div class="track-facts">'+c.bpm+' BPM · '+c.instruments+'</div><p>'+c.production+'</p>'+
    '<div class="detail-sources">'+link(c.source,c.sourceName)+(c.otherSource?link(c.otherSource,c.otherName):'')+'</div>';
  $('details').scrollTop=0;
  on('viewArt',()=>{$('story').close();setWide(true);wake()});
  const playCue=(key)=>{
    $('story').close();
    if(off)setOff(false);
    if((key==='cue'&&state.voice===0)||(key==='solo'&&state.beat===0))setPreset('both');
    player.seek(c[key],true);
    bubble(icon(key==='cue'?'mic':'note')+fmt(c[key]));
  };
  on('speechCue',()=>playCue('cue'));on('soloCue',()=>playCue('solo'));
}
function closeObject(){
  show('objectNote',false);$('object').setAttribute('aria-expanded','false');
}
function setWide(enable){
  setZoom(false);
  wide=enable;
  $('glass').style.setProperty('--artwork',wide?'url("'+imgPath(item())+'")':'none');
  if(off)setOff(false);
  classOn('wide',enable);
  closeObject();
  if(!wide&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  if(!wide)renderTeasers();
  wake();updateClock();
  requestAnimationFrame(()=>{(wide?$('backTV'):$('expandBtn')).focus({preventScroll:true});updateClock()});
}
on('object',()=>{
  if(zoomed)setZoom(false);
  if(!$('objectNote').hidden){closeObject();wake();return}
  found.add(item().id);remember();
  $('object').classList.add('seen');
  $('object').setAttribute('aria-expanded','true');
  show('objectNote');
  $('closeObject').focus({preventScroll:true});
  wake();
});
on('closeObject',()=>{closeObject();$('object').focus({preventScroll:true});wake()});
if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen)show('fullBtn',false);
on('fullBtn',async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{toast('Le navigateur a refusé le plein écran.')}
});
document.addEventListener('fullscreenchange',()=>{
  label($('fullBtn'),document.fullscreenElement?'Quitter le plein écran':'Plein écran');
  $('fullBtn').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
});

function rangeStyle(node){
  node.style.setProperty('--percentage',Math.round(node.value*100/node.max)+'%');
}
function gainVisual(){
  const quiet=!hasSound();
  $('volume').value=state.mute?0:Math.round(state.volume*100);
  rangeStyle($('volume'));
  $('mute').innerHTML=icon(quiet?'mute':'volume');
  label($('mute'),quiet?'Rétablir le son (M)':'Couper le son (M)');
  label($('dialVolume'),(quiet?'Rétablir':'Couper')+' le son. Tourner pour régler le volume.');
  $('dialVolume').style.setProperty('--angle',(-125+Number($('volume').value)*2.5)+'deg');
}
function apply(){
  gainVisual();player.apply();
  classOn('dim',state.dim);
  toggleState($('lamp'),state.dim);
  label($('lamp'),state.dim?'Rallumer la lampe':'Tamiser la lampe');
  classOn('no-motion',!state.motion);
  document.querySelector('.crt').hidden=!state.scanlines;
  remember();updateClock();
}
function volumeAt(value,banner=false){
  state.volume=Math.max(0,Math.min(1,value));
  state.mute=false;
  if(state.beat+state.voice===0)state.voice=state.beat=1;
  apply();
  if(banner)bubble(icon(state.volume===0?'mute':'volume')+Math.round(state.volume*100)+' %',940);
}
function mute(){
  if(!hasSound()){
    state.mute=false;
    if(state.volume===0)state.volume=.65;
    if(state.voice+state.beat===0)state.voice=state.beat=1;
  }else state.mute=true;
  apply();
  bubble(icon(hasSound()?'volume':'mute')+Math.round(state.mute?0:state.volume*100)+' %',920)
}
const faders={volume:'Volume',beat:'Musique',voice:'Voix',vinyl:'Grésillement',space:'Réverbération'};
$('faders').innerHTML=Object.entries(faders).map(([name,nameFr])=>
  '<label>'+nameFr+'<input type="range" min="0" max="100" step="1" class="slider" data-fader="'+name+'" aria-label="'+nameFr+'"><output id="out-'+name+'"></output></label>').join('');
const prefKeys=['motion','scanlines','autoplay','alwaysShow'];
function syncMixer(){
  for(const node of all('[data-fader]')){
    const name=node.dataset.fader;
    node.value=Math.round(state[name]*100);
    $('out-'+name).textContent=node.value+' %';
    rangeStyle(node);
  }
  for(const key of prefKeys)$(key).checked=state[key];
  const mode=state.voice===1&&state.beat===1?'both':state.voice>0&&state.beat===0?'voice':state.beat>0&&state.voice===0?'beat':'';
  for(const btn of all('[data-preset]'))toggleState(btn,btn.dataset.preset===mode);
}
function setPreset(name){
  state.beat=name==='voice'?0:1;
  state.voice=name==='beat'?0:1;
  state.mute=false;
  if(name==='voice')state.vinyl=0;
  if(name==='both'){state.space=0;state.vinyl=0}
  syncMixer();apply();
  if(name==='voice')skipSilence();
}
function skipSilence(){
  if(state.beat!==0||state.voice===0||!player.active||player.loading||scrubbing||!player.current)return;
  const time=player.position(), windows=item().windows;
  if(windows.some(([a,b])=>time>=a-.32&&time<b+.28))return;
  const next=windows.find(([a])=>time<a);
  if(next)player.seek(next[0]-.12);
  else if(state.autoplay)step(1);
  else player.seek(windows[0][0]-.12);
}
setInterval(skipSilence,210);
for(const btn of all('[data-preset]'))btn.addEventListener('click',()=>setPreset(btn.dataset.preset));
for(const node of all('[data-fader]')){
  node.addEventListener('input',()=>{
    state[node.dataset.fader]=Number(node.value)/100;
    if(node.dataset.fader==='volume')state.mute=false;
    apply();syncMixer();
  });
}
for(const key of prefKeys)$(key).addEventListener('change',()=>{
  state[key]=$(key).checked;
  apply();wake();
});
on('restore',()=>{Object.assign(state,defaults);syncMixer();apply()});
$('volume').addEventListener('input',()=>volumeAt(Number($('volume').value)/100));
const seek=$('seek');
seek.addEventListener('input',()=>{
  scrubbing=true;wake();updateClock(Number(seek.value),false);
});
function endSeek(){
  if(!scrubbing)return;
  scrubbing=false;player.seek(Number(seek.value));wake();
}
seek.addEventListener('change',endSeek);
seek.addEventListener('blur',endSeek);
seek.addEventListener('pointercancel',()=>{scrubbing=false;updateClock()});
for(const key of ['guideBtn','wideGuide','mobileGuide'])on(key,()=>openGuide());
for(const key of ['mixerBtn','speaker'])on(key,()=>openPanel('preferences'));
for(const key of ['storyBtn','wideStory','books','infoHint','mobileInfo'])on(key,()=>openPanel('story'));
for(const key of ['starBtn','wideFav'])on(key,()=>favorite(index));
for(const key of ['expandBtn','viewHint'])on(key,()=>setWide(true));
for(const key of ['play','playHint'])on(key,playback);
on('helpBtn',()=>openPanel('about'));
on('albums',()=>openGuide('fav'));on('tapes',()=>pickRandom());
on('lamp',()=>{state.dim=!state.dim;apply()});
on('mute',mute);on('prev',()=>step(-1));on('next',()=>step(1));on('skipHint',()=>step(1));
on('powerBtn',()=>setOff(!off));on('backTV',()=>setWide(false));
on('channelNumber',()=>openGuide());
let zoomed=false,dxArt=0,dyArt=0;
function moveArt(x,y){
  const scene=$('picture'),holder=$('glass');
  const limitX=Math.max(0,(scene.clientWidth-holder.clientWidth)/2);
  const limitY=Math.max(0,(scene.clientHeight-holder.clientHeight)/2);
  dxArt=Math.max(-limitX,Math.min(x,limitX));
  dyArt=Math.max(-limitY,Math.min(y,limitY));
  scene.style.setProperty('--tx',dxArt+'px');
  scene.style.setProperty('--ty',dyArt+'px');
}
function setZoom(next){
  const scene=$('picture');
  zoomed=next;
  classOn('zoom',next);
  toggleState($('zoomBtn'),next);
  label($('zoomBtn'),next?'Revenir au tableau entier':'Zoomer sur le décor');
  if(next){
    const W=$('glass').clientWidth,H=$('glass').clientHeight;
    const w=Math.min(W*3.6,Math.max(Math.min(W,H*16/9)*1.8,H*16/9));
    scene.style.setProperty('--zw',w+'px');
    scene.style.setProperty('--zh',(w*9/16)+'px');
    closeObject();moveArt(0,0);
    bubble('Fais glisser le décor',1650);
  }else moveArt(0,0);
  wake();
}
on('zoomBtn',()=>setZoom(!zoomed));
let swipe=null,lastSwipe=-1000,hideTap=0;
// Un balayage rapide peut absorber le clic tactile qui suit dans Chromium.
$('mobileInfo').addEventListener('pointerup',e=>{
  if(e.pointerType==='touch'&&performance.now()-lastSwipe<450&&!dialog())openPanel('story');
});
$('screenPlay').addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  if(document.body.classList.contains('quiet')&&e.pointerType==='touch')hideTap=performance.now();
  swipe={x:e.clientX,y:e.clientY,id:e.pointerId,startX:dxArt,startY:dyArt};
  $('screenPlay').setPointerCapture(e.pointerId);
});
$('screenPlay').addEventListener('pointermove',e=>{
  if(zoomed&&swipe&&swipe.id===e.pointerId){
    moveArt(swipe.startX+e.clientX-swipe.x,swipe.startY+e.clientY-swipe.y);
  }
});
$('screenPlay').addEventListener('pointercancel',()=>{swipe=null});
$('screenPlay').addEventListener('pointerup',e=>{
  if(!swipe||e.pointerId!==swipe.id)return;
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  if(zoomed&&Math.hypot(dx,dy)>6)lastSwipe=performance.now();
  else if(!zoomed&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.22){
    step(dx<0?1:-1);lastSwipe=performance.now();
  }
  swipe=null;
});
on('screenPlay',e=>{
  if(e.detail&&performance.now()-lastSwipe<360)return;
  if(!$('objectNote').hidden){closeObject();wake();return}
  if(e.detail&&hideTap>0&&performance.now()-hideTap<540){wake();return}
  playback();
});
function bindDial(id,volume=false){
  const node=$(id);
  let press=null,ignore=false,waitUntil=0;
  node.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    const rect=node.getBoundingClientRect();
    press={x:e.clientX,y:e.clientY,id:e.pointerId,vol:state.volume,moved:false,change:0,turn:Math.max(14,.31*rect.width)};
    node.setPointerCapture(e.pointerId);node.classList.add('drag');ignore=false;
  });
  node.addEventListener('pointermove',e=>{
    if(!press||e.pointerId!==press.id)return;
    const dx=e.clientX-press.x,dy=press.y-e.clientY;
    if(!press.moved&&Math.hypot(dx,dy)<6)return;
    press.moved=true;
    const travel=dx+dy;
    if(volume)volumeAt(press.vol+travel/(press.turn*5),true);
    else{
      const changed=Math.round(travel/press.turn);
      if(press.change!==changed){
        step(changed-press.change);press.change=changed;
      }
    }
  });
  const end=()=>{ignore=press?.moved;press=null;node.classList.remove('drag')};
  node.addEventListener('pointerup',end);
  node.addEventListener('pointercancel',end);
  node.addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaY)<.3)return;
    e.preventDefault();
    if(performance.now()<waitUntil)return;
    waitUntil=performance.now()+(volume?44:280);
    if(volume)volumeAt(state.volume-Math.sign(e.deltaY)*.05,true);
    else step(Math.sign(e.deltaY));
  },{passive:false});
  node.addEventListener('click',e=>{
    if(ignore&&e.detail){ignore=false;return}
    if(volume)mute();else step(e.shiftKey?-1:1);
  });
}
bindDial('dialVolume',true);bindDial('dialChannel');
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(dialog())return;
  if(e.key==='Escape'){
    if(!$('objectNote').hidden)closeObject();else if(zoomed)setZoom(false);else if(wide)setWide(false);
    wake();return;
  }
  if(e.target.matches('input,textarea,select,[contenteditable=true]'))return;
  const map={
    arrowleft:()=>step(-1),arrowright:()=>step(1),arrowup:()=>volumeAt(state.volume+.05,true),
    arrowdown:()=>volumeAt(state.volume-.05,true),g:()=>openGuide(),m:mute,
    f:()=>setWide(!wide),i:()=>openPanel('story'),'?':()=>openPanel('about'),' ':playback
  };
  if(e.key===' '&&e.target.matches('button:focus-visible'))return;
  const act=map[e.key.toLowerCase()];
  if(act){e.preventDefault();if(!e.repeat||e.key.startsWith('Arrow'))act()}
});
document.addEventListener('pointermove',wake,{passive:true});
document.addEventListener('pointerdown',wake,{passive:true});
document.addEventListener('keydown',wake);
window.addEventListener('hashchange',()=>{const i=getIndex();if(i>=0&&i!==index)tune(i,{history:false})});
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{renderTeasers();updateClock()},125)});
if('mediaSession' in navigator){
  const actions={play:()=>{setOff(false);player.play()},pause:()=>player.pause(),nexttrack:()=>step(1),previoustrack:()=>step(-1),seekto:e=>player.seek(e.seekTime)};
  for(const [name,fn] of Object.entries(actions))try{navigator.mediaSession.setActionHandler(name,fn)}catch{}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)cancelAnimationFrame(animateID);
  else{cancelAnimationFrame(animateID);animateID=requestAnimationFrame(clockFrame);wake()}
});
tune(index,{first:true,history:false});
apply();syncMixer();
animateID=requestAnimationFrame(clockFrame);
