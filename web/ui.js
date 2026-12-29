'use strict';
const el = id => document.getElementById(id);
const labels = {init:'Project initialized',save:'Handoff saved',start:'Next session restored',find:'Note found in history'};
const token = location.hash.slice(1) || sessionStorage.getItem('session');
if (token) sessionStorage.setItem('session',token);
history.replaceState(null,'','/');
const catalog = new Map();
const inputs = [];
let current, busy=false, sample=true, selected=[], rules;
const chosen = () => inputs.filter(i=>i.checked).map(i=>i.value);
const selectedOnly = () => el('filter').getAttribute('aria-pressed')==='true';
const count = (n,noun) => n+' '+noun+(n===1?'':'s');
const namesOf = ids => ids.slice(0,3).map(id=>catalog.get(id).name).join(', ')+(ids.length>3?' +'+(ids.length-3):'');
const invalidNote = text => !text.trim() || /[\x00-\x1f\x7f-\x9f]/.test(text);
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
function addAgent(agent) {
  const {id,name,dir}=agent;
  catalog.set(id,agent);
  const card=el('card').content.firstElementChild.cloneNode(true);
  const input=card.querySelector('input');
  input.value=id;
  input.checked=['codex','claude-code'].includes(id) && current[id]!=='different';
  input.onchange=()=>{message();update();};
  card.title=name+' · ~/'+dir+'/devmemory';
  card.querySelector('.name span').textContent=name;
  const icon=card.querySelector('.app-icon');
  if (el('logo-'+id)) {
    icon.classList.add(id);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use=document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href','#logo-'+id);
    svg.appendChild(use);
    icon.appendChild(svg);
  } else {
    icon.textContent=name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
    icon.classList.add('initials');
  }
  el('targets').appendChild(card);
  inputs.push(input);
}
const normalize = text => text.toLowerCase().replace(/[\s._-]+/g,'');
function filterCards(reset=false) {
  const search=normalize(el('search').value);
  let visible=0;
  for (const input of inputs) {
    const {id,name}=catalog.get(input.value);
    const matches=normalize(id).includes(search)||normalize(name).includes(search);
    input.parentElement.hidden=!matches || (selectedOnly() && !input.checked);
    if (!input.parentElement.hidden) visible++;
  }
  if (reset) el('list').scrollTop=0;
  el('empty').hidden=visible>0;
  el('matches').textContent=count(visible,'agent')+' shown';
}
function update() {
  if (!current) return;
  const selection=chosen();
  const ready=selection.length && selection.every(id=>current[id]==='installed');
  const mismatch=selection.some(id=>current[id]==='different');
  const upgrade=selection.some(id=>current[id]==='upgrade');
  const folders=new Set(selection.map(id=>catalog.get(id).dir));
  if (!selection.length) el('filter').setAttribute('aria-pressed','false');
  el('filter').textContent=selectedOnly()?'Show all':selection.length+' selected';
  el('filter').title=selectedOnly()?'Show all agents':'Show selection · '+namesOf(selection);
  el('clear').disabled=el('filter').disabled=busy||!selection.length;
  for(const input of inputs) {
    const state=current[input.value], label=input.parentElement.querySelector('.installed');
    const shared=catalog.get(input.value).dir==='.agents/skills';
    label.textContent=state==='installed'?(shared?'Shared copy':'Installed'):state==='different'?'Check version':state==='upgrade'?'Update available':'';
  }
  el('search').disabled=el('targets').disabled=el('back').disabled=busy;
  el('install').disabled=busy||!selection.length||mismatch;
  el('trial').disabled=busy||!selection.length;
  el('again').disabled=el('done').disabled=el('stopBtn').disabled=el('note').disabled=busy;
  el('install').querySelector('span').textContent=ready?'Run memory check':upgrade?'Update & test':'Install & test';
  el('installHelp').textContent=!selection.length?'Select at least one agent to continue.':
    mismatch?'A different copy exists. Review it before updating with the terminal command in the guide.':
    upgrade?'Replace the original v1.0 skill in the selected folders. Project notes stay intact.':
    namesOf(selection)+' · '+count(folders.size,'skill folder')+(folders.size<selection.length?' (shared)':'');
  filterCards();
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
function promptFor(id) {
  const action=rules==='agents,claude' && ['codex','claude-code'].includes(id)?'init':'init --rules '+rules;
  if (id==='codex') return '$devmemory '+action;
  if (id==='claude-code') return '/devmemory '+action;
  return 'Use the devmemory skill to run '+action+' in this project.';
}
function showPrompt() {
  el('copyPrompt').querySelector('code').textContent=promptFor(el('client').value);
}
el('client').onchange=showPrompt;
el('copyPrompt').onclick=async()=>{
  const label=promptFor(el('client').value);
  try {
    await navigator.clipboard.writeText(label);
    el('copyPrompt').querySelector('code').textContent='Copied';
    setTimeout(showPrompt,1300);
  } catch {message('Copy this prompt manually — '+label);}
};
function render(data) {
  sample=data.mode==='sample';
  rules=data.rules;
  el('next').hidden=sample;
  el('done').firstChild.nodeValue=sample?'Choose agents':'Finish';
  el('mode').textContent=sample?'Sample project':'Installed skill';
  el('count').textContent=data.checks.length+' / 4 passed';
  el('reviewInfo').textContent=sample?
    'The bundled skill passed in a temporary project. Try your own note before installing.':
    'Checked '+count(data.copies,'skill folder')+' for '+count(selected.length,'agent')+'. Try a new note or copy a prompt for your project.';
  el('report').replaceChildren();
  for (const key of data.checks) {
    const li=document.createElement('li');
    li.innerHTML='<svg aria-hidden="true"><use href="#check"/></svg><span></span><code></code>';
    li.querySelector('span').textContent=labels[key];
    li.querySelector('code').textContent=key;
    el('report').appendChild(li);
  }
  el('reader').textContent=sample?'SAMPLE  /  NEW SESSION':namesOf(selected);
  el('saved').textContent=data.note;
  if (!sample) {
    const last=el('client').value;
    el('client').replaceChildren(...selected.map(id=>new Option(catalog.get(id).name,id)));
    if (selected.includes(last)) el('client').value=last;
    showPrompt();
  }
  stage(true);
  el('progress').textContent='All four checks passed.';
}
async function execute(action) {
  if (busy || !chosen().length) return;
  message();
  const note=el('note').value.trim();
  if (invalidNote(note)) return message('Write a short note on one line.');
  busy=true; selected=chosen(); update();
  const source=el('pick').hidden?el('again'):action==='sample'?el('trial'):el('install');
  const original=source.innerHTML;
  function progress(text){source.textContent=text;el('progress').textContent=text;}
  try {
    if (action==='install' && selected.some(id=>current[id]!=='installed')) {
      const update=selected.some(id=>current[id]==='upgrade');
      progress(update?'Updating…':'Installing…');
      current=await request('install',{agents:selected,update});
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
  const verified=!el('review').hidden && !sample;
  el('workspace').hidden=el('stopBtn').hidden=true;
  el('complete').hidden=false;
  el('connection').textContent='Offline';el('connection').classList.add('off');
  el('farewell').textContent=verified?
    'Open your project in '+catalog.get(el('client').value).name+' and send this prompt. '+promptFor(el('client').value):
    'The local server has stopped. You can close this tab.';
}
function choose(){
  const note=el('note');
  if (invalidNote(note.value)) note.value=note.defaultValue;
  message();stage(false);update();
}
el('search').oninput=()=>{el('filter').setAttribute('aria-pressed','false');update();filterCards(true);};
el('filter').onclick=()=>{
  el('search').value='';
  el('filter').setAttribute('aria-pressed',String(!selectedOnly()));
  update();filterCards(true);
};
el('clear').onclick=()=>{inputs.forEach(input=>input.checked=false);message();update();filterCards(true);};
el('back').onclick=choose;
el('install').onclick=()=>execute('install');
el('trial').onclick=()=>execute('sample');
el('tryForm').onsubmit=e=>{e.preventDefault();execute(sample?'sample':'installed');};
el('done').onclick=()=>sample?choose():finish();
el('stopBtn').onclick=finish;
Promise.all([request('agents'),request('status')]).then(([agents,state])=>{
  current=state;
  el('search').placeholder='Search '+agents.length+' agents';
  agents.forEach(addAgent);
  update();
}).catch(e=>{message(e.message);el('connection').textContent='Disconnected';el('connection').classList.add('off');});
