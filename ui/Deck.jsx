import React from 'react'

const custom = { id: 'custom', name: '', baseUrl: '', models: [] }

function groupName(group, t) {
  if (/^(cn|china|domestic)$/i.test(group)) return t('domestic')
  if (/^(intl|international|global|overseas|foreign|us)$/i.test(group)) return t('global')
  if (/^local$/i.test(group)) return t('local')
  return group || t('other')
}

function matches(query, ...fields) {
  const text = fields.join(' ').toLowerCase()
  return query.trim().toLowerCase().split(/\s+/).every(part => text.includes(part))
}

function groups(items, classify, t) {
  const result = new Map()
  for (const item of items) {
    const name = groupName(classify(item), t)
    if (!result.has(name)) result.set(name, [])
    result.get(name).push(item)
  }
  return [...result]
}

function newProvider(preset, providers) {
  let name = preset.id === custom.id ? '' : preset.name
  for (let n = 2; name && providers.some(p => p.name === name); n++) {
    name = `${preset.name} ${n}`
  }
  return { preset: preset.id, name, baseUrl: preset.baseUrl, hidden: false, models: [] }
}

function urlProblem(value, hasKey, t) {
  let url
  try {
    url = new URL(value)
  } catch {
    return t('urlRequired')
  }
  if (!/^https?:\/\//i.test(value) || /[\s\\?#]/.test(value) || url.username || url.password) {
    return t('urlInvalid')
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol === 'http:' && !local) return t('https')
  if (/\/chat\/completions(?:\/|$)/i.test(url.pathname)) {
    return t('path')
  }
  if (!local && !hasKey) return t('required')
}

function savePayload(revision, draft, key) {
  const { id, name, preset, baseUrl, hidden, models } = draft
  const provider = { name: name.trim(), preset, baseUrl: baseUrl.trim(), hidden, models }
  if (id != null) provider.id = id
  const payload = { action: 'save', revision, provider }
  if (key?.trim()) payload.key = key.trim()
  if (draft.clearKey && !payload.key) payload.clearKey = true
  return payload
}

function appendModel(models, id) {
  if (!id || models.some(m => m.id === id)) return models
  return [...models, { id, hidden: false }]
}

function toggleModel(models, id) {
  return models.map(m => m.id === id ? { ...m, hidden: !m.hidden } : m)
}

function Icon({ name }) {
  const paths = {
    plus: 'M4 12h16M12 4v16',
    back: 'M10 5l-7 7 7 7M3 12h18',
    next: 'M9 5l7 7-7 7',
    tick: 'M4 12l5 5L20 6',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    stack: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    refresh: 'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
  }
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}

function Button({ children, ...props }) {
  return <button type="button" {...props}>{children}</button>
}

function Search({ value, setValue, label }) {
  return <label className="finder line">
    <Icon name="search" />
    <input type="search" placeholder={label} aria-label={label} value={value}
      onChange={event => setValue(event.target.value)} />
  </label>
}

function Catalog({ t, presets, choose, cancel }) {
  const [query, setQuery] = React.useState('')
  const found = presets.filter(p => p.id !== custom.id && matches(query,
    p.name, p.id, p.keywords, groupName(p.group, t), p.baseUrl, ...p.models))
  return <>
    <div className="line wrap">
      <Button className="plain" onClick={cancel}><Icon name="back" />{t('back')}</Button>
      <strong className="grow title">{t('addProvider')}</strong>
      <Button onClick={() => choose(custom)}><Icon name="plus" />{t('custom')}</Button>
    </div>
    <Search value={query} setValue={setQuery} label={t('search')} />
    <div className="note">{t('presets')}</div>
    {!found.length && <div className="empty">{t('noPreset')}</div>}
    {groups(found, p => p.group, t).map(([group, entries]) => <div key={group}>
      <div className="caption">{group} · {entries.length}</div>
      <div className="directory">
        {entries.map(p => <Button className="plain option" key={p.id} onClick={() => choose(p)}>
          <span className="grow"><strong>{p.name}</strong>
            <span className="note clip">{(query.trim() && p.models.some(id=>matches(query,id)) ? p.models.filter(id=>matches(query,id)) : p.models).slice(0, 2).join(' · ') || p.baseUrl}</span>
          </span><Icon name="next" />
        </Button>)}
      </div>
    </div>)}
  </>
}

