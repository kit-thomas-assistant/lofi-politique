/* node tests/parcours.cjs — URL et BROWSER sont optionnels. */
const assert=require('node:assert/strict');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.URL||'http://127.0.0.1:4189/';
const browserName=process.env.BROWSER||'chromium';
const results=[];
const errors=[];
const contextOpts=(width,height)=>({viewport:{width,height},hasTouch:width<850,deviceScaleFactor:1});
async function pageOf(b,w,h){
  const c=await b.newContext(contextOpts(w,h));
  const p=await c.newPage();
  p.setDefaultTimeout(7500);
  p.on('console',m=>{if(m.type()==='error')errors.push('console '+m.text().slice(0,200))});
  p.on('pageerror',m=>errors.push('exception '+m.stack?.slice(0,300)));
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url().slice(0,110)])});
  await p.addInitScript(()=>{
    window.played=[];
    const Audio=window.AudioBufferSourceNode;
    if(!Audio)return;
    const fn=Audio.prototype.start;
    Audio.prototype.start=function(when,offset,...args){
      if(this.buffer&&this.buffer.duration>50){
        const buf=this.buffer;
        window.played.push({
          when,offset,channels:buf.numberOfChannels,duration:buf.duration,hz:buf.sampleRate,
          mean:buf.getChannelData(0).reduce((s,v,j)=>s+(j%128===0?Math.abs(v):0),0)*128/buf.length
        });
      }
      return fn.call(this,when,offset,...args);
    };
  });
  return p;
}
async function setRange(p,selector,value){
  await p.locator(selector).evaluate((node,v)=>{
    node.value=v;node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}));
  },String(value));
}
async function loaded(p,n=2){
  await p.waitForFunction(count=>window.played.length>=count&&!document.querySelector('#play').classList.contains('pending'),n,{timeout:16000});
}
const val=(p,id)=>p.locator('#'+id).innerText();
const volume=p=>p.locator('#volume').inputValue();
async function run(b){
 const p=await pageOf(b,1440,900);
 await p.goto(url);
 await p.waitForSelector('#channelNumber[title*="01"]');
 assert.equal(await p.title(),'Lofi Politique — L’histoire en face B');
 assert.equal(await p.evaluate(()=>window.played.length),0);
 await p.click('#guideBtn');
 assert.equal(await p.locator('.grid article').count(),23);
 await p.click('#guide [data-filter="fr"]');assert.equal(await p.locator('.grid article').count(),13);
 await p.click('#guide [data-filter="us"]');assert.equal(await p.locator('.grid article').count(),10);
 await p.fill('#query','kennedy');assert.equal(await p.locator('.grid article').count(),3);
 await p.fill('#query','impossible de trouver');assert.equal(await p.locator('.grid article').count(),0);
 await p.click('[data-reset]');await p.fill('#query','alger');assert.equal(await p.locator('.grid article').count(),1);
 await p.fill('#query','');await p.click('#sort');assert.match(await p.locator('#grid .thumb-label').first().innerText(),/1933/);
 await p.click('#sort');await p.click('#grid [data-like="13"]');await p.click('[data-filter="fav"]');
 assert.equal(await p.locator('.grid article').count(),1);
 await p.click('#grid [data-tune="13"]');await loaded(p);
 assert.equal(await val(p,'trackTitle'),'We Choose to Go to the Moon');
 assert.equal(await p.title(),'We Choose to Go to the Moon · Lofi Politique');
 await p.waitForFunction(()=>Number(document.getElementById('seek').value)>.32);
 await p.click('#play');
 const pause=await p.inputValue('#seek');await p.waitForTimeout(300);
 assert.equal(await p.inputValue('#seek'),pause);
 await p.reload();await p.waitForSelector('#digits');
 assert.equal(await val(p,'digits'),'14');
 assert.equal(await p.locator('#starBtn').getAttribute('aria-pressed'),'true');
 assert.equal(await p.evaluate(()=>window.played.length),0);
 await p.click('#starBtn');await p.click('#albums');assert.equal(await p.locator('.grid article').count(),0);
 await p.keyboard.press('Escape');
 await p.click('#lamp');assert.equal(await p.locator('body.dim').count(),1);
 await p.click('#lamp');await p.click('#dialVolume');assert.equal(await volume(p),'0');
 await p.click('#mute');assert.equal(await volume(p),'78');
 await p.click('#dialChannel');assert.equal(await val(p,'digits'),'15');
 const dial=await p.locator('#dialChannel').boundingBox();
 const x=dial.x+dial.width/2,y=dial.y+dial.height/2;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+55,y,{steps:10});await p.mouse.up();
 assert.equal(await val(p,'digits'),'17');
 await p.keyboard.press('ArrowLeft');assert.equal(await val(p,'digits'),'16');
 await p.keyboard.press('ArrowRight');assert.equal(await val(p,'digits'),'17');
 await p.click('#powerBtn');await p.waitForSelector('.standby:visible');
 await p.locator('#screenPlay').click();await loaded(p);
 await p.click('#powerBtn');assert.equal(await p.locator('#play').getAttribute('aria-label'),'Lecture');
 await p.click('#powerBtn');await p.click('#mixerBtn');
 await p.click('[data-preset="voice"]');
 assert.equal(await p.inputValue('[data-fader="beat"]'),'0');
 await p.click('#preferences .close');await p.click('#play');await loaded(p,6);
 await p.waitForTimeout(330);assert.ok(Number(await p.inputValue('#seek'))>1);
 await p.click('#mixerBtn');await p.click('[data-preset="both"]');
 await setRange(p,'[data-fader="space"]',55);await setRange(p,'[data-fader="vinyl"]',30);
 await p.click('label:has(#motion)');assert.equal(await p.locator('body.no-motion').count(),1);
 await p.click('#restore');await p.keyboard.press('Escape');
 await p.click('#storyBtn');await p.click('#soloCue');
 await p.waitForFunction(()=>Number(document.getElementById('seek').value)>50);
 await p.click('#play');
 results.push('guide, recherche, favoris, zapping, molettes, veille, mixeur, repères');
 await p.click('#expandBtn');await p.waitForSelector('.wide .wide-hud');
 await p.click('#object');assert.ok((await val(p,'objectText')).length>30);await p.click('#closeObject');
 await p.click('#zoomBtn');assert.equal(await p.locator('body.zoom').count(),1);
 await p.mouse.move(660,310);await p.mouse.down();await p.mouse.move(730,305,{steps:5});await p.mouse.up();
 assert.ok(await p.evaluate(()=>document.getElementById('picture').style.getPropertyValue('--tx')!=='0px'));
 await p.keyboard.press('Escape');await p.click('#backTV');
 await p.click('#helpBtn');assert.match(await val(p,'foundCount'),/1 \/ 23/);await p.keyboard.press('Escape');
 results.push('détail, retour, zoom et déplacement');
 await p.context().close();
}

