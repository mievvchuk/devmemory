#!/usr/bin/env node
import {canAnimate,progress} from './terminal.mjs';
import {createServer} from 'node:http';
import {execFile, spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash, randomBytes} from 'node:crypto';
import {existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {dirname, join} from 'node:path';

const exec = promisify(execFile);
const here = import.meta.dirname;
const source = join(here, 'skills/devmemory');
const cli = 'scripts/devmemory.mjs';
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/ui.css', ['ui.css', 'text/css']],
  ['/ui.js', ['ui.js', 'text/javascript']],
  ['/layers.svg', ['layers.svg', 'image/svg+xml']],
  ['/icon.svg', ['icon.svg', 'image/svg+xml']],
  ['/manrope.woff2', ['manrope.woff2', 'font/woff2']],
]);
const error = (status, message) => Object.assign(new Error(message), {status});
// Snapshot of getSupportedAgents() from the pinned Skills CLI. Only named global
// targets are accepted. Browser input never provides directories or commands.
const registry = JSON.parse(readFileSync(join(here,'web/agents.json'),'utf8'));
const catalog = registry.agents.map(agent => agent.id === 'hermes-agent' && process.platform === 'win32'
  ? {...agent, dir:'AppData/Local/hermes/skills'} : agent);
const agents = new Map(catalog.map(agent=>[agent.id,agent]));
const place = (home,id) => join(home, agents.get(id).dir, 'devmemory');
const files = ['SKILL.md','agents/openai.yaml',cli];
const originalRelease = 'a9375559010ca3185cb8feeccfecffc4d90140e00ade493f7165ec4abbefb9fe';
function fingerprint(dir) {
  const hash = createHash('sha256');
  for (const file of files) {
    const stat=lstatSync(join(dir,file));
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 256*1024) return null;
    hash.update(readFileSync(join(dir,file),'utf8').replaceAll('\r\n','\n')).update('\0');
  }
  return hash.digest('hex');
}
const release = fingerprint(source);
function inspect(dir) {
  try {
    const root = lstatSync(dir,{throwIfNoEntry:false});
    if (!root) return 'available';
    if (!root.isDirectory()) return 'different';
    for (const part of ['scripts','agents']) {
      if (!lstatSync(join(dir,part)).isDirectory()) return 'different';
    }
    const digest = fingerprint(dir);
    if (digest && digest === release) return 'installed';
    // Offer upgrades only for pristine 1.0.0 copies, never a modified folder.
    if (digest === originalRelease && readdirSync(dir).length === 3 &&
        ['agents','scripts'].every(name => readdirSync(join(dir,name)).length === 1)) return 'upgrade';
    return 'different';
  } catch { return 'different'; }
}
function status(home) {
  const result = {}, cache = new Map();
  for (const {id} of catalog) {
    const dir=place(home,id);
    if (!cache.has(dir)) cache.set(dir,inspect(dir));
    result[id]=cache.get(dir);
  }
  return result;
}

function validated(body) {
  const ids = body?.agents;
  if (!Array.isArray(ids) || !ids.length || ids.length > agents.size ||
      new Set(ids).size !== ids.length || !ids.every(id=>agents.has(id))) {
    throw error(400,'Choose one or more agents from the catalog.');
  }
  return ids;
}