function Editor({ t, initial, preset, cancel, save, remove, error, busy }) {
  const [draft, setDraft] = React.useState(initial)
  const [input, setInput] = React.useState('')
  const [confirm, setConfirm] = React.useState(false)
  const [issue, setIssue] = React.useState('')
  const secret = React.useRef(null)
  const editing = initial.id != null
  const changed = editing && draft.baseUrl.trim() !== initial.baseUrl
  const { models } = draft
  const pending = input.trim()
  const selected = new Set(models.map(m => m.id))
  const duplicate = selected.has(pending)
  const examples = [...new Set(preset.models)]

  function patch(fields) {
    setIssue('')
    setDraft({ ...draft, ...fields })
  }

  function add() {
    if (!pending || duplicate) return
    patch({ models: appendModel(models, pending) })
    setInput('')
  }

  function submit() {
    const key = secret.current.value.trim()
    const next = appendModel(models, pending)
    const problem = (!draft.name.trim() && t('nameRequired'))
      || urlProblem(draft.baseUrl.trim(), key || (!changed && initial.hasKey && !draft.clearKey), t)
      || (!next.length && t('one'))
    if (problem) return setIssue(problem)
    save({ ...draft, models: next }, key)
  }

  return <>
    <div className="line wrap">
      <Button className="plain" onClick={cancel}><Icon name="back" />{t('back')}</Button>
      <strong className="title grow">{editing ? t('editProvider') : t('addProvider')}</strong>
      <span className="note">{preset.id === custom.id ? t('custom') : preset.name}{initial.hidden && t('hiddenTag')}</span>
    </div>
    <label>{t('base')}
      <input className="mono" value={draft.baseUrl} spellCheck={false} autoComplete="off"
        placeholder="https://example.com/v1" onChange={e => {
          secret.current.value = ''
          patch({ baseUrl: e.target.value })
        }} />
      <span className="note">{t('baseHint')}</span>
      {changed && <span className="danger">{t('changed')}</span>}
    </label>
    <div className="fields">
      <label>{t('provider')}
        <input value={draft.name} placeholder={t('name')} onChange={e => patch({ name: e.target.value })} />
      </label>
      <label>{t('key')}
        <input type="password" ref={secret} autoComplete="new-password" spellCheck={false} onChange={() => setIssue('')}
          placeholder={changed ? t('keyHint') : initial.hasKey ? t('keep') : t('keyHint')} />
      </label>
    </div>
    {initial.hasKey && !changed && !urlProblem(draft.baseUrl.trim(), false, t) && <label><input type="checkbox" checked={!!draft.clearKey} onChange={e=>patch({clearKey:e.target.checked})}/>{t('clear')}</label>}
    <div className="line rule wrap">
      <strong>{t('models')}{models.length}</strong>
      <span className="note">{t('hideHint')}</span>
    </div>
    {examples.length > 0 && <div className="line wrap samples">
      <span className="note">{t('examples')}</span>
      {examples.map(id => <Button key={id} aria-pressed={selected.has(id)} onClick={() => patch({
        models: selected.has(id) ? models.filter(m => m.id !== id) : appendModel(models, id),
      })}>
        <Icon name={selected.has(id) ? 'tick' : 'plus'} /><span>{id}</span>
      </Button>)}
    </div>}
    <div className="line">
      <input className="mono grow" placeholder={t('idHint')} aria-label={t('id')}
        spellCheck={false} value={input} onChange={e => setInput(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            add()
          }
        }} />
      <Button disabled={!pending || duplicate} onClick={add}>{duplicate ? t('added') : t('addModel')}</Button>
    </div>
    {models.length > 0 ? <div>{models.map(m => <div className="line row" key={m.id}>
      <span className={'grow mono' + (m.hidden ? ' muted' : '')}>{m.id}{m.hidden && t('hiddenTag')}</span>
      <label className="note">{t('tokens')} <input type="number" min={1024} max={100000000} placeholder={t('estimate')} style={{width:132}}
        aria-label={`${m.id} ${t('context')}`} value={m.contextWindow ?? ''} onChange={e=>{
          const contextWindow=e.target.value===''?undefined:Number(e.target.value)
          patch({models:models.map(row=>row.id===m.id?{...row,contextWindow}:row)})
        }} /></label>
      <Button className="plain" onClick={() => patch({ models: toggleModel(models, m.id) })}>
        {m.hidden ? t('restore') : t('hide')}
      </Button>
      <Button className="plain danger" aria-label={`${t('deleteModel')} ${m.id}`}
        onClick={() => patch({ models: models.filter(item => item.id !== m.id) })}>{t('delete')}</Button>
    </div>)}</div> : <div className="note">
      {editing ? t('keepOne') : t('choose')}
    </div>}
    {(issue || error) && <div role="alert" className="danger">{issue || error}</div>}
    {confirm ? <div className="line rule wrap" role="alert">
      <span className="grow">{t('warning', { name: initial.name })}</span>
      <Button onClick={() => setConfirm(false)}>{t('cancel')}</Button>
      <Button className="danger" onClick={() => remove(initial.id)}>{t('confirm')}</Button>
    </div> : <div className="line rule wrap">
      <div className="grow">{editing && <Button className="plain danger" onClick={() => { setIssue(''); setConfirm(true) }}>{t('remove')}</Button>}</div>
      <Button onClick={cancel}>{t('cancel')}</Button>
      <Button className="primary" onClick={submit} disabled={!models.length && !pending}>
        {busy ? t('saving') : t('save')}
      </Button>
    </div>}
  </>
}

