import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
const win = process.platform === 'win32';
const cli = path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const npm = win ? process.execPath : 'npm';
const args = [...(win ? [cli] : []), 'pack', '--ignore-scripts', '--json', '--offline'];

test('verify external npm archive against script project', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-pack-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, 'source');
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  const script = path.join(root, 'scripts/verify-package.mjs');
  fs.copyFileSync(new URL('../scripts/verify-package.mjs', import.meta.url), script);
  const manifest = path.join(root, 'package.json');
  fs.writeFileSync(manifest, JSON.stringify({ name: 'pack-test', version: '1.0.0', files: ['cordis.patch.yml', '*.bin'] }));
  fs.writeFileSync(path.join(root, 'cordis.patch.yml'), 'ok');
  const binary = path.join(root, 'a.bin');
  fs.writeFileSync(binary, Buffer.from([0, 255]));
  const pack = spawnSync(npm, [...args, '--pack-destination', dir], { cwd: root, encoding: 'utf8' });
  assert.equal(pack.status, 0, pack.stderr);
  const file = path.join(dir, JSON.parse(pack.stdout)[0].filename);
  const bytes = fs.readFileSync(file);
  function run(error, ...params) {
    const result = spawnSync(process.execPath, [script, file, ...params], { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, error ? 1 : 0, result.stderr);
    if (error) assert.match(result.stderr, error);
  }
  run(null, crypto.createHash('sha256').update(bytes).digest('hex'));
  run(/sha256/, '0'.repeat(64));
  const tar = zlib.gunzipSync(bytes);
  const first = tar.subarray(0, 1024); // All fixture files fit in one data block.
  function reject(data, error) { fs.writeFileSync(file, zlib.gzipSync(data)); run(error); }
  reject(Buffer.concat([first, tar]), /duplicate/);
  reject(tar.subarray(1024), /missing/);
  for (const [name, type, error] of [['package/../bad', 48, /unsafe/], ['package/link', 50, /non-file/], ['package/extra', 48, /extra/]]) {
    const block = Buffer.from(first);
    block.fill(0, 0, 100).write(name);
    block[156] = type;
    block.fill(32, 148, 156);
    const sum = block.subarray(0, 512).reduce((a, b) => a + b, 0);
    block.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
    reject(Buffer.concat([block, tar]), error);
  }
  fs.writeFileSync(file, 'bad');
  run(/FAIL/);
  fs.writeFileSync(file, bytes);
  fs.writeFileSync(binary, Buffer.from([0, 254]));
  run(/content mismatch/);
  fs.writeFileSync(manifest, '{');
  run(/dry-run failed/);
});
