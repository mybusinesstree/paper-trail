// Passive checks on existing user-selected records only. No requests or decryption.
const markerSource='https://github.com/LayoutXML/Umber-Finch-check/blob/main/README.md';
const networkSource='https://objective-see.org/blog/blog_0x8B.html';
const liveSource='https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md';
function parsed(raw){try{return JSON.parse(raw)}catch{return null}}
function object(o){return o!==null&&typeof o==='object'&&!Array.isArray(o)}
function traceTime(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:[.,]\d{1,9})?(?:Z|[+-]\d\d:?\d\d)?$/.test(s))return '';
 const t=s.replace(' ','T').replace(',','.');
 if(!Number.isFinite(Date.parse(t)))return '';
 const day=s.slice(0,10);
 if(new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day)return '';
 return s;
}
function inWindow(t){return t.slice(0,10)>='2026-12-15'&&t.slice(0,10)<='2026-12-27'}
function log(content){
 if(!content.trim()||content.includes('\0'))throw new Error('Choose a readable text log.');
 const events=[];
 let i=0,starts=0,inside=0;
 for(const line of content.split(/\r?\n/)){
  i++;
  const labels=[];
  const match=line.match(/^\[?(\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:[.,]\d{1,9})?(?:Z|[+-]\d\d:?\d\d)?)\]?\s+\[info\]\s+\[umber-finch\]\s+worker forked\s*$/);
  const time=match?traceTime(match[1]):'';
  if(time){
   starts++;if(inWindow(time))inside++;
   labels.push('Desktop worker start');
  }else{
   if(/(?:^|[^a-z0-9_.])com\.anthropic\.claude(?![a-z0-9_.])/i.test(line))labels.push('Claude package name');
   if(/\bumber[-_ ]finch\b/i.test(line))labels.push('Umber Finch wording');
   if(/\bdevice_check_token\b/i.test(line))labels.push('device check wording');
  }
  if(labels.length){
   if(events.length>=50000)throw new Error('Too many matches for one file. Keep the original and select a shorter copy.');
   events.push({line:i,labels,time});
  }
 }
 const summary=starts?'Found '+starts+' dated worker start line(s), '+inside+' dated Dec 15–27, 2026 as written. A genuine Claude Desktop log with this entry indicates the worker launched. It does not establish completion, transmission or receipt.':'Text review — '+events.length+' of '+i+' lines contain search terms. No dated worker start matched. Mentions alone do not establish a check. Missing or rotated records can leave gaps.';
 return {summary,events,signal:starts?'Worker launch indicated':'No specific start record',references:[markerSource]};
}
function desktop(content,name,platform,modified){
 const item=parsed(content);
 if(!object(item)||Object.keys(item).length===0)throw new Error('The selected file is not a nonempty JSON object. No marker inferred.');
 const stamp=modified>0&&Number.isFinite(new Date(modified).getTime())?new Date(modified).toISOString():'';
 let signal,summary;
 if(/^umber-finch\.json$/i.test(name)){
  signal='Preliminary marker only';
  summary='Claude can write this file before it asks permission to check. It cannot establish a worker launch or upload.';
 }else if(/^umber-finch-[23]\.json$/i.test(name)){
  if(platform!=='mac'){
   signal='Unverified platform match';
   summary='This name resembles a marker studied on macOS. Its meaning on this platform is unverified. Ask for confirmation.';
  }else if(/-2\.json$/i.test(name)){
   signal='Possible Mac verification step';
   summary='A community code review associates this file with a Mac verification step. It does not show that a report was received.';
  }else{
   signal='Possible report receipt on Mac';
   summary='A community code review associates this Mac filename with a successful report response. Paper Trail checked the name and basic JSON format only. The origin, build, account and contents are unverified. Ask Anthropic to confirm receipt.';
  }
 }else throw new Error('Select an original umber-finch.json, umber-finch-2.json or umber-finch-3.json file. Do not rename a file to make it match.');
 return {signal,summary,events:[],modified:stamp,references:[markerSource]};
}
const descriptions={d1:'macOS version',d5:'processor model',d6:'logical CPU count',d7:'memory (MiB)',d8:'graphics IDs',d9:'driver version',d11:'display details',d12:'color depth',d13:'uptime in minutes',d18:'locale',d19:'locale country',d20:'language preferences',d21:'time zone',d22:'battery power',d23:'idle time band',d24:'lock status'};
function network(content,platform){
 const rows=parsed(content)?.log?.entries;
 if(!Array.isArray(rows)||!rows.length)throw new Error('Select a saved HAR with a nonempty log.entries list. A domain history or screenshot is not a HAR.');
 const events=[];
 let reports=0,ack=0,skipped=0;
 for(const [i,row] of rows.entries()){
  const req=row?.request;
  if(!req||typeof req.url!=='string'){skipped++;continue}
  if(req.method!=='POST')continue;
  let u;
  try{u=new URL(req.url)}catch{skipped++;continue}
  if(!['https://claude.ai','https://api.anthropic.com'].includes(u.origin)||u.username||u.password||!/^\/api\/organizations\/[a-zA-Z0-9_-]+\/device_check_token\/?$/.test(u.pathname))continue;
  const status=Number.isInteger(row.response?.status)&&row.response.status>=100&&row.response.status<600?row.response.status:0;
  const body=parsed(req.postData?.text),sync=body?.sync;
  const facts=typeof sync?.r==='string'?parsed(sync.r):null;
  const fields=object(facts)?Object.keys(facts).filter(key=>/^d\d{1,4}$/.test(key)):[];
  const browser=object(body)&&('browser_report' in body||(object(sync)&&'browser_report' in sync));
  const match=!browser&&object(sync)&&sync.a===2&&fields.length>0&&typeof sync.n==='string'&&sync.n.trim().length>0;
  const event={entry:i+1,time:traceTime(row.startedDateTime),status,match,fields:[],label:browser?'Browser traffic, excluded':match?'Report pattern':'Endpoint only, stage unknown'};
  if(match){
   reports++;if(status===204)ack++;
   event.fields=fields.map(f=>platform==='mac'&&descriptions[f]?f+' · '+descriptions[f]:f);
  }
  events.push(event);
 }
 const summary=events.length+(events.length===1?' matching endpoint request. ':' matching endpoint requests. ')+reports+' matched the published desktop report pattern. '+(ack?ack+' of those showed HTTP 204, consistent with a successful response in the supplied archive. ':'0 of those showed HTTP 204. ')+(skipped?skipped+' malformed entries skipped. ':'')+(reports?'Check the source, date and application with the provider. A matching pattern cannot establish who sent it or what the server kept.':'The same endpoint can serve other traffic. No specific report identified. Incomplete records can miss one.')+(platform==='mobile'?' No mobile test attribution is possible from this desktop pattern.':'');
 return {summary,events,signal:ack?'Report pattern with success response':reports?'Report pattern, receipt uncertain':events.length?'Endpoint activity only':'No matching request found',references:[networkSource,liveSource]};
}
function evidenceLines(r){
 return r.events.filter(e=>e.entry||e.time&&e.line||r.kind==='apple'&&traceTime(e.time)).map(e=>{
  if(r.kind==='apple')return e.time+(e.type==='access'?' • Apple resource access entry':' • Apple network activity entry');
  const stamp=e.time||'Time unknown';
  if(e.line)return stamp+' • Log line '+e.line+' • Worker start';
  return stamp+' • HAR entry '+e.entry+' • '+e.label+' • HTTP '+(e.status||'unknown')+(e.fields.length?' • '+e.fields.join(', '):'');
 });
}
function evidenceNote(r){
 if(!r.signal&&r.kind!=='apple')return '';
 const all=evidenceLines(r);
 const rows=all.slice(0,5);
 return [r.signal,r.modified?'File modification time only (UTC) '+r.modified+' — event time unknown.':'',...rows,
  all.length>5?'Additional matching entries omitted from this copy.':'',
  ...(r.references||[])].filter(Boolean).join('\n');
}
function followup(r){
 if(r.kind==='apple'||r.kind==='phone'||r.kind==='android')return 'Ask for the mobile test dates, eligible versions, whether this device sent anything and the list of fields received. A desktop match cannot answer for a phone.';
 if(r.kind==='reply')return 'Compare the answer with the device label and dates. Ask the company to distinguish “excluded” from “records unavailable.”';
 if(r.kind==='har')return 'Ask the provider to match the event times to server receipts and supply the field definitions, actual data received, recipients and retention dates.';
 return 'Ask Anthropic to distinguish a permission request, a worker start and a received report for this device, including the dates and the fields received.';
}