function Library({ data, busy, error, refresh, ...props }) {
  const { t } = props
  return <>

    <fieldset disabled={busy} aria-busy={busy}>
      {error && <div className="line wrap" role="alert">
        <span className="danger grow">{error}</span><Button onClick={refresh}>{t('reload')}</Button>
      </div>}
      {data ? <Providers {...props} providers={data.providers} refresh={refresh} />
        : busy && <div className="note" role="status">{t('loading')}</div>}
    </fieldset>
  </>
}

function Providers({ t, providers, presets, add, edit, update, refresh, hidden, switchView, status }) {
  const [query, setQuery] = React.useState('')
  const catalog = new Map(presets.map(p => [p.id, p]))
  const mine = providers.filter(p => !p.hidden)
  const archived = providers.filter(p => p.hidden || p.models.some(m => m.hidden))
  const found = (hidden ? archived : mine).filter(p => {
    const preset = catalog.get(p.preset)
    return matches(query, p.name, p.baseUrl, preset?.name, preset?.keywords, groupName(preset?.group, t),
      ...p.models.filter(m => !hidden || p.hidden || m.hidden).map(m => m.id))
  })

  return <>
    <div className="line wrap">
      <div className="line tabs" role="group" aria-label={t('showProviders')}>
        <Button className="plain" aria-pressed={!hidden} onClick={() => switchView(false)}>{t('providers')} {mine.length}</Button>
        <Button className="plain" aria-pressed={hidden} onClick={() => switchView(true)}>{t('hidden')} {archived.length}</Button>
      </div>
      <Button className="primary" onClick={add}><Icon name="plus" />{t('addProvider')}</Button>
    </div>
    <div className="line">
      <Search value={query} setValue={setQuery} label={t('find')} />
      <Button className="plain" aria-label={t('refresh')} title={t('refresh')} onClick={refresh}><Icon name="refresh" /></Button>
    </div>
    {status && <div className="note" role="status">{status}</div>}
    {!found.length ? <div className="empty">
      <Icon name="stack" />
      {query.trim() ? t('noneFound') : hidden ? t('noneHidden') : t('noneVisible')}
    </div> : <>
      <div className="note">{hidden
        ? t('restoreHint')
        : t('hiddenHint')}</div>
      {groups(found, p => catalog.get(p.preset)?.group, t).map(([group, items]) => <div key={group}>
        <div className="caption">{group} · {items.length}</div>
        {items.map(p => {
          const concealed = p.models.filter(m => m.hidden)
          const visible = p.models.filter(m => !m.hidden)
          const partial = hidden && !p.hidden
          return <div className="entry" key={p.id}>
            <div className="line wrap">
              <div className="grow summary">
                <strong>{p.name}</strong>
                <span className="note">{p.hidden ? t('providerHidden') : `${visible.length}/${p.models.length} ${t('visible')}`}</span>
                <div className="clip note">{p.baseUrl}</div>
              </div>
              <div className="line">
                <Button onClick={() => edit(p)}>{t('edit')}</Button>
                {!partial && <Button className="plain" onClick={() => update({ ...p, hidden: !p.hidden },
                  p.hidden ? t('restored') : t('undo'))}>{p.hidden ? t('restore') : t('hide')}</Button>}
              </div>
            </div>
            {partial ? concealed.map(m => <div className="line" key={m.id}>
              <span className="mono muted grow">{m.id}</span>
              <Button className="plain" onClick={() => update({ ...p, models: toggleModel(p.models, m.id) }, t('modelRestored'))}>{t('restoreModel')}</Button>
            </div>) : <div className="line wrap samples">
              {p.models.map(m => <span className={m.hidden ? 'muted' : ''} key={m.id}>{m.id}{m.hidden && t('hiddenTag')}</span>)}
            </div>}
          </div>
        })}
      </div>)}
    </>}
  </>
}

