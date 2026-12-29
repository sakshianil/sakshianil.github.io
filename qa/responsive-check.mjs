// Branch-only local responsive QA. No dependencies, no form submissions, no deployment.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
const root = process.cwd();
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.jpg':'image/jpeg', '.pdf':'application/pdf' };
const server = createServer(async (req,res) => {
  try {
    let path = resolve(root, '.' + new URL(req.url,'http://127.0.0.1').pathname);
    if (path===root) path=join(root,'index.html');
    if (!path.startsWith(root+'/') || req.method!=='GET') throw Error('Not found');
    res.writeHead(200, {'Content-Type':mime[extname(path)] || 'application/octet-stream',
      'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; frame-src 'none'; font-src 'self'"});
    res.end(await readFile(path));
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin = 'http://127.0.0.1:'+server.address().port;
const profile = await mkdtemp(join(tmpdir(),'portfolio-qa-'));
const chrome = spawn('google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let ws, chromeError = null;
chrome.on('error',e=>{ chromeError=e; });
try {
  let port;
  for(let i=0;i<100;i++){
    if(chromeError) throw chromeError;
    if(chrome.exitCode!==null) throw Error('Chrome exited '+chrome.exitCode);
    try { port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]; if(port) break; } catch {}
    await sleep(100);
  }
  assert(port,'Chrome DevTools port not available');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const tab=pages.find(p=>p.type==='page');
  assert(tab,'Browser page unavailable');
  ws=new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',fail,{once:true});});
  let id=0; const pending=new Map(), listeners=new Map(), errors=[];
  ws.addEventListener('message',e=>{
    const m=JSON.parse(e.data);
    if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id); m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}}
    if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));
    if(m.method==='Fetch.requestPaused'){
      const url=m.params.request.url;
      void call(url.startsWith(origin+'/')?'Fetch.continueRequest':'Fetch.failRequest',url.startsWith(origin+'/')?{requestId:m.params.requestId}:{requestId:m.params.requestId,errorReason:'BlockedByClient'});
    }
    const l=listeners.get(m.method);if(l){listeners.delete(m.method);l(m.params);}
  });
  const call=(method,params={})=>new Promise((resolve,reject)=>{let k=++id;pending.set(k,{resolve,reject});ws.send(JSON.stringify({id:k,method,params}));});
  const event=method=>new Promise(r=>listeners.set(method,r));
  const evaluate=async expression=>{
    const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  await call('Page.enable'); await call('Runtime.enable');
  await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  for(const width of [1363,768,375]){
    await call('Emulation.setDeviceMetricsOverride',{width,height:936,deviceScaleFactor:1,mobile:false});
    const loaded=event('Page.loadEventFired');
    await call('Page.navigate',{url:origin+'/?lang=en'}); await loaded;
    await evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
    const sizes=()=>evaluate(`JSON.stringify({vp:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,lang:document.documentElement.lang})`).then(JSON.parse);
    const checkSize=async lang=>{const s=await sizes();console.log(width,lang,JSON.stringify(s));assert.equal(s.vp,width);if(s.doc>width||s.body>width) console.log('Overflow boxes',await evaluate(`JSON.stringify([...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,id:e.id,cls:String(e.className),r:e.getBoundingClientRect().right,w:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth})).filter(e=>e.r>innerWidth+1&&e.w>0).sort((a,b)=>b.r-a.r).slice(0,20))`));assert(s.doc<=width&&s.body<=width,'horizontal overflow '+JSON.stringify(s));assert.equal(s.lang,lang);};
    await checkSize('en');
    await evaluate("document.querySelector(\"nav a[href='#inquiry']\").click()");
    await evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
    const info=JSON.parse(await evaluate(`JSON.stringify((()=>{
      const h=document.querySelector('input[name="_honey"]'),r=h.getBoundingClientRect(),contact=document.querySelector('#inquiry').getBoundingClientRect(),head=document.querySelector('.site-header').getBoundingClientRect();
      return {honey:{width:r.width,height:r.height,tab:h.tabIndex,hidden:h.getAttribute('aria-hidden'),present:new FormData(h.form).has('_honey')},contactTop:contact.top,headerBottom:head.bottom,links:document.querySelectorAll('.project-evidence a').length,cards:document.querySelectorAll('.project-card').length,formAction:h.form.getAttribute('action'),method:h.form.method,formInvalid:!h.form.checkValidity(),title:document.title,allEvidenceHttps:[...document.querySelectorAll('.project-evidence a')].every(a=>a.href.startsWith('https://github.com/sakshianil/')),calendly:!!document.querySelector('a[href="https://calendly.com/sakshibharti/30min"]')};
    })())`));
    console.log(width,'contact & evidence',JSON.stringify(info));
    assert.deepEqual(info.honey,{width:1,height:1,tab:-1,hidden:'true',present:true});
    assert(info.contactTop>=Math.max(0,info.headerBottom)-1,'contact clipped');
    assert.equal(info.links,13);assert.equal(info.cards,6);assert(info.allEvidenceHttps&&info.calendly);
    assert.equal(info.formAction,'https://formsubmit.co/sbbinfo90@gmail.com');assert.equal(info.method,'post');assert(info.formInvalid);
    assert(info.title.includes('Dr. Sakshi Bharti'));
    await evaluate("document.querySelector('button[data-set-lang=de]').click()");
    await checkSize('de');
    assert.equal(await evaluate("document.querySelector('.project-evidence a').textContent"),'Quellcode');
    assert.equal(await evaluate("document.querySelector('input[name=name]').placeholder"),'Ihr Name');
    assert((await evaluate("document.querySelector('.localized-link').href")).endsWith('cv-de.pdf'));
    await evaluate("document.querySelector('button[data-set-lang=en]').click()");
    await checkSize('en');
    assert.equal(await evaluate("document.querySelector('.project-evidence a').textContent"),'Source code');
    assert.equal(await evaluate("document.querySelector('input[name=name]').placeholder"),'Your name');
    assert((await evaluate("document.querySelector('.localized-link').href")).endsWith('cv-en.pdf'));
  }
  assert.deepEqual(errors,[],'Uncaught page exceptions');
  console.log('PASS: 3 real Chrome viewports, bilingual layout and links, honeypot, contact scroll guard, form contract. External scripts and form actions blocked during test.');
} finally {
  ws?.close(); chrome.kill(); server.close();
  await new Promise(r=>{if(chrome.exitCode!==null||chrome.signalCode!==null)r();else chrome.once('exit',r);});
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(e=>console.warn('Temporary browser profile cleanup:',e.code));
}