async function install(home, ids, update) {
  const state = status(home);
  if (ids.some(id => state[id] === 'different')) {
    throw error(409,'A different DevMemory installation exists. Back it up and review the update in the terminal.');
  }
  if (ids.some(id => state[id] === 'upgrade') && update !== true) {
    throw error(409,'Choose Update & test to replace the original 1.0.0 skill files.');
  }
  const needed = ids.filter(id=>state[id] !== 'installed');
  if (!needed.length) return state;
  try { import.meta.resolve('skills'); }
  catch { throw error(503,'Run npm ci --ignore-scripts in the extracted DevMemory folder, then restart setup.'); }
  const env = {...process.env, HOME:home, USERPROFILE:home, CLAUDE_CONFIG_DIR:join(home,'.claude'),
    CODEX_HOME:join(home,'.codex'), OPENCLAW_STATE_DIR:dirname(dirname(place(home,'openclaw'))),
    HERMES_HOME:dirname(dirname(place(home,'hermes-agent'))), DISABLE_TELEMETRY:'1'};
  try {
    await exec(process.execPath,[join(here,'install-skill.mjs'),...needed],
      {cwd:here,env,timeout:120000,windowsHide:true});
  } catch {
    throw error(503,'Skills could not finish. Check the target folders and the installed dependencies.');
  }
  const current = status(home);
  if (ids.some(id=>current[id] !== 'installed')) throw error(409, 'The skill files could not be verified. Check the installation paths in the guide.');
  return current;
}

async function checkMemory(home, ids, mode, note) {
  if (typeof note !== 'string' || !note.trim() || note.length > 200 || /[\x00-\x1f\x7f-\x9f]/.test(note)) {
    throw error(400,'Enter a single line of up to 200 characters.');
  }
  note = note.trim();
  if (!['sample','installed'].includes(mode)) throw error(400,'Invalid test mode.');
  const state = mode === 'installed' ? status(home) : null;
  if (state && ids.some(id => state[id] !== 'installed')) {
    throw error(409, 'The selected copies must match this release. Install them or run a sample.');
  }
  const paths = [...new Set(ids.map(id => join(state ? place(home,id) : source, cli)))];
  const rules = ['agents'];
  if (ids.includes('claude-code')) rules.push('claude');
  if (ids.includes('gemini-cli')) rules.push('gemini');
  const root = mkdtempSync(join(tmpdir(),'devmemory-check-'));
  const env = {...process.env, GIT_CEILING_DIRECTORIES:dirname(root)};
  for (const key of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_COMMON_DIR','NODE_OPTIONS']) delete env[key];
  const invoke = async (path,...args) => (await exec(process.execPath, [path,...args],
    {cwd:root,env,timeout:20000,windowsHide:true})).stdout;
  try {
    await invoke(paths[0],'init','--rules',rules.join(','));
    for(const rule of ['agents','claude','gemini']){
      if (existsSync(join(root,rule.toUpperCase()+'.md')) !== rules.includes(rule)) throw Error();
    }
    await invoke(paths[0],'save','Saved a project decision','Local memory test',note,'src/checkout.ts');
    const entry = JSON.parse(readFileSync(join(root,'.devmemory/sessions.jsonl'),'utf8'));
    if (entry.next !== note) throw Error();
    // Multiple agents may read the same physical copy. Exercise each distinct
    // installation once, including selections between the first and last.
    for (const path of paths) {
      const brief = await invoke(path,'start');
      const found = await invoke(path,'find',note);
      if (!brief.includes(note) || !found.includes(note)) throw Error();
    }
    return {mode,note:entry.next,copies:paths.length,rules:rules.join(','),checks:['init','save','start','find']};
  } catch {
    throw error(500,'The memory test failed. Check Node.js and write access to your temporary folder.');
  } finally { rmSync(root,{recursive:true,force:true}); }
}

async function bodyOf(req) {
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 2048) throw error(413,'Request too large.');
  }
  try { return JSON.parse(body); } catch { throw error(400,'Expected JSON.'); }
}