export default function Deck(props) {
  const controls = React.useId()
  const [expanded, setExpanded] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)
  return <section className="mdk">
    <style>{styles}</style>
    <Button className="disclosure" aria-expanded={expanded} aria-controls={controls}
      onClick={() => { setMounted(true); setExpanded(value => !value) }}>
      <Icon name="next" />{props.t('api')}
    </Button>
    <div id={controls} hidden={!expanded}>
      {mounted && <ApiManager {...props} />}
    </div>
  </section>
}

function ApiManager({ t, request, presets = [] }) {
  const [data, setData] = React.useState(null)
  const [hidden, setHidden] = React.useState(false)
  const [adding, setAdding] = React.useState(false)
  const [initial, setInitial] = React.useState(null)
  const [busy, setBusy] = React.useState(true)
  const [error, setError] = React.useState('')
  const [status, setStatus] = React.useState('')
  const active = React.useRef(false)

  function resetMessages() {
    setError('')
    setStatus('')
  }

  async function run(payload, message) {
    if (active.current) return
    active.current = true
    setBusy(true)
    resetMessages()
    try {
      const next = await request(payload)
      setData(next)
      if (initial) {
        setInitial(null)
        setAdding(false)
        if (adding) setHidden(false)
      }
      setStatus(message || '')
    } catch (cause) {
      const text = cause?.message || t('failed')
      setError(payload.key ? text.replaceAll(payload.key, '••••') : text)
    } finally {
      active.current = false
      setBusy(false)
    }
  }

  const refresh = () => run({ action: 'list' })
  React.useEffect(() => { refresh() }, [])

  return <>
    {initial || adding ? <fieldset disabled={busy} aria-busy={busy}>
      {initial && error.includes('配置已更新') && <Button onClick={refresh}>{t('discard')}</Button>}
      {initial ? <Editor t={t} initial={initial} preset={presets.find(p => p.id === initial.preset) || custom}
          busy={busy} error={error} cancel={() => { resetMessages(); setInitial(null) }}
          save={(draft, key) => run(savePayload(data.revision, draft, key), t('saved'))}
          remove={id => run({ action: 'delete', id, revision: data.revision }, t('deleted'))} />
        : <Catalog t={t} presets={presets} cancel={() => setAdding(false)}
          choose={preset => setInitial(newProvider(preset, data.providers))} />}
    </fieldset> : <Library t={t} data={data} busy={busy} error={error}
      presets={presets} refresh={refresh} hidden={hidden}
      status={busy ? t('updating') : status}
      switchView={value => { resetMessages(); setHidden(value) }}
      add={() => { resetMessages(); setAdding(true) }}
      edit={p => { resetMessages(); setInitial(p) }}
      update={(p, message) => run(savePayload(data.revision, p), message)} />}
  </>
}

