import React from 'react'
import { createNativeSession } from './native-session.js'

// Keep one controller for the viewed session, even while inspecting another provider.
export function useNativeCodex(sessionId, rpc) {
  const controller = React.useRef(null)
  const [state, update] = React.useState({})
  React.useEffect(() => {
    const session = createNativeSession(sessionId, rpc, update)
    controller.current = session
    session.request('status')
    return session.dispose
  }, [rpc, sessionId])
  return { ...state, request: (...args) => controller.current.request(...args) }
}

export default function NativeCodex({ native, sessionId, t }) {
  const { snapshot, pending, error, request } = native
  const disabled = !snapshot || !!pending || snapshot.running
  const message = !sessionId ? 'noSession' : error ? 'nativeError' : pending && pending !== 'status' ? 'saving'
    : pending || !snapshot ? 'nativeLoading' : snapshot.enabled ? 'nativeOn' : 'nativeOff'
  return <div className="mdk-native mdk-line">
    <button type="button" role="switch" aria-checked={!!snapshot?.enabled} disabled={disabled}
      title={t('nativeHint')} onClick={() => request('set-mode', !snapshot.enabled)}>
      {t('native')}
    </button>
    <span role={error ? 'alert' : 'status'}>{t(message)}</span>
    {snapshot?.running && <span>{t('nativeRunning')}</span>}
    {(error || snapshot?.running) && <button type="button" disabled={!!pending}
      onClick={() => request('status')}>{t(error ? 'retry' : 'refresh')}</button>}
  </div>
}

export function NativeThread({ native: { snapshot, pending, request }, t }) {
  return <div className="mdk-line">
    <small>{t('nativeHint')}</small>
    {snapshot && <span>{t(snapshot.bound ? 'bound' : 'unbound')}</span>}
    {snapshot?.bound && <button type="button" disabled={!!pending || snapshot.running} onClick={() => {
      if (window.confirm(t('confirmUnlink'))) request('reset')
    }}>{t('unlink')}</button>}
  </div>
}
