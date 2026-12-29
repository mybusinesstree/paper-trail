(()=>{
'use strict';
const $=id=>document.getElementById(id);
const records=[];
const hints={
 phone:'Choose the JSON from the optional Android helper. Operation times and network totals are private. No phone backup needed.',
 android:'Screenshots are preserved as files. Read the screenshot yourself and enter what it shows. No image recognition.',
 apple:'Select an Apple JSON or NDJSON activity report. For screenshots choose Other evidence.',
 log:'Choose an existing UTF-8 text log. Dated worker starts are separated from ordinary mentions. The private ZIP contains the log. Keep it secure.',
 marker:'Choose a single original marker JSON file, with its original name. Identify the correct platform. File dates can change when copied.',
 har:'Choose an existing HAR. The original archive is excluded from exports. Keep it private. Do not enter tokens, cookies or personal identifiers.',
 reply:'Enter the exact relevant answer or a summary below. Attach the original if appropriate. The tool cannot authenticate correspondence.',
 other:'A file is kept byte for byte. Describe it below. It will not be interpreted automatically.'
};
const setHint=()=>{
 const k=$('kind').value;
 $('hint').textContent=hints[k];
 $('platformBox').hidden=!['marker','har','log'].includes(k);
 if(!$('platformBox').hidden&&$('device').value==='Phone 1')$('device').value='';
 $('device').placeholder='Example: Office laptop';
};
if(location.hash==='#desktopGuide')$('desktopGuide').open=true;
$('kind').onchange=()=>{$('file').value='';$('platform').selectedIndex=0;setHint()};
setHint();
function apple(content){
 const events=[];
 let read=0,skipped=0,other=0;
 function accept(row){
  if(!row||typeof row!=='object'||!['access','networkActivity'].includes(row.type)){skipped++;return}
  const access=row.type==='access';
  if(access && row.accessor?.identifierType && row.accessor.identifierType!=='bundleID'){skipped++;return}
  const bundle=access?row.accessor?.identifier:row.bundleID;
  const value=access?row.category:row.domain;
  if(typeof bundle!=='string'||typeof value!=='string'||!value.trim()||typeof row.timeStamp!=='string'||!Number.isFinite(Date.parse(row.timeStamp))){skipped++;return}
  read++;
  if(bundle!=='com.anthropic.claude'){other++;return}
  const event={type:row.type,time:row.timeStamp};
  if(access){event.category=value;event.kind=String(row.kind||'unspecified')}
  else {event.domain=value;event.initiator=String(row.initiatedType||'unspecified');if(Number.isInteger(row.hits))event.hits=row.hits}
  events.push(event);
 }
 try{
  const rows=JSON.parse(content);
  if(Array.isArray(rows))rows.forEach(accept);else accept(rows);
 }catch(e){
  for(const line of content.split(/\r?\n/)){
   if(!line.trim())continue;
   try{accept(JSON.parse(line))}catch(e){skipped++}
  }
 }
 if(!read)throw new Error('No supported Apple activity entries. Check the file type. An unreadable report gives no evidence about tracking.');
 const network=events.filter(e=>e.type==='networkActivity').length;
 return {summary:'Apple report — '+read+' supported entries, '+other+' for other identifiers. Claude matches include '+network+' network entries and '+(events.length-network)+' resource access entries. Skipped or unsupported entries: '+skipped+'. Counts describe records, including interval starts and ends. Tracking and transmitted contents remain undetermined.',events};
}
/* TRACE REVIEW */
function invalidate(){
 $('summary').value='';$('summary').disabled=true;$('save').disabled=true;$('saved').textContent='';
}
function discardOK(){return !txt('summary')||confirm('This will clear the current review copy. Save it first if you need your edits. Continue?')}
const txt=id=>$(id).value.trim();
function put(parent,tag,text){
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
function show(){
 const total=records.length;
 $('status').textContent=total?total+' record'+(total===1?'':'s')+' in this session. Review the source for each finding.':'No records added.';
 $('archive').disabled=$('prepare').disabled=!total;
 $('results').replaceChildren();
 $('nextRequest').hidden=!total;
 records.forEach((r,i)=>{
  const box=put($('results'),'article','');
  put(box,'h3',(i+1)+' · '+r.device+' / '+r.source);
  if(r.when)put(box,'p',r.when).className='small';
  if(r.signal)put(box,'p',r.signal).className='tag';
  put(box,'p',r.summary);
  if(r.modified)put(box,'p','Modified '+r.modified+' (UTC). File modification is not an event time.').className='small';
  for(const line of evidenceLines(r).slice(0,5))put(box,'p',line).className='small';
  put(box,'p',followup(r)).className='safe';
  if(r.kind==='har')put(box,'p','Original HAR excluded from the ZIP. Retain your original separately.').className='small';
  if(r.note)put(box,'p','Your note — '+r.note);
  const detail=put(box,'details','');
  put(detail,'summary','Private details and file reference');
  put(detail,'p','Added '+r.added);
  if(r.file)put(detail,'p',r.file.name+' • '+r.file.size+' bytes • SHA-256 '+r.file.sha256);
  for(const event of r.events.slice(0,100)){
   const msg=event.detail?event.time+' — '+event.detail:event.entry?evidenceLines({events:[event]})[0]:event.line?'Line '+event.line+' '+(event.time||'')+' — '+event.labels.join(', '):event.time+' — '+(event.category?event.category+' ('+event.kind+')':event.domain+' ('+event.initiator+', hits '+(event.hits??'unknown')+')');
   put(detail,'p',msg).className='small';
  }
  if(r.events.length>100)put(detail,'p','Showing the first 100. The private manifest contains all matches.');
  const remove=put(box,'button','Remove record '+(i+1));remove.className='text';
  remove.onclick=()=>{if(!busy&&confirm('Remove this entry and clear the current review copy?')){records.splice(i,1);invalidate();show()}};
 });
}
let busy=false;
$('add').onclick=async()=>{
 if(busy)return;
 const selected=$('file').files[0],k=$('kind').value;
 const item={kind:k,platform:$('platformBox').hidden?'':$('platform').value,device:txt('device'),source:$('kind').selectedOptions[0].textContent,when:txt('when'),note:txt('note'),added:new Date().toISOString(),events:[],summary:k==='reply'?'Company response as described by the reader. Verify it against the original.':'Reader-provided observation. No automated finding.'};
 $('message').textContent='';
 try{
  if(!item.device)throw new Error('Give this device a short label.');
  if(!selected&&!item.note)throw new Error('Enter an observation or attach a file.');
  if(k==='marker'&&item.platform==='mobile')throw new Error('Desktop markers do not verify phone activity. Choose a mobile source.');
  if(!selected&&['phone','apple','log','marker','har'].includes(k))throw new Error('Choose a report to analyze, or select Other evidence for a note.');
  if(k==='reply'&&!item.note)throw new Error('Add the relevant answer in your own words or quote it accurately.');
  if(records.length>=60)throw new Error('Save your records before starting a new session. Limit 60 entries.');
  if(!discardOK())return;
  busy=true;$('editor').disabled=true;
  if(selected){
   if(!selected.size||selected.size>10000000||records.reduce((n,r)=>n+(r.file?.size||0),selected.size)>25000000)throw new Error('File empty or size limit exceeded. Preserve the original separately.');
   const bytes=new Uint8Array(await selected.arrayBuffer());
   if(/\.har$/i.test(selected.name)&&k!=='har')throw new Error('Choose Existing network archive for HAR files. They must stay out of the ZIP.');
   if(['phone','apple','log','marker','har'].includes(k)){
    let input;
    try{input=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw new Error('That file is not readable UTF-8 text. Use an original text log or select a different record type.')}
    if(k!=='har' && input.trimStart().startsWith('{') && Array.isArray(parsed(input)?.log?.entries))throw new Error('Select Existing network archive to review this HAR privately.');
    Object.assign(item,k==='phone'?android(input):k==='apple'?apple(input):k==='marker'?desktop(input,selected.name,item.platform,selected.lastModified):k==='har'?network(input,item.platform):log(input));
    if(item.platform==='mobile'&&k==='log'&&item.signal==='Worker launch indicated'){
     item.signal='Platform mismatch';item.summary='A desktop-style line appeared in a phone log. It cannot establish a mobile check.';item.events=[];
    }
   }
   let digest='unavailable in this browser';
   if(window.crypto?.subtle)digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   item.file={name:selected.name,size:bytes.length,lastModifiedReportedByBrowser:selected.lastModified,sha256:digest};
   if(k!=='har')item.bytes=bytes;
   else item.originalOmitted=true;
  }
  records.push(item);
  $('note').value=$('when').value=$('file').value='';
  invalidate();show();$('message').textContent='Added. Review the entry below before saving.';
  $('review').scrollIntoView();
 }catch(e){$('message').textContent=e.message}
 finally{busy=false;$('editor').disabled=false}
};
function download(name,blob){
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='paper-trail-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('archive').onclick=()=>{
 if(busy||!records.length)return;
 try{
  const files={};
  const entries=records.map(({bytes,...r},i)=>{
   if(bytes){
    r.archivePath='originals/record-'+(i+1)+'.bin';
    files[r.archivePath]=bytes;
   }
   return r;
  });
  files['manifest.json']=fflate.strToU8(JSON.stringify({created:new Date().toISOString(),tool:'Paper Trail 1.2.1',entries},null,2));
  files['READ-ME.txt']=fflate.strToU8('Private records. Do not forward this whole archive without review. Original network archives are omitted. Included files are unmodified bytes with neutral .bin names. See manifest.json for the original name, file length, available SHA-256 checksums, notes and selected event fields. Keep source files separately. The added time uses the local device clock. Creation time, authenticity, tracking and transmitted content are not independently established. A matching hash only indicates identical bytes. No submission was made.');
  download('PRIVATE.zip',new Blob([fflate.zipSync(files,{level:0})],{type:'application/zip'}));
  $('status').textContent='Private ZIP requested. Check the download before clearing this page.';
 }catch(e){$('status').textContent='Could not create the ZIP. Keep the source files. Try a smaller record set.'}
};
const ask={
 'FTC':'Please review whether the scope and timing of the device checks were adequately disclosed to customers.',
 'State consumer office':'Please advise whether your office can review this disclosure practice and what supporting records are needed.',
 'Lawyer':'Please advise on preservation, privacy and contract claims, possible intellectual property concerns and time limits. Please provide a secure way to submit records.',
 'Anthropic Privacy':'Please answer separately for each device. Can you match these dates to any eligibility request, completed check and report receipt? Which app versions and test dates applied to each platform? Please list the fields requested, read locally, sent, retained or shared, identify their recipients, and provide a copy where available. Did this include any file contents? What notice or authority did you rely on? Please distinguish a verified exclusion from missing or deleted records. If a record is unavailable, explain why and when it was deleted. Please reply in writing with a reference number and a secure method for account verification.'
};
$('prepare').onclick=()=>{
 if(!discardOK())return;
 const who=$('audience').value;
 const mobile=records.some(r=>['android','phone','apple'].includes(r.kind)||r.platform==='mobile');
 const t=['Claude device checks — '+who,'Prepared '+new Date().toISOString(),'Anthropic’s disclosure: https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude',
 'These notes distinguish my observations from replies and report entries. App activity alone cannot establish participation in a particular test or the contents of any transmission.',
 ...records.map((r,i)=>[(i+1)+'. '+r.device+' — '+r.source+(r.platform?' ('+r.platform+')':''),r.when||(!evidenceLines(r).length?'Event time unknown':''),evidenceNote(r),r.summary,r.note?'My note — '+r.note:''].filter(Boolean).join('\n')),ask[who]];
 if(mobile&&who==='Anthropic Privacy')t.push('For each phone, please check any active or former installation. Did the mobile test process an installation or device identifier, network settings or security indicators? Did any such data leave that phone? Please distinguish routine app connections from test traffic, and provide the time zone of your records.');
 $('summary').disabled=false;$('summary').value=t.join('\n\n');$('save').disabled=false;$('summary').focus();$('summary').scrollTop=0;
};
let audience=$('audience').value;
$('requestNow').onclick=()=>{
 if(!discardOK())return;
 invalidate();audience=$('audience').value='Anthropic Privacy';$('prepare').click();
};
$('audience').onchange=()=>{if(!discardOK()){$('audience').value=audience;return}audience=$('audience').value;invalidate()};
$('save').onclick=()=>{
 if(!txt('summary'))return;
 download('review.txt',new Blob([$('summary').value],{type:'text/plain;charset=utf-8'}));$('saved').textContent='Text download requested. No files were attached or sent.';
};
$('clear').onclick=()=>{
 if(busy||!confirm('Clear records and drafts in this tab? Files already saved will remain.'))return;
 records.length=0;
 $('file').value=$('note').value=$('when').value=$('message').textContent='';
 $('device').value='Phone 1';$('platform').selectedIndex=0;$('kind').selectedIndex=$('audience').selectedIndex=0;audience=$('audience').value;
 invalidate();show();setHint();
};
})();