const styles = `
.mdk {
  --ink: var(--dsw-alias-label-primary, CanvasText);
  --muted: var(--dsw-alias-label-secondary, GrayText);
  --edge: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 16%, transparent));
  --tint: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 6%, transparent));
  --accent: var(--dsw-alias-border-selected, Highlight);
  width:100%; min-width:0; color:var(--ink); font:inherit; font-size:var(--dsh-content-font-size,14px);
  line-height:1.5; overflow-wrap:anywhere; text-align:start;
}
.mdk * { box-sizing:border-box; min-width:0 }
.mdk fieldset { display:flex; flex-direction:column; gap:13px; padding:2px; margin:0; border:0 }
.mdk strong { font-weight:600 }
.mdk .line { display:flex; align-items:center; gap:8px }
.mdk .wrap { flex-wrap:wrap }
.mdk .grow { flex:1 }
.mdk .note, .mdk .caption { color:var(--muted); font-size:.89em }
.mdk .caption { font-weight:600; letter-spacing:.04em; margin:5px 0 }
.mdk .clip { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.mdk .title { font-size:1.1em }
.mdk .rule, .mdk .entry, .mdk .row { border-top:1px solid var(--edge); padding-top:12px }
.mdk .row { padding:4px 0 }
.mdk .entry { display:grid; gap:6px; padding:11px 0 }
.mdk .summary { flex-basis:155px }
.mdk .summary strong { margin-inline-end:10px }
.mdk .fields, .mdk .directory { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr)); gap:10px }
.mdk .directory { gap:2px 12px; border-top:1px solid var(--edge); padding-top:4px }
.mdk :is(input,button) { font:inherit; color:inherit; background:transparent; border:1px solid var(--edge); border-radius:8px; padding:6px 10px }
.mdk button { display:inline-flex; justify-content:center; align-items:center; gap:5px; cursor:pointer; font-size:.94em; max-width:100%; line-height:1.4 }
.mdk button.plain { border-color:transparent; padding:6px 8px }
.mdk button.disclosure { width:100%; justify-content:flex-start; padding:9px 12px; font-weight:600 }
.mdk button.disclosure[aria-expanded=true] { margin-bottom:10px }
.mdk button.disclosure[aria-expanded=true] svg { transform:rotate(90deg) }
.mdk button.option { text-align:start; padding:9px 8px }
.mdk button:enabled:hover, .mdk button[aria-pressed=true] { background:var(--tint) }
.mdk button.primary { background:var(--dsw-alias-button-primary-fill,var(--ink)); color:var(--dsw-alias-label-primary-inverted,Canvas); font-weight:600; padding:7px 12px }
.mdk button.primary:enabled:hover { background:var(--dsw-alias-button-primary-hover,var(--ink)); opacity:.88 }
.mdk button:disabled { opacity:.5; cursor:default }
.mdk button:focus-visible, .mdk input:focus, .mdk .finder:focus-within { outline:2px solid var(--accent); outline-offset:1px }
.mdk svg { flex:none }
.mdk label { display:grid; gap:5px }
.mdk input { width:100% }
.mdk .mono, .mdk .samples { font-family:var(--ds-font-family-code,monospace); font-size:.92em }
.mdk .samples { gap:6px }
.mdk .samples > span:not(.note) { padding:2px 6px; border-radius:5px; background:var(--tint) }
.mdk .samples button { padding:4px 8px; border-radius:7px }
.mdk .samples button[aria-pressed=true] { border-color:var(--accent) }
.mdk .finder { flex:1; gap:0; padding-inline:10px 0; border-radius:9px; background:var(--tint) }
.mdk .finder input { border:none; outline:none; color:var(--ink) }
.mdk .tabs { gap:2px; margin-inline-end:auto; flex-wrap:wrap }
.mdk .tabs button, .mdk .muted, .mdk .finder { color:var(--muted) }
.mdk .tabs button[aria-pressed=true] { color:var(--ink); font-weight:600 }
.mdk .danger { color:var(--dsw-alias-state-error-primary,#c44444) }
.mdk button.danger:enabled:hover { background:var(--dsw-alias-interactive-bg-hover-danger,var(--tint)) }
.mdk .empty { display:grid; justify-items:center; gap:10px; padding:34px 14px; color:var(--muted); text-align:center }
.mdk .empty svg { width:28px; height:28px }
`
