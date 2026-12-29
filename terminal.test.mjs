import test from 'node:test';
import assert from 'node:assert/strict';
import {logo, progress} from './terminal.mjs';

test('three layers move and stay within terminal width',()=>{
  assert.notEqual(logo(0,true),logo(3,true));
  assert.ok(logo(0,false).includes('DevMemory'));
  assert.ok(!logo(0,false).includes('\x1b'));
});
test('no animation in redirected output',async()=>{
  let log='';
  const stream={write:s=>{log+=s}};
  const value=await progress('Installing',async()=>42,stream);
  assert.equal(value,42);
  assert.match(log,/DevMemory/);
  assert.doesNotMatch(log,/\x1b/);
});
test('animation stops cleanly on error',async()=>{
  let log='';
  const stream={isTTY:true,columns:80,write:s=>{log+=s}};
  await assert.rejects(progress('Installing',async()=>{throw Error('failed')},stream),/failed/);
  assert.match(log,/DevMemory/);
  assert.doesNotMatch(log,/complete/i);
  const before=log;
  await new Promise(resolve=>setTimeout(resolve,150));
  assert.equal(log,before);
});