export async function startServer({home=homedir(),animate=(_,work)=>work()}={}) {
  const token = randomBytes(24).toString('hex');
  let origin, idle, busy = false;
  const close = () => {clearTimeout(idle); server.close();};
  const touch = () => {clearTimeout(idle); idle = setTimeout(close,15*60*1000); idle.unref();};
  const server = createServer(async (req,res)=>{
    const reply = (code,obj) => {
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(obj));
    };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    try {
      if ('http://' + req.headers.host !== origin) throw error(403,'Invalid host.');
      if (req.method === 'GET' && assets.has(req.url)) {
        const [name,mime] = assets.get(req.url);
        const data = readFileSync(join(here,'web',name));
        res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'});
        return res.end(data);
      }
      if (!req.url.startsWith('/api/')) throw error(404,'Not found.');
      if (req.headers['x-devmemory'] !== token || (req.headers.origin && req.headers.origin !== origin)) {
        throw error(403,'Reopen the private setup link printed in your terminal.');
      }
      touch();
      if (req.method === 'GET' && req.url === '/api/agents') return reply(200,catalog);
      if (req.method === 'GET' && req.url === '/api/status') return reply(200, status(home));
      if (req.method !== 'POST' || req.headers.origin !== origin ||
          req.headers['content-type']?.split(';')[0] !== 'application/json') throw error(403,'Invalid request.');
      const body = await bodyOf(req);
      if (busy) throw error(409,'A setup task is already running.');
      if (req.url === '/api/close') {reply(200,{ok:true}); close(); return;}
      const ids = validated(body);
      busy = true;
      try {
        if (req.url === '/api/install') {
          const result=await animate('Installing with Skills',()=>install(home,ids,body.update));
          if (animate===progress) console.log('DevMemory installed.');
          return reply(200,result);
        }
        if (req.url === '/api/test') {
          const result=await animate('Checking project memory',()=>checkMemory(home,ids,body.mode ?? 'sample',body.note));
          if (animate===progress) console.log('Verified · 4/4 checks passed.');
          return reply(200,result);
        }
        throw error(404,'Not found.');
      } finally { busy = false; }
    } catch (err) {
      reply(err.status || 500, {error:err.status ? err.message : 'Setup could not complete the operation.'});
    }
  });
  server.requestTimeout = 15000;
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
  origin = 'http://127.0.0.1:'+server.address().port;
  touch();
  return {url:origin+'/#'+token,close};
}

async function main(argv) {
  const args=argv.filter(arg=>arg!=='--no-animation');
  const animate=progress;
  if(args[0]==='--install') {
    const update=args.includes('--update');
    const ids=validated({agents:args.slice(1).filter(arg=>arg!=='--update')});
    console.log('Agents · '+ids.map(id=>agents.get(id).name).join(', '));
    await animate('Installing with Skills',()=>install(homedir(),ids,update));
    console.log('DevMemory installed. Running a local handoff check.');
    const data=await animate('Checking project memory',()=>checkMemory(homedir(),ids,'installed','Resume this project.'));
    console.log('Verified · 4/4 checks passed. Open your project and ask the devmemory skill to run init --rules '+data.rules);
    return;
  }
  if(args.includes('--help') || args.some(arg=>arg!=='--no-open')) {
    console.log([
      'DevMemory • Choose agents in your browser',
      '  npx mievvchuk/devmemory',
      '  --no-open       Print the private link without opening a browser',
      '  --no-animation  Use plain terminal output',
      '',
      'Terminal-only installation',
      '  npx mievvchuk/devmemory --install codex claude-code [--update]'
    ].join('\n'));
    if(!args.includes('--help')) process.exitCode=1;
    return;
  }
  if (canAnimate()) await progress('Opening setup',()=>new Promise(done=>setTimeout(done,850)));
  const {url} = await startServer({animate});
  console.log('DevMemory • Open this private setup link on this computer\n\n  ' + url + '\n\nPress Ctrl+C to stop. Setup closes after 15 minutes of inactivity.');
  if (!args.includes('--no-open')) {
    const [app,...params] = process.platform === 'win32' ? ['rundll32.exe','url.dll,FileProtocolHandler',url]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open',url];
    spawn(app,params,{detached:true,stdio:'ignore'}).on('error',()=>console.log('Open the link above in your browser.')).unref();
  }
}
if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  try { await main(process.argv.slice(2)); }
  catch(err) { console.error('DevMemory • '+err.message); process.exitCode=1; }
}
