import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync,
  renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const cli = new URL('skills/devmemory/scripts/devmemory.mjs', import.meta.url);
process.env.DEVMEMORY_LANG = 'uk';

function fixture(t, gitProject = true) {
  const cwd = mkdtempSync(join(tmpdir(), 'devmemory тест '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const path = name => join(cwd, name);
  const put = (name, body) => writeFileSync(path(name), body);
  const read = name => readFileSync(path(name), 'utf8');
  copyFileSync(cli, path('devmemory.mjs'));
  const git = (...args) => execFileSync('git', args, {cwd, encoding:'utf8'});
  const input = (input, ...args) => spawnSync(process.execPath, ['devmemory.mjs', ...args], {cwd, encoding:'utf8', input});
  const call = (...args) => input('', ...args);
  const run = (...args) => {
    const result = call(...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const commit = () => {
    git('add', '--', 'модуль.ts');
    git('-c','user.name=Fixture','-c','user.email=dev@example.invalid','-c','commit.gpgsign=false',
      'commit','-qm','fixture','--only','--','модуль.ts');
  };
  if (gitProject) git('init','-q','-b','main');
  return { path, put, read, git, run, call, input, commit };
}

test('dry run is read-only, setup is idempotent, local notes ignored in Git', t => {
  const f = fixture(t);
  assert.match(f.run('init','--dry-run'), /AGENTS.md/);
  assert.equal(existsSync(f.path('AGENTS.md')),false);
  assert.equal(existsSync(f.path('.devmemory')),false);
  f.run('init');
  assert.match(f.read('CLAUDE.md'), /^@AGENTS.md$/m);
  assert.match(f.read('AGENTS.md'), /node devmemory.mjs start/);
  assert.match(f.run('start'), /main/);
  f.run('save', 'Тест', 'Є', 'Готово');
  assert.match(f.run('init'), /Уже налаштовано/);
  assert.match(f.run('start'), /Тест/);
  assert.doesNotMatch(f.git('status', '--porcelain', '-uall'), /\.devmemory/);
  assert.equal(f.git('diff','--cached','--name-only'),'');
});

test('existing instructions, line endings and prior import remain intact', t => {
  const f = fixture(t);
  f.put('AGENTS.md','Правила\r\n');
  f.put('CLAUDE.md','Мої інструкції\n@./AGENTS.md\n');
  f.run('init');
  assert.ok(f.read('AGENTS.md').startsWith('Правила\r\n'));
  assert.doesNotMatch(f.read('AGENTS.md'), /(?<!\r)\n/);
  assert.equal(f.read('CLAUDE.md'),'Мої інструкції\n@./AGENTS.md\n');
});

test('Codex override and pre-existing Claude file get only the shared instructions', t => {
  const f = fixture(t);
  f.put('AGENTS.md','Давні правила');
  f.put('AGENTS.override.md','Локальні правила');
  f.put('CLAUDE.md','Правила Claude');
  f.run('init');
  assert.equal(f.read('AGENTS.md'),'Давні правила');
  assert.match(f.read('AGENTS.override.md'), /^Локальні правила.*node devmemory.mjs start/s);
  assert.match(f.read('CLAUDE.md'), /^Правила Claude.*node devmemory.mjs start/s);
  assert.doesNotMatch(f.read('CLAUDE.md'), /@AGENTS/);
});

test('new session sees only latest note plus Git file names, not source contents', t => {
  const f = fixture(t);
  f.put('модуль.ts','old');
  f.commit();
  f.run('init');
  f.put('.devmemory/PROJECT.md','Карта API');
  f.put('.devmemory/DECISIONS.md','Імпорт без дублювання записів');
  f.run('save','Прадавня зміна','OK','Ще крок');
  f.run('save','Додано імпорт','Тести пройшли','Перевірити порожній CSV','src/main.ts');
  f.put('модуль.ts','hidden body');
  f.commit();
  f.put('local.txt','hidden local');
  const brief = f.run('start');
  for (const word of ['Карта API', 'HEAD змінився', 'модуль.ts', 'local.txt', 'Додано імпорт', 'src/main.ts']) {
    assert.ok(brief.includes(word), brief);
  }
  assert.doesNotMatch(brief, /Прадавня|hidden|дублювання/);
  assert.match(f.run('find','ПРАДАВНЯ'), /Прадавня/);
  assert.match(f.run('find','дубл'), /Імпорт/);
});

test('branch-specific history, shared project decisions', t => {
  const f = fixture(t);
  f.put('модуль.ts','initial');
  f.commit();
  f.run('init');
  f.run('save','Головна гілка','OK','Завершено');
  f.put('.devmemory/DECISIONS.md','Спільне рішення');
  f.git('switch','-qc','feat/demo');
  assert.doesNotMatch(f.run('start'), /Головна гілка/);
  assert.match(f.run('find','Спільне'), /рішення/);
  f.run('save','Нова функція','OK','Дописати тести');
  f.git('switch','-q','main');
  assert.match(f.run('start'), /Головна гілка/);
  assert.doesNotMatch(f.run('find','функція'), /Нова функція/);
});

test('guards against oversized and missing fields and tolerates a damaged journal line', t => {
  const f = fixture(t);
  f.run('init');
  assert.equal(f.call('save','x'.repeat(401),'OK','Завершено').status,1);
  assert.equal(f.call('save', 'лише одне поле').status,1);
  assert.equal(f.read('.devmemory/sessions.jsonl'),'');
  f.put('.devmemory/sessions.jsonl','not json\n');
  f.run('save','Важлива зміна','OK','Готово');
  assert.match(f.run('start'), /Важлива зміна/);
});

test('does not silently take over existing storage or follow links', t => {
  const f = fixture(t);
  mkdirSync(f.path('.devmemory'));
  assert.equal(f.call('init').status, 1);
  assert.equal(existsSync(f.path('AGENTS.md')), false);
  if (process.platform !== 'win32') {
    const g = fixture(t);
    g.put('private.txt','private');
    symlinkSync(g.path('private.txt'),g.path('CLAUDE.md'));
    assert.equal(g.call('init').status, 1);
    assert.equal(g.read('private.txt'),'private');
    assert.equal(existsSync(g.path('AGENTS.md')), false);
  }
});

test('fallback without Git', t => {
  const f = fixture(t, false);
  f.run('init');
  f.run('save','Знайдено баг', 'Без тестів', 'Виправити');
  assert.match(f.run('start'), /без Git.*Знайдено баг/s);
});

test('unavailable Git in a checkout keeps the map but cannot mix branches', t => {
  const f = fixture(t);
  f.run('init');
  f.put('.devmemory/PROJECT.md','Спільна карта');
  f.run('save','Конкретна гілка','Перевірено','Готово');
  const limited = (...args) => spawnSync(process.execPath, ['devmemory.mjs', ...args], {
    cwd: f.path('.'), encoding: 'utf8', env: { ...process.env, PATH: f.path('.') },
  });
  const brief = limited('start');
  assert.match(brief.stderr, /Не вдалося визначити гілку/);
  assert.match(brief.stdout, /Спільна карта/);
  assert.doesNotMatch(brief.stdout, /Конкретна гілка/);
  assert.equal(limited('save','x','y','z').status,1);
  assert.equal(f.read('.devmemory/sessions.jsonl').trim().split('\n').length,1);
});

const pass = 'Тестова фраза для запису 🔑\n';
function vault(t) {
  const dir = mkdtempSync(join(tmpdir(), 'Диск DevMemory '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'пам’ять.dmem');
}
function enable(f, file) {
  const res = f.input(pass.repeat(2), 'backup', file);
  assert.equal(res.status, 0, res.stderr);
  assert.ok(!(res.stderr + res.stdout).includes(pass.trim()));
}

test('restore on a clean machine uses only the archive and password and resumes auto backups', t => {
  const old = fixture(t);
  const portable = vault(t);
  old.run('init');
  old.put('.devmemory/PROJECT.md', 'Програма тестового кафе');
  old.put('.devmemory/DECISIONS.md', 'Рахуємо час у секундах');
  old.put('.devmemory/private.txt', 'not part of the backup');
  old.put('source.ts','unrelated code');
  old.run('save','Каса кафе','Готово','Перевірити меню');
  enable(old, portable);
  const original = readFileSync(portable);
  old.run('save','Додано меню','Два тести','Додати чай');
  const updated = readFileSync(portable);
  assert.notDeepEqual(updated, original);
  assert.ok(!updated.includes('Програма тестового кафе'));
  assert.ok(!updated.includes('Додано меню'));
  assert.ok(!updated.includes(pass.trim()));
  assert.ok(!old.read('.devmemory/backup.local.json').includes(pass.trim()));
  assert.doesNotMatch(old.git('status','--porcelain','-uall'), /backup.local|\.devmemory/);
  const saved = ['PROJECT.md','DECISIONS.md','sessions.jsonl'].map(name => [name, old.read('.devmemory/' + name)]);
  // Simulate a wiped PC and a drive mounted under a new path.
  rmSync(old.path('.devmemory'), { recursive: true });
  const newFile = vault(t);
  copyFileSync(portable, newFile);
  const fresh = fixture(t);
  const result = fresh.input(pass, 'restore', newFile);
  assert.equal(result.status, 0, result.stderr);
  for (const [name, body] of saved) assert.equal(fresh.read('.devmemory/' + name), body);
  assert.equal(existsSync(fresh.path('.devmemory/private.txt')), false);
  assert.equal(existsSync(fresh.path('source.ts')), false);
  assert.match(fresh.read('CLAUDE.md'), /@AGENTS.md/);
  assert.match(fresh.read('AGENTS.md'), /devmemory.mjs start/);
  assert.match(fresh.run('start'), /Програма тестового кафе.*Додати чай/s);
  assert.match(fresh.run('find','каса'), /Каса кафе/);
  fresh.run('save','Після відновлення','OK','Готово');
  assert.notDeepEqual(readFileSync(newFile), updated);
  assert.deepEqual(readFileSync(portable), updated);
  assert.match(fresh.input(pass, 'verify').stdout, /Збігається/);
});

test('bad password or modified bytes reject restore before writing to a project', t => {
  const src = fixture(t, false);
  const dest = fixture(t, false);
  const file = vault(t);
  src.run('init');
  enable(src, file);
  const wrong = dest.input('Неправильний пароль\n', 'restore', file);
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /Пароль неправильний/);
  const broken = readFileSync(file);
  broken[broken.length - 1] ^= 1;
  writeFileSync(file, broken);
  assert.equal(dest.input(pass, 'restore', file).status, 1);
  assert.equal(existsSync(dest.path('.devmemory')), false);
  assert.equal(existsSync(dest.path('AGENTS.md')), false);
  assert.equal(src.call('backup').status, 1);
  assert.deepEqual(readFileSync(file), broken);
});

test('reject unsafe destinations, mismatched passwords and nonempty restore targets', t => {
  const src = fixture(t, false);
  const dest = fixture(t, false);
  const file = vault(t);
  src.run('init');
  assert.match(src.call('backup', src.path('oops.dmem')).stderr, /поза проєктом/);
  assert.equal(src.input(pass + 'wrong\n', 'backup', file).status, 1);
  assert.equal(existsSync(file), false);
  enable(src, file);
  dest.run('init');
  dest.put('.devmemory/DECISIONS.md', 'Важливе локальне рішення');
  const before = readFileSync(file);
  assert.equal(dest.call('backup', file).status, 1);
  assert.match(dest.input(pass,'restore',file).stderr, /Вже є локальні нотатки/);
  assert.equal(dest.read('.devmemory/DECISIONS.md'), 'Важливе локальне рішення');
  assert.deepEqual(readFileSync(file), before);
  assert.equal(existsSync(dest.path('.devmemory/backup.local.json')), false);
});

test('disconnected media preserves local saves, verification catches changes and manual backup recovers', t => {
  const f = fixture(t, false);
  const file = vault(t);
  f.run('init');
  enable(f, file);
  renameSync(file, file + '.offline');
  const saved = f.call('save', 'Нові дані', 'OK', 'Далі');
  assert.equal(saved.status, 2);
  assert.match(saved.stderr,/збережено локально/);
  assert.match(f.run('start'), /Нові дані/);
  assert.equal(existsSync(file), false);
  renameSync(file + '.offline', file);
  assert.match(f.input(pass,'verify').stderr, /відрізняється/);
  f.run('backup');
  assert.match(f.input(pass,'verify').stdout, /Збігається/);
  const current = readFileSync(file);
  f.run('disconnect');
  f.run('save', 'Поза копією', 'OK', 'Кінець');
  assert.deepEqual(readFileSync(file), current);
  assert.equal(existsSync(f.path('.devmemory/backup.local.json')), false);
});

test('another checkout cannot silently overwrite a more recent archive', t => {
  const a = fixture(t, false);
  const b = fixture(t, false);
  const file = vault(t);
  a.run('init');
  a.run('save','Старі дані','OK','Готово');
  enable(a, file);
  b.run('init');
  assert.equal(b.input(pass,'restore',file).status,0);
  b.run('save','Інша машина','OK','Готово');
  const latest = readFileSync(file);
  const attempt = a.call('save','Мої зміни','OK','Далі');
  assert.equal(attempt.status, 2);
  assert.match(attempt.stderr,/змінено ззовні/);
  assert.deepEqual(readFileSync(file),latest);
});

function install(t) {
  const skill = mkdtempSync(join(tmpdir(), 'DevMemory skill '));
  t.after(() => rmSync(skill, { recursive: true, force: true }));
  const script = join(skill, 'scripts', 'devmemory.mjs');
  mkdirSync(dirname(script));
  copyFileSync(cli, script);
  writeFileSync(join(skill, 'SKILL.md'), '---\nname: devmemory\ndescription: Use when testing memory\n---\n');
  const call = (cwd, args, input = '') =>
    spawnSync(process.execPath, [script, ...args], {cwd, encoding:'utf8', input});
  const run = (cwd, ...args) => {
    const result = call(cwd, args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  return { skill, script, call, run };
}

test('English setup and Ukrainian sessions share the same project and history', t => {
  const {script,run} = install(t);
  const f = fixture(t, false);
  const english = (...args) => execFileSync(process.execPath, [script,...args], {
    cwd:f.path(''), encoding:'utf8', env:{...process.env,DEVMEMORY_LANG:'en'},
  });
  assert.match(english('help'), /encrypted backup/);
  assert.match(english('init'), /Updated AGENTS.md/);
  assert.match(f.read('AGENTS.md'), /Project memory/);
  assert.match(run(f.path(''),'init'), /Уже налаштовано/);
  run(f.path(''),'save','Додано меню','OK','Test checkout');
  assert.match(english('start'), /no Git.*Додано меню.*Next — Test checkout/s);
  assert.match(english('find','total'), /No matches/);
});

test('one global skill selects the active Git root per invocation, even from subfolders', t => {
  const {run,skill} = install(t);
  const a = fixture(t);
  const b = fixture(t);
  for (const f of [a,b]) {
    rmSync(f.path('devmemory.mjs'));
    mkdirSync(f.path('src'));
    run(f.path('src'), 'init');
    assert.ok(existsSync(f.path('.devmemory/PROJECT.md')), 'memory belongs in the selected checkout');
    assert.equal(existsSync(f.path('src/.devmemory')),false);
    assert.equal(existsSync(f.path('devmemory.mjs')),false);
    assert.match(f.read('AGENTS.md'),/\$devmemory/);
    assert.doesNotMatch(f.read('AGENTS.md'),/node devmemory\.mjs/);
    assert.match(f.read('CLAUDE.md'),/@AGENTS.md/);
  }
  run(a.path('src'),'save','Виправлення в кафе','OK','Крок А');
  run(b.path(''),'save','Інший проєкт','OK','Крок Б');
  assert.match(run(a.path(''),'start'), /Крок А/);
  assert.doesNotMatch(run(b.path('src'),'start'), /Крок А/);
  assert.match(run(b.path(''),'start'), /Крок Б/);
  assert.equal(existsSync(join(skill, 'scripts', '.devmemory')), false);
});

test('global skill init upgrades only the legacy instruction block and keeps old notes', t => {
  const {run} = install(t);
  const p = fixture(t, false);
  p.put('AGENTS.md','Перед блоком\r\n');
  p.put('CLAUDE.md','Інструкції для Claude\r\n');
  p.run('init');
  p.run('save','До переходу','OK','Продовжити');
  p.put('AGENTS.md',p.read('AGENTS.md') + 'Після блоку\r\n');
  assert.match(run(p.path(''),'init','--dry-run'),/AGENTS.md/);
  assert.match(p.read('AGENTS.md'),/node devmemory.mjs/);
  run(p.path(''),'init');
  assert.match(p.read('AGENTS.md'), /^Перед блоком\r\n.*\$devmemory.*Після блоку\r\n$/s);
  assert.match(p.read('CLAUDE.md'), /Інструкції для Claude.*\/devmemory/s);
  assert.doesNotMatch(p.read('AGENTS.md'), /node devmemory.mjs/);
  assert.doesNotMatch(p.read('AGENTS.md'), /(?<!\r)\n/);
  assert.match(run(p.path(''),'start'), /До переходу/);
  assert.match(run(p.path(''),'init'), /Уже налаштовано/);
});

test('global skill refuses to store project data inside its installation', t => {
  const {skill,call} = install(t);
  const result = call(skill, ['init']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /папки проєкту/);
  assert.equal(existsSync(join(skill,'.devmemory')),false);
});

test('the installed skill restores an existing encrypted backup and resumes after reinstall', t => {
  const {call,run} = install(t);
  const src = fixture(t);
  const dst = fixture(t);
  const file = vault(t);
  src.run('init');
  src.run('save','До перевстановлення','Тести OK','Новий ПК');
  enable(src,file);
  rmSync(dst.path('devmemory.mjs'));
  const result = call(dst.path(''),['restore',file],pass);
  assert.equal(result.status,0,result.stderr);
  assert.match(run(dst.path(''),'start'),/Новий ПК/);
  assert.match(dst.read('AGENTS.md'),/\$devmemory/);
  run(dst.path(''),'save','Після відновлення','OK','Готово');
  assert.match(call(dst.path(''),['verify'],pass).stdout,/Збігається/);
});

test('agent-specific setup writes only requested rules and preserves existing context', t => {
  const {run,call}=install(t);
  const f=fixture(t);
  const cwd=f.path('');
  for (const invalid of ['custom','agents,../test','agents,agents','gemini','agents,']){
    assert.equal(call(cwd,['init','--rules',invalid]).status,1);
  }
  assert.equal(existsSync(f.path('.devmemory')),false);
  assert.match(run(cwd,'init','--dry-run','--rules','agents,gemini'),/GEMINI.md/);
  assert.equal(existsSync(f.path('GEMINI.md')),false);
  run(cwd,'init','--rules','agents');
  assert.ok(existsSync(f.path('AGENTS.md')));
  assert.equal(existsSync(f.path('CLAUDE.md')),false);
  run(cwd,'save','Change','Tests','Continue here');
  f.put('GEMINI.md','Keep my rules.\r\n');
  run(cwd,'init','--rules','agents,gemini');
  assert.equal(existsSync(f.path('CLAUDE.md')),false);
  const gemini=f.read('GEMINI.md');
  assert.match(gemini,/^Keep my rules\.\r\n.*devmemory.*start/s);
  assert.doesNotMatch(gemini,/(?<!\r)\n/);
  run(cwd,'init','--rules','agents,claude,gemini');
  assert.equal(f.read('GEMINI.md'),gemini);
  assert.match(f.read('CLAUDE.md'),/@AGENTS.md/);
  assert.match(run(cwd,'start'),/Continue here/);
});

test('a user can restore an archive with a different set of agents', t => {
  const {call,run}=install(t);
  const src=fixture(t), dst=fixture(t), file=vault(t);
  src.run('init');
  src.run('save','Earlier session','OK','Check Gemini');
  enable(src,file);
  const here=dst.path('');
  assert.equal(call(here,['restore',file,'--dry-run'],pass).status,1);
  assert.equal(existsSync(dst.path('.devmemory')),false);
  const result=call(here,['restore',file,'--rules','agents,gemini'],pass);
  assert.equal(result.status,0,result.stderr);
  assert.match(run(here,'start'),/Check Gemini/);
  assert.match(dst.read('GEMINI.md'),/devmemory/);
  assert.equal(existsSync(dst.path('CLAUDE.md')),false);
});
