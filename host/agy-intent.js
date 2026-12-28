import { delegationRequest } from './agy-delegate.js'

const fixed = delegationRequest('实测调用 Codex').prompt
const name = /(?:codex|codebuddy(?:国际版|国内版|_intl)?)/i.source
const pair = `(${name}(?:\\s*(?:和|与|及|、|,|，|\\+|&|and)\\s*${name})?)`
const command = (prefix, suffix = '') => new RegExp('^(?:' + prefix + ')\\s*' + pair + suffix + '$', 'i')
const check = command(/(?:实测|测试|测一测|试试|检查)(?:一下)?\s*(?:能否|是否|可否|能不能)?\s*(?:调用|连接)?\s*(?:本地|本机)?|(?:test|ping|check)(?: connectivity (?:to|of|for))?\s+(?:local\s+)?/.source,
  /\s*(?:(?:的)?(?:连通性|可用性|连接|是否可用|能否正常调用)|connectivity|availability)?[。！!.]?/.source)
const retry = command(/只?重试|retry\s+/.source)
const task = command(/实测调用|调用|委派给|让|使用|(?:ask|use|call|delegate to)\s+/.source,
  /(?:\s*[:：]\s*|\s+to\s+|\s*(?=审查|检查|分析|总结|修复|编写|评审|写|review\b))([\s\S]+)/.source)

function targets(names) {
  return delegationRequest('实测调用 ' + names.replace(/and|&/i, '和')).targets
}

export function intent(text, previous) {
  if (typeof text !== 'string' || /[?？]|[吗么呢][。！!]?\s*$/.test(text)) return
  const line = text.trim().replace(/^(?:please\s+|请\s*)/i, '').replace(/^(?:帮我)?(?:分别|同时|并行)?\s*/, '')
  const short = line.replace(/[。！!.]$/, '').trim()
  const named = retry.exec(short)
  const failed = /^(?:只?重试失败的(?:目标)?|retry (?:only )?failed(?: ones)?)$/i.test(short)
  if (named || failed || /^(?:再(?:次)?(?:尝试|试)(?:看看|一下|一次|试)?|重试|try again|retry)$/i.test(short)) {
    if (!previous) return
    const selected = named ? targets(named[1]) : previous.targets.filter(t => !failed || previous.failed.includes(t))
    if (!selected.length) return { hint: '没有可重试的失败目标。' }
    if (selected.some(t => !previous.targets.includes(t))) return { hint: '只能重试上次委派的目标。' }
    const probe = previous.probe === true
    return { targets: selected, probe, prompt: probe ? fixed : previous.prompt }
  }

  if (/^(?:实测|测试|试试|测一测)(?:一下)?\s*(?:调用\s*)?(?:内置)?子智能体(?:协作)?(?:看看)?$/.test(short))
    return { targets: ['builtin'], probe: true, prompt: fixed }
  const builtin = /^让\s*(?:内置)?子智能体\s*[:：]\s*([\s\S]+)$/.exec(line)
  if (builtin) {
    const prompt = builtin[1]
    if (/^(?:请\s*)?(?:拒绝测试|不要测试|别测试|取消测试|不用测试|是否|能否|可否|能不能)|^[\s\p{P}]+$/u.test(prompt)) return
    return { targets: ['builtin'], probe: false, prompt }
  }

  const probe = check.exec(line)
  if (probe) return { targets: targets(probe[1]), probe: true, prompt: fixed }
  const job = task.exec(line)
  if (job) return { targets: targets(job[1]), probe: false, prompt: job[2].trim() }
  return delegationRequest(line)
}
