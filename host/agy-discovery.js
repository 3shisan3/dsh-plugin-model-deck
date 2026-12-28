import { delegationRequest } from './agy-delegate.js'

const labels = { builtin: 'DSH 内置子智能体', codex: 'Codex', codebuddy_intl: 'CodeBuddy 国际版', codebuddy: 'CodeBuddy 国内版' }
const ids = Object.keys(labels)

function blocked(health, id) {
  if (!health?.active) return '父会话未匹配'
  if (!health.fullAccess) return '权限不足'
  const item = health.targets?.[id]
  if (!item?.registered) return '后端缺失或未注册'
  if (!item.visible) return '工具不可见'
  if (!item.independent) return '非独立后端'
  if (item.configured === false || (id === 'builtin' && !item.configured)) return '未配置'
}

export function catalog(health) {
  return ids.filter(id => !blocked(health, id))
}

const local = [
  /^(?:测试|检查|看看|列出|查看|查询)?(?:一下|下)?(?:你)?(?:现在|目前)?(?:能|可以)?(?:调(?:用)?|使用|委派给?|有)?哪些(?:可用的?)?(?:子智能体|委派通道|外部cli)(?:可用)?$/i,
  /^(?:检查|测试|查看|列出|查询)(?:一下|下)?(?:可用的?)?委派通道(?:状态)?$/,
  /^(?:list|check|test|show) (?:the )?(?:available )?(?:delegation channels?|sub-?agents)$/i,
  /^(?:(?:test|check) )?(?:which|what) sub-?agents (?:can you (?:call|use|invoke|delegate to)|are available)$/i,
]
const external = /^(?:(?:试试|试|测试|实测|检查|调用|用)(?:一下|下)?(?:调用)?(?:本地|本机)?外部(?:cli|命令行|子智能体)(?:看看|吧|的?连通性)?|(?:try|test|check|probe|use) (?:an? |the )?external (?:clis?|sub-?agents?)(?: connectivity)?)$/i

export function discovery(text, health) {
  if (typeof text !== 'string' || text.length > 160) return
  const line = text.trim().replace(/^(?:please\s+|请\s*)?(?:帮我)?/i, '').trim()
    .replace(/[。！!.?？]$/, '').trim().replace(/\s+/g, ' ')
  const query = /[一-龥]/.test(line) ? line.replaceAll(' ', '') : line
  const header = '仅检查本地能力，未调用模型，未实测连通性。'
  const report = keys => keys.map(id => labels[id] + '：' + (blocked(health, id) || '可选')).join('；')
  if (local.some(pattern => pattern.test(query))) return { hint: header + report(ids) }
  if (!external.test(query)) return
  const choices = catalog(health).filter(id => id !== 'builtin')
  if (!choices.length) return { hint: header + '没有可用的外部 CLI。' + report(ids.slice(1)) }
  return { choices, hint: header + '要测试哪个外部 CLI？请直接回复名称：' + choices.map(id => labels[id]).join('、') +
    '。确认后将发送固定 OK 探测，可能消耗额度或产生费用。' }
}

// The caller supplies only the immediately preceding offer, never arbitrary history.
export function selection(text, choices) {
  if (typeof text !== 'string' || !Array.isArray(choices) || /[\r\n]/.test(text)) return
  const name = text.trim().replace(/^(?:用\s*|选择\s*|use\s+|choose\s+)/i, '').replace(/[。！!.]$/, '').trim()
  const id = /^codex$/i.test(name) ? 'codex' : /^codebuddy *(?:国内版|china|cn)$/i.test(name) ? 'codebuddy' :
    /^codebuddy(?: *(?:国际版|international|intl)|_intl)$/i.test(name) ? 'codebuddy_intl' : undefined
  if (!id || !choices.includes(id)) return
  return delegationRequest('实测调用 ' + labels[id].replaceAll(' ', ''))
}
