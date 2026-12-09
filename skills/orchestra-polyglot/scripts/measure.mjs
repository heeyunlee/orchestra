#!/usr/bin/env node
/*
 * measure.mjs: turn a project's localized string files into one list of
 * { key, lang, text, file } and count voice patterns over it.
 * Dependency-free, Node >= 18, ESM.
 *
 * USAGE
 *   node measure.mjs --lang ko --patterns ko [--examples 3] [--placeholders keep|strip] [--dump] [--commit <sha>] <files or globs...>
 *
 *   --lang <code>      Language to measure. Overrides a language detected from a file; for
 *                      files that hold many languages (.xcstrings) it filters. Without it the
 *                      pattern file's "lang" is used, and strings of other languages are skipped.
 *   --patterns <x>     A path to a pattern file, or a bare name ("ko") for the bundled
 *                      patterns/<name>.json. Default: the bundled file for the language.
 *   --examples <n>     Keys listed per pattern (default 3).
 *   --placeholders <m> keep | strip. Overrides every pattern's own setting (use keep to count raw text,
 *                      e.g. to reproduce an older figure measured without stripping).
 *   --dump             Print the normalized list as JSON lines, one { key, lang, text, file } each.
 *   --commit <sha>     Record this commit instead of `git rev-parse HEAD` of the first file's repo.
 *
 * FILES READ (by extension)
 *   .arb, .json        Flutter ARB / i18next JSON. Nested objects flatten with "." keys.
 *                      "@"-prefixed keys and "@@locale" are skipped. Language: --lang, "@@locale",
 *                      then the file name (app_ko.arb, ko.json, ko-KR.json) or folder (ko/x.json).
 *   .xcstrings         Apple string catalog. Every localization of every key; variations get a
 *                      key suffix: key#plural.one, key#device.iphone, key#device.iphone#plural.one.
 *   .strings           Apple "key" = "value"; Language: the xx.lproj folder.
 *   .xml               Android strings.xml: <string>, <plurals> (key#quantity), <string-array>
 *                      (key#index). translatable="false" skipped. Language: values-xx folder.
 *   .po, .pot          gettext. Key is msgctxt|msgid, plural forms key#n. Language: header or name.
 *   .yml, .yaml        Rails-style YAML (root key is the language). Lines it cannot read are
 *                      counted in "warnings", never fatal.
 *   anything else      Exit code 3 and a message naming the file: read a labeled sample instead.
 *
 * NORMALIZING
 *   Placeholders are stripped before matching: {name}, {{name}}, %s, %1$@, %(name)s. ICU
 *   plural / select / selectordinal expand into one variant per branch. A string matches a
 *   pattern when any of its variants does. A pattern opts out with "placeholders": "keep",
 *   which matches the raw text.
 *
 * PATTERN FILE (patterns/<lang>.json)
 *   {
 *     "about": "what this file measures and what it deliberately does not",
 *     "lang": "ko",
 *     "sets": {                         // denominators for "in"
 *       "sentence": { "label": "full-sentence strings", "match": "<regex>", "flags": "u", "placeholders": "strip" }
 *     },
 *     "patterns": [
 *       { "id": "haeyo-end", "label": "...", "in": "sentence",   // "in" optional: default all strings
 *         "match": "<regex>", "flags": "u",                      // flags default "u"
 *         "placeholders": "strip",                               // or "keep"
 *         "occurrences": true }                                  // also report total regex hits
 *     ],
 *     "mixed": [                        // strings that satisfy several patterns at once
 *       { "id": "haeyo-hapsyo", "label": "...", "all": ["haeyo-any", "hapsyo-any"] }
 *     ]
 *   }
 *   Patterns are plain regular expressions in a JSON string (escape backslashes). Matching is
 *   done on the whole text of one string; use ^ and $ for its start and end. A pattern holds a
 *   definition a program can apply; judgments a regex cannot make belong to the reader.
 *
 * OUTPUT (stdout, JSON)
 *   { lang, commit, files, strings, sets, patterns: [{id,label,count,of,ofLabel,examples}],
 *     mixed: [...], warnings }
 *
 * EXIT CODES  0 ok, 1 read or parse error, 2 usage error, 3 unknown file extension.
 */
import { readFileSync, readdirSync, statSync, existsSync, realpathSync } from 'node:fs';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- language helpers ----------

