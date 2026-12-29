#!/usr/bin/env node
import {createServer} from 'node:http';
import {execFile, spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {randomBytes} from 'node:crypto';
import {existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {dirname, join} from 'node:path';

const exec = promisify(execFile);
const here = import.meta.dirname;
const source = join(here, 'skills/devmemory');
const cli = 'scripts/devmemory.mjs';
const agents = ['codex', 'claude-code'];
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/ui.css', ['ui.css', 'text/css']],
  ['/ui.js', ['ui.js', 'text/javascript']],
  ['/layers.svg', ['layers.svg', 'image/svg+xml']],
  ['/icon.svg', ['icon.svg', 'image/svg+xml']],
  ['/manrope.woff2', ['manrope.woff2', 'font/woff2']],
]);
const error = (status, message) => Object.assign(new Error(message), {status});
const places = home => ({
  codex: join(home, '.agents/skills/devmemory'),
  'claude-code': join(home, '.claude/skills/devmemory'),
});
function status(home) {
  const result = {};
  for (const [id,dir] of Object.entries(places(home))) {
    try {
      if (!lstatSync(dir,{throwIfNoEntry:false})) result[id] = 'available';
      else {
        const same = ['SKILL.md','agents/openai.yaml',cli].every(path =>
          readFileSync(join(dir,path)).equals(readFileSync(join(source,path))));
        result[id] = same ? 'installed' : 'different';
      }
    } catch { result[id] = 'different'; }
  }
  return result;
}

function validated(body) {
  const ids = body?.agents;
  if (!Array.isArray(ids) || !ids.length || ids.length > 2 ||
      new Set(ids).size !== ids.length || !ids.every(id=>agents.includes(id))) {
    throw error(400,'Choose Codex, Claude Code, or both.');
  }
  return ids;
}

async function install(home, ids) {
  const state = status(home);
  if (ids.some(id => state[id] === 'different')) {
    throw error(409,'A different DevMemory installation exists. Back it up and review the update in the terminal.');
  }
  const needed = ids.filter(id=>state[id] === 'available');
  if (!needed.length) return state;
  const args = ['--yes','skills@1.13.1','add','./skills/devmemory','-g',
    ...needed.flatMap(id=>['-a',id]),'--skill','devmemory','--copy','--no-telemetry','--no-config','-y'];
  // Prefer the npx distribution paired with the running Node executable, including Windows.
  const native = join(dirname(process.execPath), process.platform === 'win32' ? '' : '../lib', 'node_modules/npm/bin/npx-cli.js');
  const useNode = existsSync(native);
  const env = {...process.env, HOME:home, USERPROFILE:home, CLAUDE_CONFIG_DIR:join(home,'.claude'),
    CODEX_HOME:join(home,'.codex'), DISABLE_TELEMETRY:'1'};
  try {
    await exec(useNode ? process.execPath : 'npx', useNode ? [native,...args] : args,
      {cwd:here,env,timeout:120000,windowsHide:true});
  } catch (e) {
    if (e.code === 'ENOENT') throw error(503, 'npx was not found. Install Node.js with npm and restart setup.');
    throw error(503, 'Skills CLI could not finish. Check npm access and folder permissions, then retry or use the terminal command.');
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
  if (mode === 'installed' && ids.some(id => status(home)[id] !== 'installed')) {
    throw error(409, 'The selected copies must match this release. Install them or run a sample.');
  }
  const paths = ids.map(id => join(mode === 'installed' ? places(home)[id] : source, cli));
  const root = mkdtempSync(join(tmpdir(),'devmemory-check-'));
  const env = {...process.env, GIT_CEILING_DIRECTORIES:dirname(root)};
  for (const key of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_COMMON_DIR','NODE_OPTIONS']) delete env[key];
  const invoke = async (path,...args) => (await exec(process.execPath, [path,...args],
    {cwd:root,env,timeout:20000,windowsHide:true})).stdout;
  try {
    await invoke(paths[0],'init');
    if (!existsSync(join(root,'AGENTS.md')) || !existsSync(join(root,'CLAUDE.md'))) throw Error();
    await invoke(paths[0],'save','Saved a project decision','Local memory test',note,'src/checkout.ts');
    const brief = await invoke(paths.at(-1),'start');
    const found = await invoke(paths.at(-1),'find',note);
    const entry = JSON.parse(readFileSync(join(root,'.devmemory/sessions.jsonl'),'utf8'));
    if (entry.next !== note || !brief.includes(note) || !found.includes(note)) throw Error();
    return {mode, note:entry.next, checks:['init','save','start','find']};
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

export async function startServer({home=homedir()}={}) {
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
      if (req.method === 'GET' && req.url === '/api/status') return reply(200, status(home));
      if (req.method !== 'POST' || req.headers.origin !== origin ||
          req.headers['content-type']?.split(';')[0] !== 'application/json') throw error(403,'Invalid request.');
      const body = await bodyOf(req);
      if (busy) throw error(409,'A setup task is already running.');
      if (req.url === '/api/close') {reply(200,{ok:true}); close(); return;}
      const ids = validated(body);
      busy = true;
      try {
        if (req.url === '/api/install') return reply(200,await install(home,ids));
        if (req.url === '/api/test') return reply(200,await checkMemory(home,ids,body.mode ?? 'sample',body.note));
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

if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  const {url} = await startServer();
  console.log('DevMemory • Open this private setup link on this computer\n\n  ' + url + '\n\nPress Ctrl+C to stop. Setup closes after 15 minutes of inactivity.');
  if (!process.argv.includes('--no-open')) {
    const [app,...args] = process.platform === 'win32' ? ['rundll32.exe','url.dll,FileProtocolHandler',url]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open',url];
    spawn(app,args,{detached:true,stdio:'ignore'}).on('error',()=>console.log('Open the link above in your browser.')).unref();
  }
}
