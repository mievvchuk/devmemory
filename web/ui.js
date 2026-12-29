'use strict';
const el = id => document.getElementById(id);
const inputs = Array.from(document.querySelectorAll('input[type="checkbox"]'));
const names = {codex:'Codex','claude-code':'Claude Code'};
const prompts = {codex:'$devmemory init','claude-code':'/devmemory init'};
const labels = {init:'Project initialized',save:'Handoff saved',start:'Next session restored',find:'Note found in history'};
const token = location.hash.slice(1) || sessionStorage.getItem('session');
if (token) sessionStorage.setItem('session',token);
history.replaceState(null,'','/');
let current, busy=false, sample=true, selected=[];
const chosen = () => inputs.filter(i=>i.checked).map(i=>i.value);
async function request(path, body) {
  const res = await fetch('/api/'+path, {
    method:body?'POST':'GET', headers:{'X-DevMemory':token || '', 'Content-Type':'application/json'},
    body:body ? JSON.stringify(body) : undefined
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error);
  return result;
}
function message(text='') {
  el('error').textContent=text;
  el('error').hidden=!text;
}
function update() {
  if (!current) return;
  const selection=chosen();
  const ready=selection.every(id=>current[id]==='installed');
  const mismatch=selection.some(id=>current[id]==='different');
  inputs.forEach(input=>{
    const state=current[input.value];
    input.parentElement.querySelector('.installed').textContent=state==='installed'?'Installed':state==='different'?'Check version':'';
  });
  el('targets').disabled=busy;
  el('back').disabled=busy;
  el('install').disabled=busy||!selection.length||mismatch;
  el('trial').disabled=busy||!selection.length;
  el('again').disabled=el('done').disabled=el('stopBtn').disabled=el('note').disabled=busy;
  el('install').querySelector('span').textContent=!selection.length?'Install & test':ready?'Run memory check':'Install & test';
  el('installHelp').textContent=!selection.length?'Select at least one agent to continue.':
    mismatch?'A different copy exists. Review it before updating with the terminal command in the guide.':
    ready?'The selected copies match this release. You can test them now.':
    'Uses the Skills CLI to install in your user profile.';
}
function stage(test) {
  el('pick').hidden=el('art').hidden=test;
  el('review').hidden=el('results').hidden=!test;
  el('back').className='step '+(test?'past':'current');
  el('second').className='step '+(test?'current':'');
  el('back').setAttribute('aria-current',test?'false':'step');
  el('second').setAttribute('aria-current',test?'step':'false');
  el('back').querySelector('span').textContent=test?'✓':'1';
  el('back').title=test?'Choose different agents':'';
  window.scrollTo(0,0);
}
function showCommands() {
  el('commands').replaceChildren();
  for(const id of selected){
    const btn=document.createElement('button');
    const label=prompts[id];
    btn.title='Copy '+names[id]+' prompt';
    btn.innerHTML='<span></span><svg aria-hidden="true"><use href="#copy"/></svg>';
    const output=btn.querySelector('span');
    output.textContent=label;
    btn.onclick=async()=>{
      try {await navigator.clipboard.writeText(label); output.textContent='Copied';setTimeout(()=>output.textContent=label,1500);}
      catch {message('Copy this prompt manually — '+label);}
    };
    el('commands').appendChild(btn);
  }
}
function render(data) {
  sample=data.mode==='sample';
  el('next').hidden=sample;
  el('done').firstChild.nodeValue=sample?'Choose agents':'Finish';
  el('mode').textContent=sample?'Sample project':'Installed skill';
  el('count').textContent=data.checks.length+' / 4 passed';
  const from=names[selected[0]], to=names[selected.at(-1)];
  el('reviewInfo').textContent=sample?
    'The bundled skill passed in a temporary project. Try your own note before installing.':
    'Your installed skill passed in a temporary project. Try a different note or open a new session in your project.';
  el('report').replaceChildren();
  for (const key of data.checks) {
    const li=document.createElement('li');
    li.innerHTML='<svg aria-hidden="true"><use href="#check"/></svg><span></span><code></code>';
    li.querySelector('span').textContent=labels[key];
    li.querySelector('code').textContent=key;
    el('report').appendChild(li);
  }
  el('reader').textContent=sample?'SAMPLE  /  NEW SESSION':from+'  →  '+(from===to?'new session':to);
  el('saved').textContent=data.note;
  if (!sample) showCommands();
  stage(true);
  el('progress').textContent='All four checks passed.';
}
async function execute(action) {
  if (busy || !chosen().length) return;
  message();
  const note=el('note').value.trim();
  if (!note || /[\x00-\x1f\x7f-\x9f]/.test(note)) return message('Write a short note on one line.');
  busy=true; selected=chosen(); update();
  const source=el('pick').hidden?el('again'):action==='sample'?el('trial'):el('install');
  const original=source.innerHTML;
  function progress(text){source.textContent=text;el('progress').textContent=text;}
  try {
    if (action==='install' && selected.some(id=>current[id]!=='installed')) {
      progress('Installing…');
      current=await request('install',{agents:selected});
    }
    progress('Testing…');
    render(await request('test',{agents:selected,mode:action==='sample'?'sample':'installed',note}));
  } catch(e) {
    message(e.message);
    try {current=await request('status');} catch {}
  } finally {
    busy=false;source.innerHTML=original;update();
  }
}
async function finish() {
  if (busy) return;
  try {await request('close',{});} catch(e){message(e.message);return;}
  sessionStorage.removeItem('session');
  el('workspace').hidden=el('stopBtn').hidden=true;
  el('complete').hidden=false;
  el('connection').textContent='Offline';el('connection').classList.add('off');
  const installed=Object.keys(current||{}).filter(id=>current[id]==='installed');
  el('farewell').textContent=installed.length?
    'Open your project in a new agent session. Start with '+installed.map(id=>prompts[id]+' in '+names[id]).join(' or ')+'.':
    'The local server has stopped. You can close this tab.';
}
inputs.forEach(input=>input.onchange=()=>{message();update();});
function choose(){
  const note=el('note');
  if (!note.value.trim() || /[\x00-\x1f\x7f-\x9f]/.test(note.value)) note.value=note.defaultValue;
  message();stage(false);update();
}
el('back').onclick=choose;
el('install').onclick=()=>execute('install');
el('trial').onclick=()=>execute('sample');
el('tryForm').onsubmit=e=>{e.preventDefault();execute(sample?'sample':'installed');};
el('done').onclick=()=>sample?choose():finish();
el('stopBtn').onclick=finish;
request('status').then(state=>{
  current=state;
  inputs.forEach(input=>input.checked=state[input.value]!=='different');
  update();
}).catch(e=>{message(e.message);el('connection').textContent='Disconnected';el('connection').classList.add('off');});