const ISO1 = new Set(('aa ab af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu fil').split(' '));

function normLang(l) {
  if (!l) return null;
  const s = String(l).trim().replace(/_/g, '-').replace(/\.lproj$/i, '');
  if (!s || /^base$/i.test(s)) return null;
  const parts = s.split('-');
  const p = parts[0].toLowerCase();
  if (!ISO1.has(p)) return null;
  return [p, ...parts.slice(1).map((x) => (x.length === 4 ? x[0].toUpperCase() + x.slice(1).toLowerCase() : x.toUpperCase()))].join('-');
}
function langMatches(have, want) {
  if (!have || !want) return true;
  const a = have.toLowerCase(), b = want.toLowerCase();
  if (a === b) return true;
  return b.includes('-') ? false : a.split('-')[0] === b;
}
function langFromPath(file) {
  const base = basename(file).replace(/\.[^.]+$/, '');
  const toks = base.split(/[_.-]/);
  const n = toks.length;
  if (n >= 2 && /^[A-Za-z]{2}$/.test(toks[n - 1]) && ISO1.has(toks[n - 2].toLowerCase()) && toks[n - 1] === toks[n - 1].toUpperCase()) {
    const l = normLang(toks[n - 2] + '-' + toks[n - 1]);
    if (l) return l;
  }
  if (ISO1.has(toks[n - 1])) return normLang(toks[n - 1]);
  const dir = basename(dirname(file));
  const d = normLang(dir);
  if (d && /^[a-z]{2,3}([-_][A-Za-z]{2,4})?$/.test(dir)) return d;
  return null;
}

// ---------- readers ----------

function out(list, key, lang, text, file) {
  if (typeof text !== 'string') return;
  list.push({ key, lang, text, file });
}

function flatten(obj, prefix, cb) {
  if (typeof obj === 'string') return cb(prefix, obj);
  if (Array.isArray(obj)) return obj.forEach((v, i) => flatten(v, prefix ? `${prefix}.${i}` : String(i), cb));
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('@')) continue;
      flatten(v, prefix ? `${prefix}.${k}` : k, cb);
    }
  }
}

function readJson(file, text, ctx) {
  const data = JSON.parse(text);
  const lang = ctx.lang ?? normLang(data['@@locale']) ?? langFromPath(file);
  const list = [];
  flatten(data, '', (k, v) => out(list, k, lang, v, file));
  return list;
}

function readXcstrings(file, text, ctx) {
  const data = JSON.parse(text);
  const list = [];
  const walkVariations = (node, key, lang) => {
    if (node?.stringUnit?.value !== undefined) return out(list, key, lang, node.stringUnit.value, file);
    for (const kind of ['plural', 'device']) {
      const vs = node?.variations?.[kind];
      if (!vs) continue;
      for (const [sel, sub] of Object.entries(vs)) walkVariations(sub, `${key}#${kind}.${sel}`, lang);
    }
  };
  for (const [key, entry] of Object.entries(data.strings ?? {})) {
    for (const [l, loc] of Object.entries(entry.localizations ?? {})) {
      const lang = normLang(l) ?? l;
      if (ctx.lang && !langMatches(lang, ctx.lang)) continue;
      walkVariations(loc, key, lang);
    }
  }
  return list;
}

