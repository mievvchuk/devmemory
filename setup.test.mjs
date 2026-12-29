import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const setup = new URL('./setup.mjs', import.meta.url);
async function fixture(t) {
  assert.ok(existsSync(setup), 'the installer must have a local entry point');
  const {startServer} = await import(setup);
  const home = mkdtempSync(join(tmpdir(), 'dm-test-home-'));
  const server = await startServer({home});
  const url = new URL(server.url);
  const token = url.hash.slice(1);
  const request = (path, body, headers={}) => fetch(url.origin + path, {
    method: body ? 'POST' : 'GET',
    headers: {'Content-Type':'application/json','X-DevMemory':token, Origin:url.origin, ...headers},
    body: body ? JSON.stringify(body) : undefined,
  });
  t.after(() => {server.close(); rmSync(home,{recursive:true,force:true});});
  return {request, home, url};
}

test('private setup rejects missing sessions, cross-origin writes and unknown targets',async t=>{
  const {request,url} = await fixture(t);
  assert.equal(url.hostname,'127.0.0.1');
  assert.ok(url.hash.length>30);
  assert.equal((await request('/api/status',null,{'X-DevMemory':''})).status,403);
  assert.equal((await request('/api/install',{agents:['codex']},{Origin:'https://example.com'})).status,403);
  for (const agents of [[],['other'],['codex','codex'],null,'codex']) {
    assert.equal((await request('/api/install',{agents})).status,400);
  }
  assert.equal((await request('/api/test',{agents:['codex'],note:'A'.repeat(201)})).status,400);
  assert.equal((await request('/.git/config')).status,404);
  assert.equal((await request('/')).status,200);
});

test('sandbox tests a real handoff without touching a home or an existing project',async t=>{
  const {request,home} = await fixture(t);
  const note='Preserve the import order & add a fixture.';
  const res = await request('/api/test',{agents:['codex','claude-code'],note});
  const data=await res.json();
  assert.equal(res.status,200, JSON.stringify(data));
  assert.equal(data.note,note);
  assert.equal(data.mode,'sample');
  assert.deepEqual(data.checks,['init','save','start','find']);
  assert.equal(existsSync(join(home,'.agents')),false);
  assert.equal(existsSync(join(home,'.claude')),false);
  assert.equal((await request('/api/status')).status,200);
});

test('installer preserves an existing different skill', async t=>{
  const {request,home} = await fixture(t);
  const folder=join(home,'.agents/skills/devmemory');
  mkdirSync(folder,{recursive:true});
  writeFileSync(join(folder,'SKILL.md'),'My custom copy');
  const out=await request('/api/install',{agents:['codex']});
  assert.equal(out.status,409);
  assert.equal(readFileSync(join(folder,'SKILL.md'),'utf8'),'My custom copy');
});

test('installed mode does not quietly fall back to an uninstalled client', async t=>{
  const {request} = await fixture(t);
  const res=await request('/api/test',{agents:['claude-code'],mode:'installed',note:'Continue here'});
  assert.equal(res.status,409);
});

test('checks installed copies and detects modified agent metadata', async t=>{
  const {request,home} = await fixture(t);
  const agents=['codex','claude-code'];
  for(const prefix of ['.agents','.claude']){
    cpSync(new URL('./skills/devmemory',import.meta.url),join(home,prefix,'skills/devmemory'),{recursive:true});
  }
  const result=await request('/api/test',{agents,mode:'installed',note:'Перевірити оплату.'});
  assert.equal(result.status,200);
  assert.equal((await result.json()).note,'Перевірити оплату.');
  writeFileSync(join(home,'.agents/skills/devmemory/agents/openai.yaml'),'custom');
  const status=await (await request('/api/status')).json();
  assert.deepEqual(status,{codex:'different','claude-code':'installed'});
  assert.equal((await request('/api/install',{agents})).status,409);
});
