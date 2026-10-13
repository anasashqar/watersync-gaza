/**
 * WaterSync — Driver UI style tokens
 * نمط كلاسيكي هادئ: زوايا حسب الاستخدام (--radius-*)، حدود رفيعة، بلا تدرجات أو ظلال ثقيلة
 */
import type { CSSProperties } from 'react'

/** Controls (buttons, inputs, badges) */
export const R = 'var(--radius-sm)'
/** Containers (panels, lists) */
export const R_PANEL = 'var(--radius-md)'

/** Latin digits, max one decimal — consistent operational numbers */
export const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })

export const screen: CSSProperties = {
  position: 'fixed', inset: 0,
  background: 'var(--bg-dark)', color: 'var(--text)',
  display: 'flex', flexDirection: 'column', fontFamily: 'inherit',
}

export const header: CSSProperties = {
  background: 'var(--bg-card)', borderBottom: '1px solid var(--glass-border)',
  flexShrink: 0, padding: 'env(safe-area-inset-top) 8px 0',
  height: 'calc(52px + env(safe-area-inset-top))',
  display: 'flex', alignItems: 'center', gap: 8,
}

export const title: CSSProperties = { fontSize: '0.95rem', fontWeight: 800 }
export const caption: CSSProperties = { fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }
export const ellipsis: CSSProperties = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }

export const panel: CSSProperties = {
  background: 'var(--bg-card)', border: '1px solid var(--glass-border)', borderRadius: R_PANEL,
}

export const iconBtn: CSSProperties = {
  width: 40, height: 40, borderRadius: R, flexShrink: 0,
  background: 'transparent', border: '1px solid var(--glass-border)',
  color: 'var(--text)', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

const btnBase: CSSProperties = {
  height: 44, borderRadius: R, padding: '0 14px',
  fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
}

export const primaryBtn: CSSProperties = { ...btnBase, background: 'var(--primary)', color: '#fff', border: '1px solid var(--primary)' }
export const successBtn: CSSProperties = { ...btnBase, background: 'var(--success)', color: '#fff', border: '1px solid var(--success)' }
export const outlineBtn: CSSProperties = { ...btnBase, background: 'transparent', color: 'var(--text)', border: '1px solid var(--glass-border)' }

export const input: CSSProperties = {
  width: '100%', height: 44, padding: '0 12px', borderRadius: R,
  background: 'var(--bg-card)', border: '1px solid var(--glass-border)',
  color: 'var(--text)', fontSize: '1rem', fontFamily: 'inherit', outline: 'none',
}

export const label: CSSProperties = { fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, display: 'block' }

export const content: CSSProperties = { maxWidth: 560, margin: '0 auto', width: '100%' }