function unescapeStrings(s) {
  return s.replace(/\\(U[0-9a-fA-F]{4}|u[0-9a-fA-F]{4}|.)/g, (_, c) => {
    if (c.length > 1) return String.fromCharCode(parseInt(c.slice(1), 16));
    return { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', "'": "'" }[c] ?? c;
  });
}

function readStrings(file, text, ctx) {
  const m = file.split(sep).find((p) => p.endsWith('.lproj'));
  const lang = ctx.lang ?? (m ? normLang(m) : null);
  const list = [];
  let i = 0;
  const n = text.length;
  const skipWs = () => {
    for (;;) {
      while (i < n && /\s/.test(text[i])) i++;
      if (text.startsWith('/*', i)) { const e = text.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
      if (text.startsWith('//', i)) { while (i < n && text[i] !== '\n') i++; continue; }
      break;
    }
  };
  const readStr = () => {
    if (text[i] === '"') {
      let j = i + 1, s = '';
      while (j < n && text[j] !== '"') { if (text[j] === '\\') { s += text[j] + text[j + 1]; j += 2; } else s += text[j++]; }
      i = j + 1;
      return unescapeStrings(s);
    }
    const mm = /^[A-Za-z0-9_.$-]+/.exec(text.slice(i));
    if (!mm) return null;
    i += mm[0].length;
    return mm[0];
  };
  while (i < n) {
    skipWs();
    if (i >= n) break;
    const k = readStr();
    if (k === null) { i++; continue; }
    skipWs();
    if (text[i] === '=') {
      i++; skipWs();
      const v = readStr();
      skipWs();
      if (text[i] === ';') i++;
      if (v !== null) out(list, k, lang, v, file);
    } else if (text[i] === ';') i++;
  }
  return list;
}

const XML_ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function androidText(raw) {
  let s = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, c) => c.replace(/&/g, '&amp;'));
  s = s.replace(/<[^>]+>/g, '');
  s = s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-z]+);/g, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return XML_ENT[e] ?? m;
  });
  s = s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, c) => (c.length > 1 ? String.fromCharCode(parseInt(c.slice(1), 16)) : { n: '\n', t: '\t', "'": "'", '"': '"', '\\': '\\', '@': '@', '?': '?' }[c] ?? c));
  return s.trim().replace(/^"([\s\S]*)"$/, '$1');
}
function androidLang(file) {
  const dir = file.split(sep).slice(-2, -1)[0] ?? '';
  const m = /^values-(?:b\+)?([a-z]{2,3})(?:[-+](?:r)?([A-Za-z]{2,4}))?$/.exec(dir);
  if (!m || !ISO1.has(m[1])) return null;
  return normLang(m[2] ? `${m[1]}-${m[2]}` : m[1]);
}
function readAndroid(file, text, ctx) {
  const lang = ctx.lang ?? androidLang(file);
  const src = text.replace(/<!--[\s\S]*?-->/g, '');
  const list = [];
  const untranslatable = (attrs) => /translatable\s*=\s*"false"/.test(attrs);
  for (const m of src.matchAll(/<string\s+([^>]*?)>([\s\S]*?)<\/string>/g)) {
    const name = /name\s*=\s*"([^"]*)"/.exec(m[1])?.[1];
    if (name && !untranslatable(m[1])) out(list, name, lang, androidText(m[2]), file);
  }
  for (const m of src.matchAll(/<plurals\s+([^>]*?)>([\s\S]*?)<\/plurals>/g)) {
    const name = /name\s*=\s*"([^"]*)"/.exec(m[1])?.[1];
    if (!name || untranslatable(m[1])) continue;
    for (const it of m[2].matchAll(/<item\s+quantity\s*=\s*"([^"]*)"[^>]*>([\s\S]*?)<\/item>/g)) out(list, `${name}#${it[1]}`, lang, androidText(it[2]), file);
  }
  for (const m of src.matchAll(/<string-array\s+([^>]*?)>([\s\S]*?)<\/string-array>/g)) {
    const name = /name\s*=\s*"([^"]*)"/.exec(m[1])?.[1];
    if (!name || untranslatable(m[1])) continue;
    let idx = 0;
    for (const it of m[2].matchAll(/<item[^>]*>([\s\S]*?)<\/item>/g)) out(list, `${name}#${idx++}`, lang, androidText(it[1]), file);
  }
  return list;
}

