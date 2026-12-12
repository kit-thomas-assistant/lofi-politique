/* Contrôle de la vignette sur le HTML statique servi par GitHub Pages ou la copie locale. */
const assert=require('node:assert/strict');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');
const fs=require('node:fs');
const publicURL='https://kit-thomas-assistant.github.io/lofi-politique/';
const url=process.env.URL||'http://127.0.0.1:4189/';
const dossier=process.env.APERCUS;
const engine=process.env.BROWSER||'chromium';
const signature='Lofi Politique — L’histoire en face B';
function verifierRobots(content){
  const directives=new Set(content.toLowerCase().split(/[,\s]+/));
  for(const name of ['noindex','nofollow','noimageindex'])assert.ok(directives.has(name),name);
  for(const name of ['index','follow','all'])assert.ok(!directives.has(name),name);
}
(async()=>{
 const browser=await pw[engine].launch({headless:true,executablePath:engine==='webkit'?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH});
 try{
  for(const [width,height,userAgent] of [[1200,720,'facebookexternalhit/1.1'],[390,844,'WhatsApp/2.24.20.88 A'],[800,600,'Twitterbot/1.0']]){
   const p=await browser.newPage({viewport:{width,height},javaScriptEnabled:false,userAgent});
   const response=await p.goto(url);
   assert.equal(response.status(),200);
   const v=await p.evaluate(()=>Object.fromEntries(Array.from(document.querySelectorAll('head meta[content]'),m=>[m.getAttribute('property')||m.name,m.content])));
   assert.equal(v['og:url'],publicURL);
   assert.equal(v['og:type'],'website');
   verifierRobots(v.robots);
   assert.equal(v['og:title'],signature);
   assert.equal(v['og:title'],await p.title());
   assert.equal(v['og:title'],v['twitter:title']);
   assert.equal(v['og:description'],v.description);
   assert.equal(v['og:image:type'],'image/jpeg');
   assert.equal(v['og:image'],v['og:image:secure_url']);
   assert.equal(v['og:image'],v['twitter:image']);
   assert.equal(v['og:image'],await p.locator('link[rel=image_src]').getAttribute('href'));
   assert.equal(v['twitter:card'],'summary_large_image');
   assert.equal(v['twitter:image:alt'],v['og:image:alt']);
   assert.ok(v['og:image:alt'].includes('Ipster'));
   const poster=p.locator('noscript img');
   assert.equal(await poster.count(),1);
   const src=await poster.getAttribute('src');
   assert.equal(v['og:image'],new URL(src,publicURL).href);
   const image=await poster.evaluate(n=>[n.naturalWidth,n.naturalHeight]);
   assert.deepEqual(image,[Number(v['og:image:width']),Number(v['og:image:height'])]);
   assert.deepEqual(image,[1200,630]);
   assert.ok(await poster.isVisible());
   if(dossier&&width!==800)await p.screenshot({path:path.join(dossier,'sans-js-'+width+'.jpg'),quality:80});
   const responseImg=await p.goto(new URL(src,url).href);
   assert.equal(responseImg.status(),200);
   assert.equal(responseImg.headers()['content-type'].split(';')[0],'image/jpeg');
   const data=await responseImg.body();
   assert.ok(data.length<300*1024);
   assert(data.equals(fs.readFileSync(path.resolve(__dirname,'..',src))));
   console.log(userAgent,'HTML et JPEG sans JS',image,data.length,'octets');
   await p.close();
  }
  const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const calls=[];
  p.on('request',r=>calls.push(r.url()));
  await p.goto(url);
  await p.waitForSelector('#channelNumber[title*="01"]',{timeout:10000});
  assert.equal(await p.locator('#scene').evaluate(n=>n.naturalWidth>1100),true);
  assert.match(await p.locator('#cabinet').evaluate(n=>getComputedStyle(n).backgroundImage),/set\.webp/);
  assert.ok(!calls.some(x=>x.endsWith('lofi-politique-ipster.jpg')),'Le lecteur ne doit pas télécharger la carte en plus de la scène.');
  assert.equal(await p.locator('#guideBtn').isVisible(),true);
  assert.equal(await p.title(),signature);
  verifierRobots(await p.locator('meta[name=robots]').getAttribute('content'));
  if(dossier)await p.screenshot({path:path.join(dossier,'avec-js.jpg'),quality:82});
  console.log('Salon interactif OK, sans téléchargement du JPEG supplémentaire.');
  const credits=await p.locator('#about a[href="credits.html"]').getAttribute('href');
  const response=await p.goto(new URL(credits,url).href);
  assert.equal(response.status(),200);
  verifierRobots(await p.locator('meta[name=robots]').getAttribute('content'));
  assert.equal(await p.locator('main a[href*="#fr"],main a[href*="#us"]').count(),23);
  console.log('Signature, crédits et exclusion des résultats de recherche OK.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
