/*
MIT License

Copyright (c) 2026 MyBasic LLC

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(()=>{
 const status=document.getElementById('offlineStatus'),btn=document.getElementById('install');
 if(!status||location.protocol==='file:')return;
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 let prompt;
 window.addEventListener('beforeinstallprompt',event=>{
  if(standalone)return;
  event.preventDefault();prompt=event;btn.hidden=false;
 });
 btn.onclick=async()=>{if(prompt){const p=prompt;prompt=null;btn.hidden=true;await p.prompt()}};
 window.addEventListener('appinstalled',()=>{btn.hidden=true});
 status.textContent='Checking offline access…';
 if(!('serviceWorker' in navigator)){status.textContent='Offline installation unavailable. Download the reader kit.';return}
 const scope=new URL('./',location.href).href;
 navigator.serviceWorker.register('./sw.js',{scope,updateViaCache:'none'}).then(async reg=>{
  if(reg.scope!==scope)throw Error();
  function check(){
   if(reg.active?.state==='activated')status.textContent='Ready offline · App and guides saved. Save your own records separately.';
   else if(reg.installing?.state==='redundant')status.textContent='Offline setup incomplete. Download the reader kit.';
  }
  const worker=reg.installing||reg.waiting||reg.active;
  if(worker)worker.addEventListener('statechange',()=>{check();if(worker.state==='redundant'&&!reg.active)status.textContent='Offline setup incomplete. Download the reader kit.'});
  check();
 }).catch(()=>{status.textContent='Offline setup unavailable. Download the reader kit.'});
})();