function readPo(file, text, ctx, warnings) {
  const list = [];
  let lang = ctx.lang ?? null;
  const entries = [];
  let cur = null, field = null, fuzzy = false;
  const flush = () => { if (cur) entries.push(cur); cur = null; field = null; fuzzy = false; };
  const unq = (s) => unescapeStrings(s.slice(1, -1));
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (line.startsWith('#')) {
      if (cur && cur.started) flush();
      if (line.startsWith('#,') && /\bfuzzy\b/.test(line)) fuzzy = true;
      continue;
    }
    let m;
    if ((m = /^(msgctxt|msgid_plural|msgid|msgstr(?:\[(\d+)\])?)\s+(".*")$/.exec(line))) {
      const name = m[1].startsWith('msgstr') ? 'msgstr' : m[1];
      if (!cur) cur = { fuzzy, started: true, msgstr: {} };
      if (name === 'msgctxt' && cur.msgid !== undefined) { flush(); cur = { fuzzy: false, started: true, msgstr: {} }; }
      if (name === 'msgid' && cur.msgid !== undefined) { flush(); cur = { fuzzy: false, started: true, msgstr: {} }; }
      const val = unq(m[3]);
      if (name === 'msgstr') { const idx = m[2] ?? '0'; cur.msgstr[idx] = val; field = ['msgstr', idx]; }
      else { cur[name] = val; field = [name]; }
    } else if (line.startsWith('"') && cur && field) {
      const val = unq(line);
      if (field[0] === 'msgstr') cur.msgstr[field[1]] += val; else cur[field[0]] += val;
    }
  }
  flush();
  let fuzzySkipped = 0;
  for (const e of entries) {
    if (e.msgid === undefined) continue;
    if (e.msgid === '') {
      const m = /^Language:\s*([A-Za-z_-]+)/m.exec(e.msgstr['0'] ?? '');
      if (m && !ctx.lang) lang = normLang(m[1]);
      continue;
    }
    if (e.fuzzy) { fuzzySkipped++; continue; }
    const key = (e.msgctxt !== undefined ? `${e.msgctxt}|` : '') + e.msgid;
    const keys = Object.keys(e.msgstr);
    for (const idx of keys) {
      if (!e.msgstr[idx]) continue;
      out(list, keys.length > 1 || e.msgid_plural !== undefined ? `${key}#${idx}` : key, lang, e.msgstr[idx], file);
    }
  }
  if (fuzzySkipped) warnings.push(`${file}: skipped ${fuzzySkipped} fuzzy entries`);
  const fallback = lang ?? langFromPath(file);
  for (const s of list) s.lang = s.lang ?? fallback;
  return list;
}