async function allChannels(b){
 const p=await pageOf(b,1280,790);
 await p.goto(url);
 await p.click('#play');
 for(let i=0;i<23;i++){
  if(i)await p.click('#next');
  await loaded(p,(i+1)*2);
  const c=await p.evaluate(()=>{
   const x=document.querySelector('#scene');
   return {id:location.hash,title:document.title,alt:x.alt,now:document.querySelector('#digits').innerText,n:x.naturalWidth,buffers:window.played.slice(-2)};
  });
  const a=c.buffers[0],v=c.buffers[1];
  assert.ok(c.alt.length>18);
  assert.equal(c.now,String(i+1).padStart(2,'0'));
  assert.ok(a.hz>=32000);assert.equal(a.channels,2);
  assert.ok(a.mean>.001&&v.mean>.0001,'signal audio '+c.id);
  assert.ok(Math.abs(a.duration-v.duration)<.08,'désynchronisation '+c.id);
  assert.ok(Math.abs(a.when-v.when)<.001);assert.ok(Math.abs(a.offset-v.offset)<.001);
  assert.ok(a.duration>78);
  await p.waitForFunction(()=>document.querySelector('#scene').naturalWidth>=1200);
 }
 await setRange(p,'#seek',149.6);
 await p.waitForFunction(()=>document.querySelector('#digits').innerText==='01');
 await loaded(p,48);
 await p.click('#prev');await loaded(p,50);
 assert.equal(await val(p,'digits'),'23');
 await p.evaluate(()=>{for(let i=0;i<13;i++)document.querySelector('#next').click();});
 await p.waitForFunction(()=>document.querySelector('#digits').innerText==='13'&&!document.querySelector('#play').classList.contains('pending'));
 await p.waitForTimeout(300);
 assert.equal((await p.evaluate(()=>window.played.at(-1).duration)).toFixed(0),'153');
 results.push('23 images, 46 pistes décodées et synchronisées, passage automatique 23 → 01, zapping rapide');
 await p.context().close();
}
async function mobile(b){
 const p=await pageOf(b,390,844);
 await p.goto(url+'#fr11');
 await p.waitForSelector('#teasers .thumb');
 const tip=await p.locator('#glass').boundingBox();
 assert.equal(await val(p,'digits'),'11');
 if(browserName==='chromium'){
  const cdp=await p.context().newCDPSession(p);
  const touch=async(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===0?[]:[{x:tip.x+x,y:tip.y+tip.height/2}]});
  await touch('touchStart',210);await touch('touchMove',150);await touch('touchMove',100);await touch('touchEnd',0);
 }else{
  await p.mouse.move(tip.x+230,tip.y+.5*tip.height);await p.mouse.down();await p.mouse.move(tip.x+75,tip.y+.5*tip.height,{steps:10});await p.mouse.up();
 }
 await p.waitForFunction(()=>document.querySelector('#digits').innerText==='12');
 assert.equal(await p.evaluate(()=>document.body.scrollWidth),390);
 await p.tap('#mobileInfo');await p.tap('#speechCue');await loaded(p);
 assert.ok(Number(await p.inputValue('#seek'))>25);
 await p.tap('#expandBtn');await p.tap('#zoomBtn');await p.tap('#zoomBtn');
 await p.tap('#wideGuide');await p.tap('#guide [data-filter="us"]');await p.tap('#guide [data-tune="13"]');
 await loaded(p,4);assert.equal(await val(p,'digits'),'14');
 await p.tap('#backTV');await p.tap('#play');
 await p.tap('#teasers .thumb-main >> nth=1');
 await loaded(p,6);
 results.push('mobile, balayage, guide, zapping tactile et retour de la loupe');
 await p.context().close();
}
(async()=>{
 const b=await pw[browserName].launch({headless:true,executablePath:process.env.WEBKIT_PATH||process.env.CHROMIUM_PATH,...(browserName==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage']}:{} )});
 try{
  for(const test of [run,allChannels,mobile]){
    if(process.env.ONLY&&process.env.ONLY!==test.name)continue;
    console.log('Test',test.name,browserName);
    try{await test(b);console.log('OK',results.at(-1))}catch(e){console.error('ERREUR',test.name,e.stack);process.exitCode=1}
  }
 }finally{await b.close()}
 console.log('Erreurs navigateur',errors.length);
 if(errors.length){console.log(errors.slice(0,8));process.exitCode=1}
})().catch(err=>{console.error(err);process.exitCode=1})
