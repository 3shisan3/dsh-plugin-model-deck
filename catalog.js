/**
 * 模型预设目录：仅收录提供 OpenAI Chat Completions 兼容接口的服务。
 *
 * 约定：
 * - baseUrl 为公开官方「根地址」，已含版本路径（如 /v1），不追加 /chat/completions；
 *   客户端通常以 `${baseUrl}/chat/completions` 拼接。
 * - 远程服务一律 HTTPS，HTTP 仅用于本机推理服务（127.0.0.1）。
 * - 不含任何密钥、令牌、账号或本机绝对路径。
 * - models 为调用示例（部分服务允许任意已拉取/已部署模型），非穷举、非官方保证。
 * - 本目录不覆盖订阅制 Agent、非该协议的 API 或需要额外转换层的服务。
 */

/** @typedef {{ id: string, name: string, group: '国内'|'国际'|'聚合'|'本地'|'自定义', baseUrl: string, models: string[], keywords: string }} Preset */

/** @type {Preset[]} */
export const presets = [
  // ── 国内 ────────────────────────────────────────────────────────────────
  {
    id: 'zhipu',
    name: '智谱 AI',
    group: '国内',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    models: ['glm-4.6', 'glm-4.5-air'],
    keywords: '智谱 智谱AI GLM ChatGLM 清华 大模型 国产',
  },
  {
    id: 'dashscope',
    name: '阿里云百炼（通义千问）',
    group: '国内',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: ['qwen3-max', 'qwen-plus', 'qwen-turbo'],
    keywords: '阿里 阿里云 百炼 通义 通义千问 千问 Qwen DashScope 兼容模式',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek 深度求索',
    group: '国内',
    baseUrl: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    keywords: '深度求索 DeepSeek V3 R1 推理 国产 官方',
  },
  {
    id: 'moonshot',
    name: '月之暗面 Kimi',
    group: '国内',
    baseUrl: 'https://api.moonshot.cn/v1',
    models: ['kimi-k2-0905-preview', 'moonshot-v1-8k'],
    keywords: '月之暗面 Kimi Moonshot 长文本 国产',
  },
  {
    id: 'siliconflow',
    name: '硅基流动 SiliconFlow',
    group: '国内',
    baseUrl: 'https://api.siliconflow.cn/v1',
    models: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen3-8B'],
    keywords: '硅基流动 SiliconFlow 聚合 开源模型 推理加速',
  },
  {
    id: 'volcengine',
    name: '火山方舟（豆包）',
    group: '国内',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    models: ['doubao-seed-1-6', 'doubao-1-5-pro-32k'],
    keywords: '字节 火山引擎 火山方舟 豆包 Doubao Ark 国产',
  },
  {
    id: 'hunyuan',
    name: '腾讯混元',
    group: '国内',
    baseUrl: 'https://api.hunyuan.cloud.tencent.com/v1',
    models: ['hunyuan-turbos-latest', 'hunyuan-lite'],
    keywords: '腾讯 混元 Hunyuan 元宝 国产',
  },
  {
    id: 'spark',
    name: '讯飞星火',
    group: '国内',
    baseUrl: 'https://spark-api-open.xf-yun.com/v1',
    models: ['generalv3.5', '4.0Ultra', 'spark-lite'],
    keywords: '讯飞 星火 Spark 科大讯飞 国产',
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    group: '国内',
    baseUrl: 'https://api.minimax.chat/v1',
    models: ['MiniMax-M1', 'MiniMax-Text-01'],
    keywords: 'MiniMax 稀宇 海螺 abab 国产',
  },
  {
    id: 'qianfan',
    name: '百度智能云千帆（文心）',
    group: '国内',
    baseUrl: 'https://qianfan.baidubce.com/v2',
    models: ['ernie-4.5-turbo-128k', 'ernie-speed-128k'],
    keywords: '百度 千帆 文心 ERNIE 智能云 国产',
  },

  // ── 国际 ────────────────────────────────────────────────────────────────
  {
    id: 'openai',
    name: 'OpenAI',
    group: '国际',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4.1', 'o4-mini'],
    keywords: 'OpenAI GPT ChatGPT o系列 官方 海外',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    group: '国际',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
    keywords: 'Anthropic Claude 克劳德 官方 海外 兼容层',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    group: '国际',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: ['gemini-2.5-pro', 'gemini-2.5-flash'],
    keywords: 'Google 谷歌 Gemini 双子星 AI Studio 官方 海外',
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    group: '国际',
    baseUrl: 'https://api.mistral.ai/v1',
    models: ['mistral-large-latest', 'codestral-latest'],
    keywords: 'Mistral 米斯特拉尔 Codestral 欧洲 海外',
  },
  {
    id: 'xai',
    name: 'xAI Grok',
    group: '国际',
    baseUrl: 'https://api.x.ai/v1',
    models: ['grok-4', 'grok-3-mini'],
    keywords: 'xAI Grok 马斯克 海外',
  },
  {
    id: 'groq',
    name: 'Groq',
    group: '国际',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['llama-3.3-70b-versatile', 'qwen/qwen3-32b'],
    keywords: 'Groq LPU 低延迟 开源模型 海外',
  },

  // ── 聚合 ────────────────────────────────────────────────────────────────
  {
    id: 'openrouter',
    name: 'OpenRouter',
    group: '聚合',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-sonnet-4', 'google/gemini-2.5-flash'],
    keywords: 'OpenRouter 聚合 路由 多模型 统一网关',
  },
  {
    id: 'together',
    name: 'Together AI',
    group: '聚合',
    baseUrl: 'https://api.together.xyz/v1',
    models: ['meta-llama/Llama-3.3-70B-Instruct-Turbo', 'Qwen/Qwen2.5-72B-Instruct-Turbo'],
    keywords: 'Together 聚合 开源模型 推理 托管',
  },
  {
    id: 'fireworks',
    name: 'Fireworks AI',
    group: '聚合',
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    models: ['accounts/fireworks/models/llama-v3p3-70b-instruct'],
    keywords: 'Fireworks 聚合 推理 托管 开源模型',
  },
  {
    id: 'github-models',
    name: 'GitHub Models',
    group: '聚合',
    baseUrl: 'https://models.github.ai/inference',
    models: ['gpt-4o-mini', 'gpt-4.1'],
    keywords: 'GitHub Models 聚合 多厂商 试用',
  },

  // ── 本地 ────────────────────────────────────────────────────────────────
  {
    id: 'ollama',
    name: 'Ollama',
    group: '本地',
    baseUrl: 'http://127.0.0.1:11434/v1',
    models: ['llama3.2', 'qwen2.5:7b', 'deepseek-r1:7b'],
    keywords: 'Ollama 本地 离线 私有 自托管',
  },
  {
    id: 'lmstudio',
    name: 'LM Studio',
    group: '本地',
    baseUrl: 'http://127.0.0.1:1234/v1',
    models: ['local-model'],
    keywords: 'LM Studio 本地 桌面 GUI 离线 私有',
  },
  {
    id: 'vllm',
    name: 'vLLM',
    group: '本地',
    baseUrl: 'http://127.0.0.1:8000/v1',
    models: ['Qwen/Qwen2.5-7B-Instruct'],
    keywords: 'vLLM 本地 推理引擎 自托管 GPU',
  },
  {
    id: 'llamacpp',
    name: 'llama.cpp',
    group: '本地',
    baseUrl: 'http://127.0.0.1:8080/v1',
    models: ['local-model'],
    keywords: 'llama.cpp GGUF 本地 CPU 离线',
  },
  {
    id: 'xinference',
    name: 'Xinference',
    group: '本地',
    baseUrl: 'http://127.0.0.1:9997/v1',
    models: ['qwen2.5-instruct'],
    keywords: 'Xinference 本地 模型服务 自托管 推理',
  },

  // ── 自定义 ──────────────────────────────────────────────────────────────
  {
    id: 'custom',
    name: '自定义端点',
    group: '自定义',
    baseUrl: '',
    models: [],
    keywords: '自定义 自建 私有 网关 代理 中转 手动填写',
  },
];