function yamlScalar(v) {
  v = v.trim();
  if (v.startsWith('"')) {
    const m = /^"((?:[^"\\]|\\.)*)"/.exec(v);
    if (!m) return undefined;
    return m[1].replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, (_, c) => (c.length > 1 ? String.fromCharCode(parseInt(c.slice(1), 16)) : { n: '\n', t: '\t', '"': '"', '\\': '\\', '/': '/', ' ': ' ', 0: '\0' }[c] ?? c));
  }
  if (v.startsWith("'")) {
    const m = /^'((?:[^']|'')*)'/.exec(v);
    return m ? m[1].replace(/''/g, "'") : undefined;
  }
  v = v.replace(/\s+#.*$/, '');
  if (/^(~|null|true|false|yes|no|on|off|[-+]?\d[\d_.,eE+-]*)$/i.test(v)) return null;
  if (/^[&*!]/.test(v) || v.startsWith('<<')) return undefined;
  return v;
}
function readYaml(file, text, ctx, warnings) {
  const lines = text.split(/\r?\n/);
  const stack = []; // {indent, key}
  const list = [];
  let unsupported = 0;
  const unsupportedSamples = [];
  const bad = (n, l) => { unsupported++; if (unsupportedSamples.length < 3) unsupportedSamples.push(`${n + 1}: ${l.trim().slice(0, 40)}`); };
  const raw = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line) || /^(---|\.\.\.)\s*$/.test(line)) continue;
    const m = /^(\s*)("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s:#'"-][^:]*?|-?[^\s:#'"-][^:]*?)\s*:(?:\s+(.*))?$/.exec(line);
    if (!m) { bad(i, line); continue; }
    const indent = m[1].length;
    let key = m[2];
    if (/^["']/.test(key)) key = yamlScalar(key) ?? key;
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    let val = m[3];
    if (val === undefined || val === '' || /^#/.test(val)) { stack.push({ indent, key }); continue; }
    const path = [...stack.map((s) => s.key), key];
    let text1;
    if (/^[|>][+-]?\d*\s*(#.*)?$/.test(val)) {
      const fold = val[0] === '>';
      const block = [];
      let j = i + 1;
      let bi = null;
      while (j < lines.length) {
        const l = lines[j];
        if (l.trim() === '') { block.push(''); j++; continue; }
        const li = /^\s*/.exec(l)[0].length;
        if (li <= indent) break;
        if (bi === null) bi = li;
        block.push(l.slice(Math.min(bi, li)));
        j++;
      }
      while (block.length && block[block.length - 1] === '') block.pop();
      text1 = fold ? block.join('\n').replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/\n\n/g, '\n') : block.join('\n');
      i = j - 1;
    } else {
      // multi-line quoted / plain continuation
      let acc = val;
      const q = acc[0];
      const closed = (s) => (q === '"' ? /^"((?:[^"\\]|\\.)*)"/.test(s) : q === "'" ? /^'((?:[^']|'')*)'/.test(s) : true);
      let j = i + 1;
      while ((q === '"' || q === "'") && !closed(acc) && j < lines.length) { acc += ' ' + lines[j].trim(); j++; }
      if (q !== '"' && q !== "'") {
        while (j < lines.length && lines[j].trim() && /^\s*/.exec(lines[j])[0].length > indent && !/^\s*#/.test(lines[j])) { acc += ' ' + lines[j].trim(); j++; }
      }
      i = j - 1;
      text1 = yamlScalar(acc);
      if (text1 === undefined) { bad(i, line); continue; }
    }
    if (text1 === null) continue;
    raw.push({ path, text: text1 });
  }
  if (unsupported) warnings.push(`${file}: ${unsupported} unsupported YAML line(s), e.g. ${unsupportedSamples.join(' | ')}`);
  const roots = new Set(raw.map((r) => r.path[0]));
  const rootLang = roots.size === 1 && raw.every((r) => r.path.length > 1) ? normLang([...roots][0]) : null;
  const lang = ctx.lang ?? rootLang ?? langFromPath(file);
  for (const r of raw) out(list, (rootLang ? r.path.slice(1) : r.path).join('.'), lang, r.text, file);
  return list;
}

class UnknownFormat extends Error {}

function readFile(file, ctx, warnings) {
  const ext = extname(file).toLowerCase();
  const text = readFileSync(file, 'utf8').replace(/^﻿/, '');
  switch (ext) {
    case '.arb': case '.json': return readJson(file, text, ctx);
    case '.xcstrings': return readXcstrings(file, text, ctx);
    case '.strings': return readStrings(file, text, ctx);
    case '.xml':
      if (!/<resources[\s>]/.test(text)) throw new UnknownFormat(`${file}: .xml file is not an Android <resources> file`);
      return readAndroid(file, text, ctx);
    case '.po': case '.pot': return readPo(file, text, ctx, warnings);
    case '.yml': case '.yaml': return readYaml(file, text, ctx, warnings);
    default: throw new UnknownFormat(`${file}: unknown file extension "${ext}". Supported: .arb .json .xcstrings .strings .xml .po .yml .yaml. Read a labeled sample of the strings instead.`);
  }
}

// ---------- placeholders and ICU ----------

const PRINTF = /%(?:\d+\$)?[-+ 0#]*\d*(?:\.\d+)?(?:l{0,2}[diouxXeEfFgGaAcsSp@])|%\([^)]+\)[sdif]/g;

function matchBrace(s, i) {
  let d = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') d++;
    else if (s[j] === '}' && --d === 0) return j;
  }
  return -1;
}
const CAP = 64;
function expandIcu(s, inPlural = false) {
  let variants = [''];
  let i = 0;
  const push = (alts) => {
    const next = [];
    for (const v of variants) for (const a of alts) { next.push(v + a); if (next.length >= CAP) break; if (next.length >= CAP) break; }
    variants = next.slice(0, CAP);
  };
  while (i < s.length) {
    const c = s[i];
    if (c === "'" && (s[i + 1] === '{' || s[i + 1] === '}')) {
      const e = s.indexOf("'", i + 2);
      const lit = e < 0 ? s.slice(i + 1) : s.slice(i + 1, e);
      push([lit]);
      i = e < 0 ? s.length : e + 1;
      continue;
    }
    if (c === '{') {
      const e = matchBrace(s, i);
      if (e < 0) { push([s.slice(i)]); break; }
      const inner = s.slice(i + 1, e);
      const head = /^\s*[\w.$-]+\s*,\s*(plural|selectordinal|select)\s*,/.exec(inner);
      if (head) {
        const body = inner.slice(head[0].length);
        const alts = [];
        let k = 0;
        for (;;) {
          const sel = /^\s*(?:offset:\s*\d+\s*)?(=?[\w-]+)\s*\{/.exec(body.slice(k));
          if (!sel) break;
          const open = k + sel[0].length - 1;
          const close = matchBrace(body, open);
          if (close < 0) break;
          alts.push(...expandIcu(body.slice(open + 1, close), head[1] !== 'select'));
          k = close + 1;
        }
        push(alts.length ? alts : ['']);
      } else push(['']);
      i = e + 1;
      continue;
    }
    if (c === '#' && inPlural) { i++; continue; }
    push([c]);
    i++;
  }
  return variants;
}
function stripped(text) {
  let t = text.replace(/\{\{[^}]*\}\}/g, '').replace(PRINTF, '').replace(/%%/g, '%');
  return expandIcu(t);
}

// ---------- measuring ----------

function compile(def) {
  const flags = def.flags ?? 'u';
  return new RegExp(def.match, flags.replace(/g/g, ''));
}

let placeholderMode = null;
function measure(strings, pat, examplesN, lang, commit, files, warnings) {
  const prepared = strings.map((s) => ({ ...s, keep: [s.text], strip: stripped(s.text) }));
  const variantsOf = (s, def) => ((placeholderMode ?? def.placeholders) === 'keep' ? s.keep : s.strip);
  const sets = {};
  const setRes = {};
  for (const [id, def] of Object.entries(pat.sets ?? {})) {
    const re = compile(def);
    setRes[id] = { def, re, members: new Set() };
    prepared.forEach((s, idx) => { if (variantsOf(s, def).some((v) => re.test(v))) setRes[id].members.add(idx); });
    sets[id] = setRes[id].members.size;
  }
  const hits = new Map(); // pattern id -> Set(idx)
  const results = [];
  for (const def of pat.patterns ?? []) {
    const re = compile(def);
    const g = def.occurrences ? new RegExp(re.source, re.flags + 'g') : null;
    const setDef = def.in ? setRes[def.in] : null;
    if (def.in && !setDef) throw new Error(`pattern ${def.id}: unknown set "${def.in}"`);
    const matched = [];
    let occ = 0;
    prepared.forEach((s, idx) => {
      if (setDef && !setDef.members.has(idx)) return;
      let ok = false;
      if (setDef) {
        // set membership and pattern must hold for the same variant when both strip placeholders
        const sv = variantsOf(s, setDef.def);
        const pv = variantsOf(s, def);
        ok = sv === pv ? pv.some((v) => setDef.re.test(v) && re.test(v)) : pv.some((v) => re.test(v));
      } else ok = variantsOf(s, def).some((v) => re.test(v));
      if (ok) matched.push(idx);
      if (g && (!setDef || ok || true)) {
        let best = 0;
        for (const v of variantsOf(s, def)) best = Math.max(best, (v.match(g) ?? []).length);
        if (!setDef || setDef.members.has(idx)) occ += best;
      }
    });
    hits.set(def.id, new Set(matched));
    const of = setDef ? setDef.members.size : prepared.length;
    const r = { id: def.id, label: def.label ?? def.id, count: matched.length, of, ofLabel: setDef ? setDef.def.label ?? def.in : 'all strings', examples: matched.slice(0, examplesN).map((i) => prepared[i].key) };
    if (g) r.occurrences = occ;
    results.push(r);
  }
  const mixed = [];
  for (const def of pat.mixed ?? []) {
    const sets2 = (def.all ?? []).map((id) => {
      if (!hits.has(id)) throw new Error(`mixed ${def.id}: unknown pattern "${id}"`);
      return hits.get(id);
    });
    const matched = [];
    prepared.forEach((_, idx) => { if (sets2.length && sets2.every((st) => st.has(idx))) matched.push(idx); });
    mixed.push({ id: def.id, label: def.label ?? def.id, count: matched.length, of: prepared.length, ofLabel: 'all strings', examples: matched.slice(0, examplesN).map((i) => prepared[i].key) });
  }
  return { lang, commit, files, strings: prepared.length, sets, patterns: results, mixed, warnings };
}

// ---------- CLI ----------

function die(code, msg) {
  process.stderr.write(msg + '\n');
  process.exit(code);
}

function expandGlob(arg) {
  if (!/[*?]/.test(arg)) return [arg];
  const abs = arg.startsWith('/');
  const segs = arg.split('/').filter((s, i) => s !== '' || i === 0);
  const res = [];
  const walk = (base, rest) => {
    if (!rest.length) { res.push(base); return; }
    const [seg, ...tail] = rest;
    const baseDir = base === '' ? '.' : base;
    if (!/[*?]/.test(seg)) { const p = base === '' ? seg : join(base, seg); if (existsSync(p)) walk(p, tail); return; }
    let names = [];
    try { names = readdirSync(baseDir); } catch { return; }
    if (seg === '**') {
      walk(base, tail);
      for (const n of names) { const p = join(base, n); try { if (statSync(p).isDirectory()) walk(p, rest); } catch { /* ignore */ } }
      return;
    }
    const re = new RegExp('^' + seg.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
    for (const n of names.sort()) if (re.test(n)) walk(join(base, n), tail);
  };
  walk(abs ? '/' : '', abs ? segs.slice(1) : segs);
  return res;
}

function parseArgs(argv) {
  const o = { files: [], examples: 3, dump: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { if (i + 1 >= argv.length) die(2, `${a} needs a value`); return argv[++i]; };
    if (a === '--lang') o.lang = val();
    else if (a === '--patterns') o.patterns = val();
    else if (a === '--examples') o.examples = Number.parseInt(val(), 10);
    else if (a === '--commit') o.commit = val();
    else if (a === '--placeholders') { o.placeholders = val(); if (!['keep', 'strip'].includes(o.placeholders)) die(2, '--placeholders must be keep or strip'); }
    else if (a === '--dump') o.dump = true;
    else if (a === '--help' || a === '-h') { process.stdout.write('usage: node measure.mjs --lang <code> --patterns <path|name> [--examples N] [--dump] [--commit SHA] <files or globs...>\n'); process.exit(0); }
    else if (a.startsWith('--')) die(2, `unknown option ${a}`);
    else o.files.push(a);
  }
  if (!Number.isInteger(o.examples) || o.examples < 0) die(2, '--examples needs a non-negative integer');
  return o;
}

function loadPatterns(spec, lang) {
  let path = null;
  if (spec) {
    if (existsSync(spec)) path = resolve(spec);
    else if (/^[A-Za-z-]+$/.test(spec) && existsSync(join(HERE, 'patterns', `${spec}.json`))) path = join(HERE, 'patterns', `${spec}.json`);
    else die(2, `pattern file not found: ${spec}`);
  } else if (lang && existsSync(join(HERE, 'patterns', `${lang.split('-')[0]}.json`))) path = join(HERE, 'patterns', `${lang.split('-')[0]}.json`);
  if (!path) return null;
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch (e) { die(1, `cannot read pattern file ${path}: ${e.message}`); }
}

function gitCommit(file) {
  try {
    return execFileSync('git', ['-C', dirname(resolve(file)), 'rev-parse', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || null;
  } catch { return null; }
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const files = o.files.flatMap(expandGlob);
  if (!files.length) die(2, 'no input files');
  const pat = loadPatterns(o.patterns, o.lang);
  const target = o.lang ? normLang(o.lang) ?? o.lang : pat?.lang ?? null;
  if (!o.dump && !pat) die(2, 'no pattern file: pass --patterns <path|name>');
  const warnings = [];
  const all = [];
  const ctx = { lang: o.lang ? normLang(o.lang) ?? o.lang : null };
  for (const f of files) {
    try {
      all.push(...readFile(f, ctx, warnings));
    } catch (e) {
      if (e instanceof UnknownFormat) die(3, e.message);
      die(1, `${f}: ${e.message}`);
    }
  }
  let unknown = 0;
  const strings = all.filter((s) => {
    if (!s.lang) { unknown++; return true; }
    return !target || langMatches(s.lang, target);
  });
  if (unknown) warnings.push(`${unknown} string(s) had no detectable language and were counted as ${target ?? 'the target language'}`);
  const skipped = all.length - strings.length;
  if (skipped) warnings.push(`${skipped} string(s) in other languages were skipped`);
  if (o.dump) {
    for (const s of strings) process.stdout.write(JSON.stringify(s) + '\n');
    return;
  }
  placeholderMode = o.placeholders ?? null;
  const result = measure(strings, pat, o.examples, target ?? pat.lang, o.commit ?? gitCommit(files[0]), files, warnings);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

export { stripped, expandIcu, readFile, normLang, langFromPath };

// Compare real paths: run through a symlinked skill folder (such as .agents/skills), argv[1] keeps
// the link while import.meta.url is already resolved.
const isEntry = (arg) => { try { return realpathSync(arg) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } };
if (process.argv[1] && isEntry(process.argv[1])) main();
