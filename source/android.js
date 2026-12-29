function android(input){
 const d=parsed(input),bad=()=>{throw Error('Select a valid Paper Trail Android report for Claude. Use Android dashboard for screenshots.')};
 if(!d||d.format!=='paper-trail-android-1'||d.package!=='com.anthropic.claude'||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(d.captured)||!Number.isFinite(Date.parse(d.captured))||
    !/^\d[\d.]{0,40}$/.test(d.versionName)||!Array.isArray(d.ops)||d.ops.length>1000||!Array.isArray(d.traffic)||d.traffic.length>30000)bad();
 const stamp=Date.parse(d.captured),iso=ms=>new Date(ms).toISOString().slice(0,19)+'Z';
 const events=[],meta=['Installed version at capture '+d.versionName+'.'];
 for(const [field,label] of [['firstInstallTime','First install'],['lastUpdateTime','Last update']]){
  if(d[field]===undefined)continue;
  if(typeof d[field]!=='string'||!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(d[field]))bad();
  meta.push(label+' '+d[field]+' (device clock).');
 }
 for(const row of d.ops){
  if(!Array.isArray(row)||row.length!==3)bad();
  const [op,type,age]=row;
  if(typeof op!=='string'||!/^[A-Z_]{2,60}$/.test(op)||!['time','rejectTime'].includes(type)||!Number.isSafeInteger(age)||age<0||age>stamp)bad();
  events.push({time:iso(stamp-age),detail:(type==='time'?'Operation recorded':'Rejected operation')+' · '+op+' (approximate)'});
 }
 events.sort((a,b)=>b.time.localeCompare(a.time));
 let sent=0,received=0,count=0;
 const periods=new Map();
 for(const row of d.traffic){
  if(!Array.isArray(row)||row.length!==4||!row.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e14))bad();
  const [sec,start,rx,tx]=row;
  if(sec<1||sec>86400||start<1e9||start*1000>stamp+86400000)bad();
  if(start>=Date.UTC(2026,11,15)/1000&&start<Date.UTC(2026,11,28)/1000){sent+=tx;received+=rx;count++}
  const key=iso(start*1000).slice(0,10);
  const v=periods.get(key)||[0,0];v[0]+=tx;v[1]+=rx;periods.set(key,v);
  if(![sent,received,...v].every(Number.isSafeInteger))bad();
 }
 for(const day of [...periods.keys()].sort().reverse()){
  const [tx,rx]=periods.get(day);
  events.push({time:day+' UTC',detail:'By interval start · '+tx+' bytes sent, '+rx+' received'});
 }
 return {signal:'Android activity record',events,summary:meta.join(' ')+' Captured '+d.captured+'. '+d.ops.length+' timed operation entries, '+d.traffic.length+' network rows. '+
 (count?count+' rows starting Dec 15–27, 2026 UTC · '+sent+' bytes sent, '+received+' received.':'No rows starting Dec 15–27, 2026 UTC in this file.')+
 ' This is a desktop date reference only. Mobile dates are unknown. Totals include ordinary Claude use. Android counters cannot identify destinations, content or test participation. Operation times are estimates from the phone clock. A rejection does not establish access.'};
}
