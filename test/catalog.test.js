import test from 'node:test';
import assert from 'node:assert/strict';

import { presets } from '../catalog.js';

const GROUPS = ['国内', '国际', '聚合', '本地', '自定义'];
const KEYS = ['id', 'name', 'group', 'baseUrl', 'models', 'keywords'];

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const httpsRoot = /^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+(?::\d{2,5})?(?:\/[A-Za-z0-9._-]+)*$/;
const localRoot = /^http:\/\/(?:127\.0\.0\.1|localhost):\d{2,5}\/v1$/;

test('presets 导出为数组且条目数量充足', () => {
  assert.ok(Array.isArray(presets), 'presets 必须是数组');
  assert.ok(presets.length >= 24, `预设至少 24 条，实际 ${presets.length}`);
});

test('每条预设结构完整、字段类型正确', () => {
  for (const preset of presets) {
    assert.ok(preset && typeof preset === 'object', '预设必须是对象');
    assert.deepEqual(Object.keys(preset).sort(), [...KEYS].sort(), `${preset.id}: 字段集合不符`);

    assert.equal(typeof preset.id, 'string', `${preset.id}: id 必须是字符串`);
    assert.ok(preset.id.length > 0 && preset.id.trim() === preset.id, `${preset.id}: id 不可为空或含首尾空白`);

    assert.equal(typeof preset.name, 'string', `${preset.id}: name 必须是字符串`);
    assert.ok(preset.name.trim().length > 0, `${preset.id}: name 不可为空`);

    assert.ok(GROUPS.includes(preset.group), `${preset.id}: group 取值非法 -> ${preset.group}`);

    assert.equal(typeof preset.baseUrl, 'string', `${preset.id}: baseUrl 必须是字符串`);
    assert.equal(typeof preset.keywords, 'string', `${preset.id}: keywords 必须是字符串`);
    assert.ok(preset.keywords.trim().length > 0, `${preset.id}: keywords 不可为空`);

    assert.ok(Array.isArray(preset.models), `${preset.id}: models 必须是数组`);
    for (const model of preset.models) {
      assert.equal(typeof model, 'string', `${preset.id}: 模型名必须是字符串`);
      assert.ok(model.trim().length > 0 && model.trim() === model, `${preset.id}: 模型名 "${model}" 非法`);
    }
  }
});

test('id 为唯一英文 slug，name 与 baseUrl 不重复', () => {
  const seenId = new Set();
  const seenName = new Set();
  const seenUrl = new Set();

  for (const preset of presets) {
    assert.match(preset.id, slug, `${preset.id}: id 必须是小写英文 slug`);
    assert.ok(!seenId.has(preset.id), `重复 id: ${preset.id}`);
    seenId.add(preset.id);

    assert.ok(!seenName.has(preset.name), `重复 name: ${preset.name}`);
    seenName.add(preset.name);

    if (preset.baseUrl !== '') {
      assert.ok(!seenUrl.has(preset.baseUrl), `重复 baseUrl: ${preset.baseUrl}`);
      seenUrl.add(preset.baseUrl);
    }
  }
});

test('远程服务为 HTTPS 官方根地址，不含 /chat/completions、凭据或本机地址', () => {
  for (const preset of presets) {
    if (preset.group === '自定义') continue;

    const url = preset.baseUrl;
    if (preset.group === '本地') {
      assert.match(url, localRoot, `${preset.id}: 本地地址应形如 http://127.0.0.1:<port>/v1`);
      assert.ok(!url.endsWith('/'), `${preset.id}: baseUrl 不可带结尾斜杠`);
      continue;
    }

    assert.match(url, httpsRoot, `${preset.id}: 远程地址必须是合法 HTTPS 根地址 -> ${url}`);
    assert.ok(url.startsWith('https://'), `${preset.id}: 远程服务必须使用 HTTPS`);
    assert.ok(!url.endsWith('/'), `${preset.id}: baseUrl 不可带结尾斜杠`);
    assert.ok(!/\/chat\/completions/i.test(url), `${preset.id}: baseUrl 不应包含 /chat/completions`);
    assert.ok(!/\/completions$/i.test(url), `${preset.id}: baseUrl 不应包含 /completions`);
    assert.ok(!/[?#]/.test(url), `${preset.id}: baseUrl 不应带查询串或锚点`);
    assert.ok(!/(127\.0\.0\.1|localhost|0\.0\.0\.0)/i.test(url), `${preset.id}: 远程服务不应指向本机`);
    assert.ok(!/sk-[A-Za-z0-9]{8,}|[?&](?:key|token|api_key)=|@/i.test(url), `${preset.id}: baseUrl 不应包含凭据`);
  }
});

test('models 为去重后的示例列表，自定义预设可为空', () => {
  for (const preset of presets) {
    const unique = new Set(preset.models);
    assert.equal(unique.size, preset.models.length, `${preset.id}: models 存在重复项`);

    if (preset.group === '自定义') {
      assert.equal(preset.models.length, 0, `${preset.id}: 自定义预设不应写死模型`);
    } else {
      assert.ok(preset.models.length > 0, `${preset.id}: 非自定义预设至少需要一个模型示例`);
    }

    for (const model of preset.models) {
      assert.ok(!/^https?:\/\//i.test(model), `${preset.id}: models 里不应出现 URL`);
      assert.ok(!/sk-[A-Za-z0-9]{8,}|[?&](?:key|token)=/i.test(model), `${preset.id}: models 不应包含凭据`);
    }
  }
});

test('分组齐全且各有最低数量（国内、海外、聚合、本地、自定义）', () => {
  const counts = Object.fromEntries(GROUPS.map((group) => [group, 0]));
  for (const preset of presets) counts[preset.group] += 1;

  assert.ok(counts['国内'] >= 6, `国内预设不足：${counts['国内']}`);
  assert.ok(counts['国际'] >= 4, `国际预设不足：${counts['国际']}`);
  assert.ok(counts['聚合'] >= 3, `聚合预设不足：${counts['聚合']}`);
  assert.ok(counts['本地'] >= 3, `本地预设不足：${counts['本地']}`);
  assert.equal(counts['自定义'], 1, `自定义预设应恰好 1 条，实际 ${counts['自定义']}`);
});

test('关键服务商齐备（智谱、千问、DeepSeek、Kimi、硅基、OpenRouter、Ollama、LM Studio）', () => {
  const ids = new Set(presets.map((preset) => preset.id));
  for (const id of ['zhipu', 'dashscope', 'deepseek', 'moonshot', 'siliconflow', 'openrouter', 'ollama', 'lmstudio']) {
    assert.ok(ids.has(id), `缺少预设：${id}`);
  }
});

test('自定义预设契约：id=custom、baseUrl 为空、等待用户填写', () => {
  const custom = presets.find((preset) => preset.id === 'custom');
  assert.ok(custom, '缺少 custom 预设');
  assert.equal(custom.group, '自定义');
  assert.equal(custom.baseUrl, '');
  assert.deepEqual(custom.models, []);
});

test('keywords 为可检索的纯文本标签', () => {
  for (const preset of presets) {
    assert.ok(!/^https?:\/\//i.test(preset.keywords), `${preset.id}: keywords 不应是 URL`);
    assert.ok(!/sk-[A-Za-z0-9]{8,}/i.test(preset.keywords), `${preset.id}: keywords 不应包含凭据`);
    assert.ok(preset.keywords.split(/\s+/).length >= 2, `${preset.id}: keywords 至少包含两个标签`);
  }
});
