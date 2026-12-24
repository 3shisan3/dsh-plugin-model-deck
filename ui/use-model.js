import React from 'react'

// Read the raw model directory (never the subscriptions view that normalizes
// the legacy deck-codex alias) so routing and status match reality.
export function useRawCurrentModel(models, sessionId) {
  const modelsRef = React.useRef(models)
  modelsRef.current = models
  const [model, setModel] = React.useState(null)
  React.useEffect(() => {
    let alive = true
    let directory
    try {
      const source = modelsRef.current
      const service = typeof source === 'function' ? source() : source
      directory = service?.directoryFor?.(sessionId)
    } catch {
      directory = null
    }
    if (!directory) {
      setModel(null)
      return
    }
    const read = () => {
      try {
        const current = directory.store?.getSnapshot?.()?.current ?? null
        if (alive) setModel(current)
      } catch {
        if (alive) setModel(null)
      }
    }
    read()
    let unsubscribe
    try { unsubscribe = directory.store?.subscribe?.(read) } catch {}
    try { Promise.resolve(directory.load?.()).then(read, () => {}) } catch {}
    return () => {
      alive = false
      try { unsubscribe?.() } catch {}
    }
  }, [sessionId])
  return model
}
