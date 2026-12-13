import {readFile} from 'node:fs/promises'
import {homedir} from 'node:os'
import {join} from 'node:path'

// Unknown limits are provisional planning budgets, not vendor guarantees.
export const apiFallback = 131072
export const validWindow = n => Number.isSafeInteger(n) && n >= 1024 && n <= 100000000

// The CLI advertises model IDs, but not all releases include their default window.
// Do not use max_context_window: it may require an explicit extended-context opt-in.
export async function codexWindows(models, home = process.env.CODEX_HOME || join(homedir(), '.codex')) {
  let rows = []
  try {
    const cache = JSON.parse(await readFile(join(home, 'models_cache.json'), 'utf8'))
    if (Array.isArray(cache.models)) rows = cache.models
  } catch { /* missing or partially written catalog: use a conservative budget */ }
  return models.map(model => {
    const row = rows.find(x => x?.slug === model.id)
    const size = [model.contextWindow,row?.context_window].find(validWindow)
    const pct = row?.effective_context_window_percent
    const ratio = Number.isInteger(pct) && pct >= 50 && pct <= 100 ? pct : 95
    return {...model, contextWindow:size ? Math.floor(size * ratio / 100) : 131072, estimated:!size}
  })
}
