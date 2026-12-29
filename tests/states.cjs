const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('request',r=>requests.push(r.url()));
 page.setDefaultTimeout(4500);
 const url=pathToFileURL('web/index.html').href;
 requests.length=0;
 await page.goto(url);assert(await page.isVisible('.tool'),errors.join('\n'));
 await page.setViewportSize({width:320,height:880});
 await page.click('.statejump');
 await page.evaluate(()=>location.hash='states-GA');
 await page.waitForFunction(()=>document.querySelector('#region').value==='GA');
 await page.fill('#facts','Private example');
 await page.fill('#devices','Example computer');
 await page.selectOption('#use',{index:1});
 const ids=await page.locator('#region option').evaluateAll(ns=>ns.map(n=>n.value).filter(Boolean));
 assert.equal(ids.length,51);
 for(const [i,id] of ids.entries()){
  await page.selectOption('#region',id);
  assert.equal(await page.inputValue('#draftRegion'),id);
  assert.equal(await page.getAttribute('#statePrint','href'),'https://mybusinesstree.com/paper-trail/state-guide.pdf#page='+(i+2));
  assert.match(await page.getAttribute('#phone','href'),/^tel:\+1\d{10}$/);
  const office=await page.innerText('#agency'),name=await page.innerText('#place');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
  for(const type of ['ask','file']){
   await page.click('#'+type+'State');
   await page.click('#make');
   const out=await page.inputValue('#body');
   assert(out.includes(office)&&out.toLowerCase().includes(name.toLowerCase()),id);
   assert.equal(out.includes('Private example'),type==='file');
   assert.equal(out.includes('Example computer'),type==='file');
   assert.equal(await page.getAttribute('#destination','href'),await page.getAttribute('#officeLink','href'));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
  }
 }
 await page.selectOption('#draftRegion','GA');
 await page.selectOption('#use','Business');
 assert(await page.isDisabled('#make'));
 await page.selectOption('#route','ask');assert(await page.isEnabled('#make'));
 await page.fill('#body','Example edited question for Georgia');
 await page.selectOption('#draftRegion','NY');
 assert(!(await page.inputValue('#body')).includes('Example edited'));
 await page.selectOption('#region','GA');assert.equal(await page.inputValue('#body'),'Example edited question for Georgia');
 const [file]=await Promise.all([page.waitForEvent('download'),page.click('#bundle')]);
 const all=fs.readFileSync(await file.path(),'utf8');
 assert.equal(all.match(/DRAFT •/g).length,102);
 assert(all.includes('Example edited question for Georgia')&&all.includes('https://ag.ny.gov/file-complaint/consumer'));
 await page.setViewportSize({width:1280,height:980});
 await page.selectOption('#region','CT');
 assert.deepEqual(requests,[url]);assert.deepEqual(errors,[]);
 console.log('51 offices, 102 state drafts, correct forms, editable isolation, Georgia, export and no outgoing requests passed',url);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
