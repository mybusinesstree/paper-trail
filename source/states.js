const offices = @CONTACTS@;
const region = $('region');
const isRegional=k=>['state','ask'].includes(k);
const recordKey=k=>isRegional(k)?k+'-'+region.value:k;
const entry=()=>offices[region.value];
function paint(){
 const o=entry();
 $('stateCard').hidden=!o;
 $('draftRegion').value=region.value;
 if(!o)return;
 $('place').textContent=o.name;
 $('agency').textContent=o.office;
 $('phone').textContent=o.phone;
 $('phone').href='tel:+1'+o.phone.replaceAll('-','');
 $('stateNote').textContent=o.note;
 $('callText').textContent='“'+o.call+'”';
 $('officeLink').href=o.link;
 $('phoneLink').href=o.source;
 $('moreLink').hidden=!o.extra;
 if(o.extra){$('moreLink').textContent=o.extra[0]+' ↗'; $('moreLink').href=o.extra[1];}
 $('statePrint').href='https://mybusinesstree.com/paper-trail/state-guide.pdf#page='+o.page;
}
function prepare(k){
 $('route').value=k;
 show();
 $('papertrail').scrollIntoView();
 $('use').focus({preventScroll:true});
}
$('goPrivacy').onclick=()=>{$('route').value='privacy';show()};
$('askState').onclick=()=>prepare('ask');
$('fileState').onclick=()=>prepare('state');
function openRegion(){
 const match=location.hash.match(/^#states-([A-Z]{2})$/);
 if(!match||!offices[match[1]])return;
 region.value=match[1];
 show();
 $('states').scrollIntoView();
}
window.addEventListener('hashchange',openRegion);
region.onchange=show;
$('draftRegion').onchange=()=>{region.value=$('draftRegion').value;show()};
function routeInfo(k){
 if(!isRegional(k)||!entry())return routes[k];
 const o=entry();
 const ask=k==='ask';
 return [(ask?'Question about Claude device checks':'Consumer complaint about Claude')+' — '+o.name,
  o.name+' • '+o.office+' • '+o.phone+'\n'+o.note+'\n'+(ask?'Use as call notes or through an official inquiry channel. Only your type of use is included from step 1.':'Confirm eligibility and remove sensitive details before filing.'),
  'Open '+o.name+' guidance',o.link];
}
