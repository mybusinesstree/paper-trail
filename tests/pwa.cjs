const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),http=require('http'),path=require('path');
const origin='';
const server=http.createServer((req,res)=>{
 const f=path.basename(req.url.split("?")[0]);
 if(!/^[a-zA-Z0-9.-]+$/.test(f)||!fs.existsSync('web/'+f)||!fs.statSync('web/'+f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('content-type',({txt:'text/plain',html:'text/html; charset=utf-8',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png',pdf:'application/pdf',zip:'application/zip'})[f.split('.').pop()]);
 res.end(fs.readFileSync('web/'+f));
});
(async()=>{
 if(!origin)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=(origin||'http://127.0.0.1:'+server.address().port)+'/paper-trail/';
 const b=await chromium.launch();
 try{
 const ctx=await b.newContext({viewport:{width:390,height:844}});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
 p.on('dialog',d=>d.accept());
 await p.goto(base+'records.html');
 try{await p.waitForFunction(()=>document.getElementById('offlineStatus').textContent.startsWith('Ready offline'),null,{timeout:12000})}catch(e){console.log(errors,await p.locator('#offlineStatus').innerText());throw e}
 const cd=await ctx.newCDPSession(p);await cd.send('Page.enable');
 const m=await cd.send('Page.getAppManifest');assert(!m.errors.length,JSON.stringify(m.errors));
 const errorsInstall=await cd.send('Page.getInstallabilityErrors');
 console.log('installability',errorsInstall);assert.equal(errorsInstall.installabilityErrors.length,0);
 const urls=await p.evaluate(async()=>{const k=(await caches.keys()).find(n=>n.startsWith('mbt-paper-trail-'));return (await (await caches.open(k)).keys()).map(r=>r.url)});
 assert.equal(urls.length,8);assert(urls.every(u=>u.startsWith(base)));
 await ctx.setOffline(true);
 await p.reload();assert(await p.isVisible('#add'));
 assert.equal(await p.locator('#community a[download]').getAttribute('href'),'LICENSE.txt');
 assert(urls.includes(base+'LICENSE.txt'));
 for(const width of [1365,390,320]){
  await p.setViewportSize({width,height:825});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 const reqs=[];p.on('request',r=>reqs.push(r.url()));
 const data={format:'paper-trail-android-1',package:'com.anthropic.claude',captured:'2026-12-29T12:00:00-05:00',versionName:'1.0',ops:[['CAMERA','rejectTime',1000],['RECORD_AUDIO','time',10000]],traffic:[[7200,Date.UTC(2026,11,15)/1000,7000,120],[7200,Date.UTC(2026,11,28)/1000,200,88]]};
 const add=async obj=>{await p.selectOption('#kind','phone');await p.setInputFiles('#file',{name:'sensitive.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});await p.click('#add')};
 await add({...data,package:'other'});await p.waitForFunction(()=>document.getElementById('message').textContent.length>0,null,{timeout:2500});assert.match(await p.innerText('#message'),/valid Paper/);
 await add(data);await p.waitForSelector('#results article',{timeout:3000});
 const results=await p.textContent('#results');
 assert.match(results,/120 bytes sent/);assert.match(results,/Rejected operation · CAMERA/);assert.match(results,/Operation recorded · RECORD_AUDIO/);
 await p.click('#requestNow');const letter=await p.inputValue('#summary');
 assert(!/CAMERA|RECORD_AUDIO|sensitive.json/.test(letter));assert.match(letter,/120 bytes sent/);
 assert.deepEqual(reqs,[]);assert.deepEqual(errors,[]);
 await p.click('#clear');assert.equal(await p.locator('#results article').count(),0);
 await p.goto(base+'index.html#states');assert(await p.isVisible('#states'));assert(await p.isVisible('#papertrail .tool'));
 assert.equal(await p.evaluate(async()=>(await Promise.all(['LICENSE.txt','claude-android-helper.zip'].map(n=>caches.match(new URL(n,location.href))))).filter(Boolean).length),2);
 console.log('PASS',base,'installed worker, eight fixed assets, offline reload, app + guide, Android parser, redaction, reset, no evidence requests');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
