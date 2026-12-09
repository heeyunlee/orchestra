import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { stripped } from '../measure.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const MEASURE = join(HERE, '..', 'measure.mjs');
const fx = (...p) => join(HERE, 'fixtures', ...p);

function run(args) {
  const r = spawnSync(process.execPath, [MEASURE, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
const measure = (args) => {
  const r = run(args);
  assert.equal(r.code, 0, r.err);
  return JSON.parse(r.out);
};
const dump = (args) => {
  const r = run(['--dump', ...args]);
  assert.equal(r.code, 0, r.err);
  return r.out.trim().split('\n').map((l) => JSON.parse(l));
};
const pat = (res, id) => res.patterns.find((p) => p.id === id);

test('ARB: skips @ keys and @@locale, takes language from @@locale, counts patterns', () => {
  const rows = dump([fx('app_ko.arb')]);
  assert.deepEqual(rows.map((r) => r.key), ['save', 'done', 'notice', 'both', 'greet', 'removed']);
  assert.ok(rows.every((r) => r.lang === 'ko'));
  const res = measure(['--patterns', 'ko', fx('app_ko.arb')]);
  assert.equal(res.lang, 'ko');
  assert.equal(res.strings, 6);
  assert.equal(res.sets.sentence, 4);
  assert.equal(pat(res, 'haeyo-end').count, 2);
  assert.equal(pat(res, 'haeyo-end').of, 4);
  assert.equal(pat(res, 'hapsyo-end').count, 2);
  assert.equal(pat(res, 'hapsyo-any').count, 2);
  assert.deepEqual(pat(res, 'haeyo-end').examples, ['done', 'removed']);
  const mixed = res.mixed.find((m) => m.id === 'haeyo-hapsyo');
  assert.equal(mixed.count, 1);
  assert.deepEqual(mixed.examples, ['both']);
  assert.deepEqual(res.warnings, []);
});

test('placeholders are stripped and ICU plural branches are expanded', () => {
  assert.deepEqual(stripped('안녕하세요, {name}님'), ['안녕하세요, 님']);
  assert.deepEqual(stripped('%s and %1$@ and %(who)s and {{x}} and %%'), [' and  and  and  and %']);
  assert.deepEqual(stripped('{n, plural, one{# file} other{# files}}'), [' file', ' files']);
  assert.deepEqual(stripped('{g, select, a{Il} other{Elle}} part'), ['Il part', 'Elle part']);
  const res = measure(['--patterns', 'ko', '--placeholders', 'keep', fx('app_ko.arb')]);
  assert.equal(res.sets.sentence, 3, 'raw text of the ICU string ends in a brace, so it is not a sentence');
});

test('i18next JSON: nested keys flatten with dots, language from the file name', () => {
  const rows = dump([fx('fr.json')]);
  assert.deepEqual(rows.map((r) => r.key), ['home.title', 'home.hello', 'home.cta', 'ask', 'tu', 'mix']);
  assert.ok(rows.every((r) => r.lang === 'fr'));
  const res = measure(['--patterns', 'fr', fx('fr.json')]);
  assert.equal(pat(res, 'vous').count, 3);
  assert.equal(pat(res, 'tu').count, 2);
  assert.equal(res.mixed.find((m) => m.id === 'vous-tu').count, 1);
  assert.equal(pat(res, 'space-before-question').occurrences, 1);
});

test('xcstrings: many languages in one file, plural variations get a key suffix', () => {
  const ko = dump(['--lang', 'ko', fx('Localizable.xcstrings')]);
  assert.deepEqual(ko.map((r) => r.key), ['greeting', 'items#plural.other']);
  const en = dump(['--lang', 'en', fx('Localizable.xcstrings')]);
  assert.deepEqual(en.map((r) => r.key), ['greeting', 'items#plural.one', 'items#plural.other']);
  const res = measure(['--lang', 'ko', '--patterns', 'ko', fx('Localizable.xcstrings')]);
  assert.equal(res.strings, 2);
  assert.equal(pat(res, 'haeyo-end').count, 2);
});

test('.strings: comments, escapes, language from the lproj folder', () => {
  const rows = dump([fx('ios', 'ko.lproj', 'Localizable.strings')]);
  assert.deepEqual(rows.map((r) => r.key), ['save', 'quote', '%d items']);
  assert.ok(rows.every((r) => r.lang === 'ko'));
  assert.equal(rows[1].text, '그는 "안녕"이라고 했어요.\n다음 줄입니다.');
});

test('Android strings.xml: plurals, arrays, unescaping, translatable=false, language from values-xx', () => {
  const rows = dump([fx('android', 'values-fr', 'strings.xml')]);
  assert.deepEqual(rows.map((r) => r.key), ['save', 'apostrophe', 'files#one', 'files#other', 'steps#0', 'steps#1']);
  assert.ok(rows.every((r) => r.lang === 'fr'));
  assert.equal(rows[1].text, "L'import n'a pas fonctionné & c'est dommage.");
  const res = measure(['--patterns', 'fr', fx('android', 'values-fr', 'strings.xml')]);
  assert.equal(pat(res, 'apostrophe-straight').count, 1);
  assert.equal(pat(res, 'vous').count, 1);
});

test('gettext .po: header language, context, multi-line, plural forms, empty and fuzzy skipped', () => {
  const rows = dump([fx('fr.po')]);
  assert.deepEqual(rows.map((r) => r.key), ['Save', 'menu|Open', 'Long text', '%d file#0', '%d file#1']);
  assert.ok(rows.every((r) => r.lang === 'fr'));
  assert.equal(rows[2].text, 'Un texte sur plusieurs lignes.');
  const res = measure(['--patterns', 'fr', fx('fr.po')]);
  assert.equal(res.strings, 5);
  assert.ok(res.warnings.some((w) => /fuzzy/.test(w)));
});

test('Rails YAML: root key is the language, block scalars, unsupported lines are reported', () => {
  const rows = dump([fx('rails', 'ko.yml')]);
  assert.deepEqual(rows.map((r) => r.key), ['save', 'messages.done', 'messages.notice', 'messages.both', 'messages.folded']);
  assert.ok(rows.every((r) => r.lang === 'ko'));
  assert.equal(rows[3].text, '연결됐어요.\n정상적으로 작동합니다.');
  assert.equal(rows[4].text, '첫째 줄 둘째 줄');
  const res = measure(['--patterns', 'ko', fx('rails', 'ko.yml')]);
  assert.equal(res.strings, 5);
  assert.ok(res.warnings.some((w) => /unsupported YAML/.test(w)));
  assert.equal(res.mixed.find((m) => m.id === 'haeyo-hapsyo').count, 1);
});

test('strings in other languages are skipped when the language comes from the pattern file', () => {
  const res = measure(['--patterns', 'ko', fx('app_ko.arb'), fx('fr.json')]);
  assert.equal(res.strings, 6);
  assert.ok(res.warnings.some((w) => /other languages/.test(w)));
  const globbed = measure(['--patterns', 'ko', join(HERE, 'fixtures', '*.arb')]);
  assert.equal(globbed.strings, 6);
});

test('unknown extension exits with code 3 and names the file', () => {
  const r = run(['--lang', 'ko', '--patterns', 'ko', fx('notes.txt')]);
  assert.equal(r.code, 3);
  assert.match(r.err, /notes\.txt/);
  assert.equal(r.out, '');
});

test('bundled en, fr, ko pattern files load and every pattern compiles', async () => {
  for (const lang of ['en', 'fr', 'ko']) {
    const res = measure(['--lang', lang, '--patterns', lang, fx(lang === 'en' ? 'Localizable.xcstrings' : lang === 'fr' ? 'fr.json' : 'app_ko.arb')]);
    assert.ok(res.patterns.length > 10, lang);
    assert.ok(res.patterns.every((p) => p.of >= p.count), lang);
  }
});

test('runs when the skill folder is reached through a symlink', () => {
  const dir = mkdtempSync(join(tmpdir(), 'polyglot-link-'));
  const link = join(dir, 'skill');
  symlinkSync(join(HERE, '..', '..'), link);
  try {
    const r = spawnSync(process.execPath, [join(link, 'scripts', 'measure.mjs'), '--lang', 'ko', '--patterns', 'ko', fx('app_ko.arb')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).strings, 6);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a consistently British string is not counted as mixed spelling', () => {
  const dir = mkdtempSync(join(tmpdir(), 'polyglot-en-'));
  const file = join(dir, 'app_en.arb');
  writeFileSync(file, JSON.stringify({ '@@locale': 'en', uk: 'Your favourite colour and neighbour behaviour', us: 'Your favorite color' }));
  try {
    const res = measure(['--lang', 'en', '--patterns', 'en', file]);
    assert.equal(pat(res, 'us-spelling').count, 1);
    assert.equal(pat(res, 'uk-spelling').count, 1);
    assert.equal(res.mixed.find((m) => m.id.includes('spelling')).count, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
