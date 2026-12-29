'use strict';
const $ = id => document.getElementById(id);
const drafts = new Map();
const date = () => new Date().toLocaleDateString('en-US',{dateStyle:'long'});
const notice = 'https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude';
const refund = 'https://support.claude.com/en/articles/12386328-request-a-refund-for-a-paid-claude-plan';
const apple = 'https://reportaproblem.apple.com/';
const privacy = 'privacy@anthropic.com';
const routes = {
 privacy:['Claude device checks — request for records and deletion status','Write to '+privacy+' from the relevant account. Use this for one account you control at a time.','Read Anthropic’s privacy policy','https://www.anthropic.com/legal/privacy'],
 follow:['Follow-up about Claude device checks','Reply in your original thread to '+privacy+'. Fill in the request date and any ticket number.','Review Anthropic’s FAQ',notice],
 admin:['Please check our Claude installation and account history','Use your approved internal IT or administrator channel. Keep personal account information private.','Read the test notice',notice],
 ftc:['Request for FTC review of Claude device-check disclosures','Use the FTC report form. Choose only accurate categories. Keep the report number.','Open ReportFraud','https://reportfraud.ftc.gov/'],
 ask:['Ask a state office','Select a state or district first.','Find your state office','https://www.usa.gov/state-consumer'],
 state:['State consumer complaint','Select a state or district first.','Find your state office','https://www.usa.gov/state-consumer'],
 google:['Google Play review request for Claude by Anthropic','Open Claude in Google Play. Choose More, then Flag as inappropriate. Use these notes where the form allows.','Google Play reporting instructions','https://support.google.com/googleplay/answer/2853570?hl=en'],
 apple:['App Store review request for Claude by Anthropic','Use Report a Problem on the App Store listing or sign in to Apple. Use the closest truthful option available.','Open Apple’s report page',apple],
 refund:['Claude subscription refund review','Use Claude Support for web or Android billing. Have your receipt ready. Follow the instructions for your subscription status.','Read Claude’s billing steps',refund],
 ios:['Request for review of a Claude App Store charge','Sign in to Apple with the purchasing account and request a refund. Check cancellation separately.','Open Apple’s refund page',apple],
 law:['Request for consultation about Claude device checks','Find a lawyer in your state. Verify licensing, fees and a secure contact method before sharing details. Use a short initial inquiry.','Search MyBusinessTree for a lawyer','https://mybusinesstree.com/en/search?q=lawyer&near=off']
};
const key = () => $('route').value;
const isMail = k => ['privacy','follow'].includes(k);
const text = id => $(id).value.trim();
/* STATE GUIDE */
function details(){
 return [$('use').value && 'Use — '+text('use'),text('plan') && 'Plan — '+text('plan'),
 'Devices and dates\n'+(text('devices')||'[Add device labels and dates or state what is unknown.]'),
 text('facts'),$('consent').checked && 'I did not give specific permission for this device check.'].filter(Boolean).join('\n');
}
function generate(k){
 const facts=details();
 const context='Anthropic says it ran a fraud prevention test on Claude Desktop and collected device data. It also acknowledges collection in a similar mobile test. I want to know whether my account or devices were involved.';
 const source='Company notice — '+notice;
 const sign='Sincerely,\n[Your name]';
 if(k==='privacy')return `${date()}

Dear Anthropic Privacy Team,

${context}

${facts}

Please respond in writing for each device, including past installations.

1. Was my account eligible or selected on each platform? Which devices ran a check or sent a report, on what dates and versions? If you cannot tell, please explain why.
2. Which fields were queried locally, transmitted, retained or shared, including any derived identifiers? Please provide a copy where available, identify recipients and explain any account linking or decisions.${/android/i.test(text('devices'))?' For each Android phone, did any check process an Android ID or hash, VPN or proxy status, or root or debugging indicators? Was this part of the mobile test?':''}
3. What specific notice and choice did you provide, and when? Identify the authority you relied on and any record of my consent.
4. Please confirm when collection stopped and which update removes the code on each platform.
5. Please verify the status and dates of deletion, including logs, hashes, backups and processor copies. Identify any exceptions, their basis and retention period.
6. Please provide or link to separate totals for desktop, Android and iOS covering accounts selected, unique devices checked, reports received and people affected. How will you notify former users?${$('erase').checked?'\n\nI also request deletion of any remaining personal data from these tests where permitted. Please confirm the outcome in writing. This does not request closure of my account.':''}

Please acknowledge this request within 14 days if possible, provide a reference number and tell me how to verify my account securely. Please give an estimated response date if more time is needed.

${sign}${$('tag').checked?'\n#papertrail':''}`;
 if(k==='follow')return `Dear Anthropic Privacy Team,

I am following up on my request of [date, reference if available]. Please address the outstanding question below for each device or explain what can no longer be determined.

${facts}

[State what remains unanswered.]

Please reply in writing with the status and the expected date of your response.

${sign}`;
 if(k==='admin')return `Hello,

Please check whether our records show an affected version or a personal plan used with Claude Desktop. Anthropic excludes Team and Enterprise from the desktop test. Please distinguish mobile use and check for removal updates through approved channels.

${facts}

Please preserve relevant version and deployment records under our policies. Who will coordinate vendor questions and advise on any client obligations?

${source}`;
 if(['google','apple'].includes(k))return `Please review the Claude app by Anthropic for ${k==='google'?'Android':'iOS'}. Anthropic acknowledges a mobile test. Please compare the actual collection with the ${k==='google'?'Data safety listing and in-app disclosures':'App Privacy information and rules on fingerprinting'} in force at the time. I do not know which data, if any, came from my device.

${facts}

${source}`;
 if(['refund','ios'].includes(k))return `Please review my eligibility for a full or prorated refund of the Claude subscription charge on [date] for [amount]. My concern is whether the device checks Anthropic described were adequately disclosed before my purchase or renewal.

${facts}

Please confirm your decision in writing and explain how to check future renewal status. I can verify the charge through the official billing channel.`;
 if(k==='law')return `Hello,

Do you advise clients in [state] about consumer privacy or software agreements? I would like a consultation about Anthropic’s Claude device checks.

${facts}

Can you assess the applicable agreement, notice and consent, possible claims or other remedies, evidence preservation and any urgent deadlines? Please let me know your fees and how to arrange a conflict check before I share private records.

${sign}`;
 if(k==='ask')return `Hello,

Could you direct me to the right person at the ${entry().name} office for a question about Anthropic’s Claude device checks?
${text('use')?'\nType of use — '+text('use')+'\n':''}
${context}

Does ${entry().office} handle this type of concern? Should I contact the company or complete any other step first? What records do you need, which details become public or go to the company, and how can I submit documents securely?

If another office handles this, please provide its name and contact details. Please confirm the next step in writing if possible.

Thank you.`;
 const office=k==='state'?entry().name+' office ('+entry().office+')':'Federal Trade Commission';
 return `I ask the ${office} to review whether Anthropic adequately disclosed the scope of device checks in Claude before customers made decisions about using the app.

${context}

${facts}

[Describe the notice you saw, why it mattered, any contact with Anthropic and the outcome.]

I am seeking a device-specific explanation from Anthropic, written confirmation of deletion status and clearer advance disclosures. Please review this practice within your authority, including how many accounts, people and devices were affected on each platform and how former users will be notified.

${source}`;
}
const feedback = msg => $('feedback').textContent=msg;
function show(){
 paint();
 const k=key(), [,info,label,url]=routeInfo(k), d=drafts.get(recordKey(k));
 $('pickRegion').hidden=!isRegional(k);
 const ga=k==='state' && region.value==='GA' && ($('use').selectedIndex!==1 || text('plan')==='Free');
 const ineligible=(isRegional(k)&&!entry())||ga;
 $('guide').textContent=info+(ga?'\nFor paid personal or household use, confirm your details in step 1. Otherwise choose “Ask a state office for guidance” to request a referral.':'');
 $('destination').textContent=label+' ↗';
 $('destination').href=url;
 $('make').disabled=ineligible;
 $('make').textContent=d?'Rebuild draft':'Create draft';
 $('draftbox').hidden=!d||ineligible;
 $('body').value=d?.body||'';
 $('subject').value=d?.subject||'';
 $('mail').hidden=$('mailnote').hidden=!isMail(k);
 feedback('');
}
$('make').onclick=()=>{
 const k=key();
 if(drafts.has(recordKey(k))&&!confirm('Replace this draft, including any edits, with a new one?'))return;
 drafts.set(recordKey(k),{label:$('route').selectedOptions[0].textContent,info:routeInfo(k),body:generate(k),subject:routeInfo(k)[0],created:new Date().toISOString()});
 show();
 $('body').focus();
 $('body').scrollTop=0;
};
$('route').onchange=show;
$('use').onchange=show;
$('plan').onchange=show;
$('single').onclick=()=>{
 if(text('devices')&&!confirm('Replace the device list with one Android label?')) return;
 $('devices').value='Android phone — version and dates unknown';
 $('devices').focus();
};
$('two').onclick=()=>{
 if(text('devices')&&!confirm('Replace the device list with two Android labels?')) return;
 $('devices').value='Android A — version and dates unknown\nAndroid B — version and dates unknown';
 $('devices').focus();
};
for(const id of ['body','subject'])$(id).oninput=()=>{
 drafts.get(recordKey(key()))[id]=$(id).value;
 feedback('');
};
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('body').value);feedback('Text copied. Check it before sending.');}
 catch{$('body').select();feedback('Copy the selected text with your device’s Copy command.');}
};
function emailLink(){
 return 'mailto:'+privacy+'?subject='+encodeURIComponent(text('subject'))+'&body='+encodeURIComponent(text('body').replace(/\r?\n/g,'\r\n'));
}
$('mail').onclick=()=>{
 if(!isMail(key()))return;
 if(!text('body')||!text('subject')||/\[[^\]]+\]/.test(text('body'))){
  feedback('Complete the subject and text, including any bracketed fields, before opening email.');return;
 }
 const url=emailLink();
 feedback('If your mail app does not open or cuts off text, copy it into an email to '+privacy+'.');
 location.href=url;
};
function download(name,data){
 const u=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');
 a.download='papertrail-'+name+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.txt';
 a.href=u;
 a.click();
 setTimeout(()=>URL.revokeObjectURL(u),30000);
}
function format(k){
 const d=drafts.get(k);
 return ['DRAFT • '+d.label, 'Created (UTC) '+d.created,isMail(k)?'To: '+privacy:d.info[1],d.info[3],'Subject: '+d.subject,'',d.body].join('\n');
}
$('save').onclick=()=>download(recordKey(key()),format(recordKey(key())));
$('bundle').onclick=()=>{
 download('record',['PRIVATE • Claude device checks • '+new Date().toISOString(),'These drafts do not prove submission. Keep sent copies and receipts.',notice,'ACTIVITY LOG',text('log')||'No entries recorded.', 'CURRENT NOTES',details(),...Array.from(drafts.keys(),format)].join('\n\n'));
 $('saved').textContent='Download requested. Check your saved file before leaving.';
};
$('clear').onclick=()=>{
 if(!confirm('Clear all drafts, entries and the log from this page? Copies outside this page will remain.'))return;
 drafts.clear();
 document.querySelectorAll('textarea,input').forEach(el=>{el.value='';el.checked=el.defaultChecked});
 document.querySelectorAll('select').forEach(el=>el.selectedIndex=0);
 $('saved').textContent='Page cleared.';
 show();
};
document.querySelectorAll('textarea,input,select').forEach(el=>el.autocomplete='off');
document.querySelector('.tool').hidden=false;
show();
openRegion();
