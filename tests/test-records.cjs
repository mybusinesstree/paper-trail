const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),crypto=require('node:crypto');
const zip=require('fflate');
(async()=>{
const b=await chromium.launch({headless:true});
try{
 const p=await b.newPage();
 p.setDefaultTimeout(4500);
 const errors=[],requests=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('dialog',d=>d.accept());
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,210))});
 p.on('request',r=>requests.push(r.url()));
 const url=pathToFileURL('article/records.html').href;
 await p.goto(url);
 assert.deepEqual(errors,[]);
 const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 for(const width of [1280,390,320]){
  await p.setViewportSize({width,height:860});assert(await fits());
 }
 const pick=async(name,bytes)=>p.setInputFiles('#file',{name,mimeType:'application/octet-stream',buffer:bytes});
 const data=Buffer.from([0,255,9,1,2,3]);
 await pick('sensitive-photo.png',data);
 await p.fill('#note','Sample permission note');
 await p.fill('#when','Test date');
 await p.click('#add');
 await p.waitForSelector('#results article');
 await p.selectOption('#kind','apple');
 await p.fill('#device','iPhone sample');
 await pick('invalid.ndjson',Buffer.from('invalid'));
 await p.click('#add');
 await p.waitForFunction(()=>document.querySelector('#message').textContent.includes('No supported'));
 const id='com.anthropic.claude';
 const report=[{type:'access',accessor:{identifier:id},category:'camera',kind:'intervalBegin',timeStamp:'2026-12-05T14:22:00Z'},{type:'networkActivity',bundleID:id,domain:'private.example',hits:2,timeStamp:'2026-12-05T14:23:00Z'},{type:'networkActivity',bundleID:id+'.other',domain:'other.example',timeStamp:'2026-12-05T14:23:00Z'}];
 const nd=Buffer.from(report.map(r=>JSON.stringify(r)).join('\n')+'\nBAD');
 await pick('example.ndjson',nd);await p.click('#add');
 await p.waitForSelector('#results article:nth-child(2)');
 assert.match(await p.innerText('#results'),/1 network entries and 1 resource access entries. Skipped or unsupported entries: 1/);
 await p.click('#results article:nth-child(2) summary');
 assert((await p.innerText('#results')).includes('private.example'));
 assert(!(await p.innerText('#results')).includes('other.example'));
 assert(await fits());
 await pick('empty.json',Buffer.from(JSON.stringify([report[2]])));await p.click('#add');
 await p.waitForSelector('#results article:nth-child(3)');
 assert.match(await p.innerText('#results'),/0 network entries and 0 resource access entries/);
 await p.selectOption('#kind','log');
 await pick('log.txt',Buffer.from('call device_check_token\ncom.anthropic.claude\nother'));await p.click('#add');
 await p.waitForSelector('#results article:nth-child(4)');
 assert.match(await p.innerText('#results'),/2 of 3 lines/);
 await p.selectOption('#kind','reply');
 await p.fill('#note','Example reply only <img src=invalid>');await p.click('#add');
 await p.waitForSelector('#results article:nth-child(5)');
 const dl=async(btn)=>{
  const [f]=await Promise.all([p.waitForEvent('download'),p.click(btn)]);
  return fs.readFileSync(await f.path());
 };
 const files=zip.unzipSync(await dl('#archive'));
 const info=JSON.parse(Buffer.from(files['manifest.json']).toString()).entries;
 assert.equal(info.length,5);assert.equal(info[1].events.length,2);
 assert.deepEqual(Buffer.from(files[info[0].archivePath]),data);
 assert.deepEqual(Buffer.from(files[info[1].archivePath]),nd);
 assert.equal(info[0].file.sha256,crypto.createHash('sha256').update(data).digest('hex'));
 for(const who of ['FTC','State consumer office','Anthropic Privacy','Lawyer']){
  await p.selectOption('#audience',who);
  await p.click('#prepare');
  const t=await p.inputValue('#summary');
  assert(t.includes('2026-12-05T14:23:00Z')&&!t.includes('camera'));
  if(who==='Anthropic Privacy')assert(t.includes('former installation'));
  assert(t.includes(who)&&t.includes('Sample permission note')&&!t.includes('private.example')&&!t.includes('sensitive-photo')&&!t.includes('SHA-256'));
 }
 await p.fill('#summary','edited for recipient');assert.equal((await dl('#save')).toString(),'edited for recipient');
 await p.click('#results button >> nth=0');assert.equal(await p.inputValue('#summary'),'');
 await p.click('#clear');assert.equal(await p.locator('#results article').count(),0);
 assert.deepEqual(requests,[url]);assert.deepEqual(errors,[]);
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 console.log('OK',url,'Android notes and file, mixed/empty/malformed Apple records, log, reply, byte comparison, SHA-256, redaction, 4 recipient types, reset, offline requests and viewport checks');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
