import React from 'react'
import { createPortal } from 'react-dom'

// Keep the bundled subscription controls independent of private DSH UI modules.
export function useDismissOnOutsidePointer(anchor, open, setOpen, panel) {
  React.useEffect(() => {
    if (!open) return
    function outside(event) {
      if (!anchor.current?.contains(event.target) && !panel?.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside, true)
    return () => document.removeEventListener('pointerdown', outside, true)
  }, [anchor, open, setOpen, panel])
}

export function Tooltip({ label, children, maxWidth = 340, portal = true }) {
  const id = React.useId()
  const anchor = React.useRef(null)
  const tip = React.useRef(null)
  const [open, setOpen] = React.useState(false)
  useDismissOnOutsidePointer(anchor, open, setOpen, tip)
  React.useLayoutEffect(() => {
    if (!open) return
    function position() {
      const box = anchor.current.getBoundingClientRect()
      const { width, height } = tip.current.getBoundingClientRect()
      const x = Math.max(8, Math.min(box.left + (box.width - width) / 2, window.innerWidth - width - 8))
      const y = box.bottom + 6 + height > window.innerHeight ? box.top - height - 6 : box.bottom + 6
      tip.current.style.left = `${x}px`
      tip.current.style.top = `${Math.max(8, y)}px`
    }
    function escape(e) { if (e.key === 'Escape') setOpen(false) }
    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    document.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      document.removeEventListener('keydown', escape)
    }
  }, [open, label])
  const help = open && <span ref={tip} id={id} role="tooltip" style={{
    position: 'fixed', zIndex: 10000, maxWidth: `min(${maxWidth}px, 100vw - 16px)`, boxSizing: 'border-box',
    padding: '8px 12px', fontSize: 13, lineHeight: 1.5, overflowWrap: 'anywhere', pointerEvents: 'none',
    background: 'var(--dsw-alias-bg-base)', color: 'var(--dsw-alias-label-primary)',
    border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 8,
  }}>{label}</span>
  return <>
    {React.cloneElement(children, {
      ref: anchor, 'aria-describedby': open ? id : undefined,
      onFocus: () => setOpen(true), onBlur: () => setOpen(false),
      onMouseEnter: () => setOpen(true), onMouseLeave: () => setOpen(false),
      onClick: () => setOpen(true),
    })}
    {portal && open ? createPortal(help, document.body) : help}
  </>
}

export function IconSparkleRegular(props) {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true" {...props}>
    <path d="M7 2 9 7 14 9 9 11 7 15 5 11 1 9 5 7Z M13 1v5m-2.5-2.5h5" />
  </svg>
}

export function IconDataOutlineRegular(props) {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true" {...props}>
    <path d="M2 9h2v5H2z M7 5h2v9H7z M12 2h2v12h-2z" />
  </svg>
}
