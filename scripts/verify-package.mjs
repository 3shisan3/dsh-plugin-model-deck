#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const win = process.platform === 'win32';
const cli = path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const npm = win ? process.execPath : 'npm';
const args = [...(win ? [cli] : []), 'pack', '--ignore-scripts', '--json', '--offline'];

function check(ok, message) { if (!ok) throw new Error(message); }
function safe(name) {
  check(typeof name === 'string' && !/[\\:\0]/.test(name) &&
    name.split('/').every(part => part && part !== '.' && part !== '..'), 'unsafe path: ' + name);
}

function unpack(bytes) {
  const tar = zlib.gunzipSync(bytes, { maxOutputLength: 128 * 1024 * 1024 });
  const entries = new Map();
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const h = tar.subarray(offset, offset + 512);
    if (!h.some(Boolean)) break;
    const field = (start, end) => h.subarray(start, end).toString().replace(/\0+$/, '');
    const octal = (start, end) => {
      const text = field(start, end).trim().replace(/\0$/, '');
      check(/^[0-7]+$/.test(text), 'invalid tar number');
      return parseInt(text, 8);
    };
    const sum = h.reduce((n, b, i) => n + (i >= 148 && i < 156 ? 32 : b), 0);
    check(sum === octal(148, 156), 'bad tar checksum');
    check(h[156] === 48 || h[156] === 0, 'non-file tar entry');
    const prefix = field(345, 500);
    const name = (prefix ? prefix + '/' : '') + field(0, 100);
    safe(name);
    check(name.startsWith('package/'), 'outside package');
    const rel = name.slice(8);
    check(!entries.has(rel), 'duplicate: ' + rel);
    const size = octal(124, 136);
    offset += 512;
    entries.set(rel, tar.subarray(offset, offset + size));
    offset += Math.ceil(size / 512) * 512;
  }
  check(offset + 1024 <= tar.length && !(tar.length % 512) && !tar.subarray(offset).some(Boolean), 'invalid tar ending');
  return entries;
}

function verify() {
  const [, , input, digest] = process.argv;
  check(input, 'usage: verify-package.mjs archive [sha256]');
  const bytes = fs.readFileSync(input);
  if (digest !== undefined) check(crypto.createHash('sha256').update(bytes).digest('hex') === digest.toLowerCase(), 'sha256 mismatch');
  const entries = unpack(bytes);
  const result = spawnSync(npm, [...args, '--dry-run'], { cwd: root, encoding: 'utf8' });
  check(!result.error && result.status === 0, 'npm pack dry-run failed: ' + (result.error || result.stderr));
  const report = JSON.parse(result.stdout);
  check(Array.isArray(report) && report.length === 1 && Array.isArray(report[0]?.files), 'invalid npm report');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
  check(entries.has('package.json') && entries.has('cordis.patch.yml') && (!pkg.dsh?.client || entries.has('client.js')), 'missing bundle files');
  const count = entries.size;
  for (const { path: rel, size } of report[0].files) {
    safe(rel);
    const data = entries.get(rel);
    check(data, 'missing or repeated: ' + rel);
    const file = path.join(root, rel);
    check(fs.lstatSync(file).isFile() && path.relative(root, fs.realpathSync(file)) === rel.split('/').join(path.sep), 'invalid source: ' + rel);
    check(size === data.length && data.equals(fs.readFileSync(file)), 'content mismatch: ' + rel);
    entries.delete(rel);
  }
  check(!entries.size, 'extra files: ' + [...entries.keys()].join(', '));
  console.log('PASS ' + pkg.name + '@' + pkg.version + ': ' + count + ' files');
}

try { verify(); } catch (error) { console.error('FAIL: ' + error.message); process.exitCode = 1; }
