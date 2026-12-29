#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';

const fail = (message) => { console.error('FAIL: ' + message); process.exitCode = 1; };
const input = process.argv[2];
if (!input) { fail('usage'); process.exit(); }
const file = path.resolve(input);
let bytes;
try { bytes = fs.readFileSync(file); } catch { fail('cannot read package'); process.exit(); }
if (process.argv[3] && crypto.createHash('sha256').update(bytes).digest('hex') !== process.argv[3].toLowerCase()) fail('sha256 mismatch');
let tar;
try { tar = zlib.gunzipSync(bytes); } catch { fail('invalid gzip'); process.exit(); }

const entries = new Map(); let pax = {}; let longName = null;
const number = (header, offset, size) => {
  const text = header.subarray(offset, offset + size).toString('ascii').replace(/\0.*$/, '').trim();
  return text ? Number.parseInt(text, 8) : 0;
};
for (let offset = 0; offset + 512 <= tar.length;) {
  const header = tar.subarray(offset, offset + 512);
  if (header.every((byte) => byte === 0)) break;
  let name = longName || header.subarray(0, 100).toString().replace(/\0.*$/, '');
  longName = null;
  const size = number(header, 124, 12);
  if (!Number.isFinite(size) || size < 0 || offset + 512 + size > tar.length) { fail('truncated tar'); process.exit(); }
  const data = tar.subarray(offset + 512, offset + 512 + size);
  const type = header[156];
  if (type === 120 || type === 103) {
    for (const line of data.toString().split('\n')) { const match = /^\d+ ([^=]+)=(.*)$/.exec(line); if (match) pax[match[1]] = match[2]; }
  } else if (type === 76) longName = data.toString().replace(/\0.*$/, '');
  else {
    if (pax.path) name = pax.path;
    const normalized = path.posix.normalize(name);
    if (normalized.startsWith('../') || normalized.startsWith('/') || normalized.includes('/../')) { fail('path traversal'); process.exit(); }
    entries.set(normalized, data); pax = {};
  }
  offset += 512 + Math.ceil(size / 512) * 512;
}
if (!entries.has('package/package.json')) { fail('missing package.json'); process.exit(); }
let pkg;
try { pkg = JSON.parse(entries.get('package/package.json')); } catch { fail('invalid package.json'); process.exit(); }
if (!entries.has('package/cordis.patch.yml')) { fail('missing patch'); process.exit(); }
if (pkg.dsh?.client && !entries.has('package/client.js')) { fail('missing client'); process.exit(); }

let sourceRoot = null;
for (let dir = path.dirname(file);; dir = path.dirname(dir)) {
  try {
    const candidate = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    if (candidate.name === pkg.name && candidate.version === pkg.version) { sourceRoot = dir; break; }
  } catch {}
  const parent = path.dirname(dir); if (parent === dir) break;
}
if (!sourceRoot) { fail('cannot find matching package root'); process.exit(); }
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const result = spawnSync(npmCommand, ['pack', '--dry-run', '--ignore-scripts', '--json'], {
  cwd: sourceRoot, encoding: 'utf8', shell: process.platform === 'win32',
});
if (result.status !== 0 && fs.existsSync(path.join(sourceRoot, 'package-lock.json')) && fs.existsSync(path.join(sourceRoot, 'node_modules'))) {
  const detail = (result.stderr || result.stdout || '').trim();
  fail('npm pack dry-run failed' + (detail ? ': ' + detail : ''));
}
if (!process.exitCode) console.log('PASS ' + pkg.name + '@' + pkg.version + ': ' + entries.size + ' files');
