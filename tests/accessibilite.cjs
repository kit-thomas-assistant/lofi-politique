const p=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const AxeBuilder=require(process.env.AXE_PATH||'@axe-core/playwright').default;
(async()=>{
const browser=await p.chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
for(const [width,height] of [[1440,900],[375,800]]){
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<600});
 const page=await context.newPage();
 await page.goto(process.env.URL||'http://127.0.0.1:4189/');page.setDefaultTimeout(5000);
 for(const id of ['','guideBtn','mixerBtn','storyBtn','helpBtn','expandBtn']){
  if(id)await page.click('#'+id);
  await page.waitForTimeout(330);
  const a=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  console.log(width,id||'salon',a.violations.map(o=>o.id+' '+o.nodes.map(n=>n.target[0]).slice(0,6).join(' ')).join(' / ')||'OK');
  await page.keyboard.press('Escape');
 }
 await context.close();
}
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
