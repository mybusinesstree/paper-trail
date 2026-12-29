const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('node:fs');
const zip=require('fflate');
(async()=>{
 const b=await chromium.launch({headless:true});
 try{
 const p=await b.newPage({viewport:{width:360,height:880}});
 const errors=[],requests=[];
 p.on('pageerror',e=>errors.push(String(e))); p.on('dialog',d=>d.accept());
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,210))});
 p.on('request',r=>requests.push(r.url()));p.setDefaultTimeout(3500);
 const url=pathToFileURL('article/records.html').href;
 await p.goto(url+'#desktopGuide');
 const dl=async(btn)=>{const [f]=await Promise.all([p.waitForEvent('download'),p.click(btn)]);return fs.readFileSync(await f.path())};
 let count=0;
 async function check(kind,name,body,pattern,platform='mac',bad=false){
  await p.selectOption('#kind',kind);
  await p.fill('#device','Work laptop');
  await p.selectOption('#platform',platform);
  await p.setInputFiles('#file',{name,mimeType:'application/octet-stream',buffer:Buffer.from(typeof body==='string'?body:JSON.stringify(body))});
  await p.click('#add');
  if(bad){await p.waitForFunction(()=>document.querySelector('#message').textContent.length>0);assert.match(await p.innerText('#message'),pattern);assert.equal(await p.locator('#results article').count(),count);return}
  const block=p.locator('#results article').nth(count++);
  assert.match(await block.innerText(),pattern);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  return block;
 }
 const start='2026-12-23 18:22:02 [info] [umber-finch] worker forked';
 await check('log','example.log','quoted '+start+'\n2026-12-16 15:00:10 [info] [another-app] worker forked\n2026-13-23 10:00:00 [info] [umber-finch] worker forked',/No dated worker start/);
 await check('log','main.log',start+'\n2026-12-30 02:00:00 [info] [umber-finch] worker forked',/2 dated worker start line\(s\), 1 dated Dec/);
 await check('log','phone.log',start,/cannot establish a mobile check/,'mobile');
 await check('marker','umber-finch.json',{abc:1},/before it asks/);
 await check('marker','umber-finch-2.json',{abc:2},/verification step/i);
 await check('marker','umber-finch-3.json',{abc:3},/successful report response/);
 await check('marker','umber-finch-3.json',{abc:3},/unverified/i,'win');
 await check('marker','umber-finch-3.json',{},/nonempty/,'mac',true);
 await check('marker','umber-finch-3.json',{a:'fake'},/phone activity/,'mobile',true);
 await check('marker','umber-finch-3.json.txt',{a:'fake'},/original/,'mac',true);
 const devicePath='/api/organizations/sample/device_check_token';
 const sample=(host,status,body)=>({startedDateTime:'2026-12-25T13:31:04Z',request:{method:'POST',url:'https://'+host+devicePath,headers:[{name:'test',value:'private-header'}],postData:{text:JSON.stringify(body)}},response:{status}});
 const report={sync:{a:2,r:JSON.stringify({d7:32101,d1:'private-test',secret:'hidden'}),n:'opaque-demo'}};
 const net=entries=>({log:{entries}});
 await check('har','demo.har',net([sample('claude.ai.example',204,report),sample('claude.ai',200,{}),sample('claude.ai',204,{...report,browser_report:true}),sample('claude.ai',204,{sync:{a:2}})]),/3 matching endpoint request.*0 matched/);
 await check('har','unconfirmed.har',net([sample('claude.ai',500,report)]),/1 matched.*0 of those/);
 const match=await check('har','successful.har',net([sample('claude.ai',204,report)]),/1 of those showed HTTP 204/);
 assert.match(await match.innerText(),/memory \(MiB\)/);
 await check('har','empty.har',net([]),/nonempty/,'mac',true);
 await check('log','not-har.json',net([sample('claude.ai',204,report)]),/network archive/,'mac',true);
 await p.click('#requestNow');
 const text=await p.inputValue('#summary');
 assert(text.includes('match these dates')&&text.includes('Log line 1')&&text.includes('HTTP 204'));
 const files=zip.unzipSync(await dl('#archive'));
 const manifest=Buffer.from(files['manifest.json']).toString();
 for(const value of ['private-header','private-test','opaque-demo','32101','/api/organizations/']){assert(!text.includes(value));assert(!manifest.includes(value))}
 const rows=JSON.parse(manifest).entries;
 assert(rows.filter(r=>r.originalOmitted&&!r.archivePath).length===3);
 assert(Object.keys(files).filter(n=>n.endsWith('.bin')).length===7);
 await p.click('#clear');
 await p.fill('#note','No records remain');await p.click('#add');await p.click('#requestNow');
 const q=await p.inputValue('#summary');assert(q.includes('Phone 1')&&q.includes('No records remain')&&!q.includes('Work laptop'));
 assert.deepEqual(requests,[url]);assert.deepEqual(errors,[]);
 console.log('Trace tests passed',url,'dates, quote exclusion, platform limits, markers, browser and error responses, unrelated host, HAR minimization, letter and reset');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
