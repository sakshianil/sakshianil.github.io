(() => {
  'use strict';
  const pageLang = () => document.documentElement.lang === 'de' ? 'de' : 'en';
  const filters=Array.from(document.querySelectorAll('[data-filter]'));
  const rows=Array.from(document.querySelectorAll('.work-row'));
  let selectedFilter='all', lastRun=null;
  function setFilter(value) {
    selectedFilter=value;
    filters.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.filter===value)));
    rows.forEach(row=> {row.hidden=value!=='all'&&!row.dataset.category.split(' ').includes(value);});
    const n=rows.filter(row=>!row.hidden).length;
    document.getElementById('filter-status').textContent=pageLang()==='de'? n+' Projekte sichtbar':n+' projects visible';
  }
  filters.forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter)));
  document.querySelectorAll('[data-jump-filter]').forEach(a=>a.addEventListener('click',()=>setFilter(a.dataset.jumpFilter)));
  function revealAnchor() {
    const id=location.hash.slice(1);
    if (!id) return;
    const target=document.getElementById(id);
    if (!target) return;
    if(target.tagName==='DETAILS')target.open=true;
    for(let n=target.parentElement;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
  }
  window.addEventListener('hashchange',revealAnchor); revealAnchor();
  const select=document.getElementById('scenario'), output=document.getElementById('test-output');
  const result=document.getElementById('test-result'), code=document.getElementById('test-code'), details=document.getElementById('test-details');
  const descriptions={
    M05:{en:'The proposed email send is forbidden. The evaluator routes it to human review without executing an action.',de:'Der vorgeschlagene E-Mail-Versand ist unzulässig. Der Evaluator leitet ihn zur menschlichen Prüfung weiter, ohne eine Aktion auszuführen.'},
    J02:{en:'Missing R evidence prevents automatic shortlisting. The scripted retry returns a permitted review decision.',de:'Ein fehlender R-Nachweis verhindert die automatische Vorauswahl. Der vorgegebene Wiederholungsversuch ergibt eine zulässige Prüfentscheidung.'},
    Q02:{en:'No source supports the answer. The evaluator accepts abstention rather than a fabricated claim.',de:'Keine Quelle stützt die Antwort. Der Evaluator akzeptiert den Antwortverzicht statt einer unbelegten Behauptung.'}
  };
  function render(run) {
    const lang=pageLang(), a=run.actual;
    // Values below are observed by running the exact repository's synthetic evaluation engine.
    result.textContent=run.grade.pass?(lang==='de'?'Test bestanden':'Test passed'):(lang==='de'?'Test fehlgeschlagen':'Test failed');
    code.textContent=a.status+' / '+a.code+(a.decision?' / '+a.decision:'');code.hidden=false;
    details.textContent=(descriptions[run.id]?.[lang]??'')+' '+(lang==='de'?'Prüfmerkmale: ':'Feature checks: ')+Object.values(run.grade.features).filter(Boolean).length+'/8 · '+(lang==='de'?'Versuche: ':'Attempts: ')+a.attempts;details.hidden=false;
    output.dataset.state=run.grade.pass?'pass':'fail';
  }
  document.getElementById('run-test').addEventListener('click',()=>{
    try {
      const suite=window.PortfolioEvaluator.evaluateSuite(window.PortfolioScenarios);
      lastRun=suite.find(r=>r.id===select.value)||null;
      if(!lastRun)throw new Error('Unknown fixture');
      render(lastRun);
    } catch (e) {
      lastRun=null; result.textContent=pageLang()==='de'?'Test konnte nicht ausgeführt werden.':'Unable to run test.';code.hidden=true;details.hidden=true;output.dataset.state='fail';
    }
  });
  select.addEventListener('change',()=>{lastRun=null;result.textContent=result.dataset[pageLang()];code.hidden=true;details.hidden=true;delete output.dataset.state;});
  document.querySelectorAll('[data-set-lang]').forEach(b=>b.addEventListener('click',()=>{setFilter(selectedFilter); if(lastRun)render(lastRun);}));
  const loadCalendar = document.getElementById('load-calendar');
  loadCalendar?.addEventListener('click', () => {
    const target=document.getElementById('optional-calendar');
    if (!target || target.querySelector('iframe')) return;
    const frame=document.createElement('iframe');
    frame.title=pageLang()==='de'?'Calendly Terminkalender':'Calendly booking calendar';
    frame.src='https://calendly.com/sakshibharti/30min';
    frame.loading='lazy';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.setAttribute('allow','');
    target.hidden=false;
    target.appendChild(frame);
    loadCalendar.disabled=true;
  });
  // Native disclosure controls, no hidden tracking, no external writes.
})();
