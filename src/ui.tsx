import { useEffect, useRef, type ReactNode } from 'react'
import type { Category, Data } from './habits'

export type SetData = (f: (d: Data) => Data) => void

export const input =
  'rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none'
export const primaryBtn = 'rounded-xl bg-emerald-500 px-5 py-2.5 font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40'
export const ghostBtn = 'rounded-xl border border-zinc-700 px-4 py-2.5 font-medium text-zinc-200 transition hover:bg-zinc-800'

// Bottom sheet on a native <dialog>: focus trap, Esc to close and backdrop for free.
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="mx-auto mt-auto mb-0 w-full max-w-md bg-transparent text-zinc-100 backdrop:bg-black/70 sm:mb-auto"
    >
      <div className="max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-zinc-900 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button aria-label="Close" className="size-8 rounded-full text-zinc-400 hover:bg-zinc-800" onClick={() => ref.current?.close()}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-400 uppercase">{label}</span>
      {children}
    </label>
  )
}

// Row of pill buttons acting as a single-choice picker.
export function Choice<T extends string | number | boolean>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {options.map(([v, label]) => (
        <button
          key={String(v)}
          type="button"
          role="radio"
          aria-checked={v === value}
          onClick={() => onChange(v)}
          className={`rounded-full border px-3 py-1.5 text-sm transition ${
            v === value ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300' : 'border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function CatIcon({ cat, size = 'size-10' }: { cat?: Category; size?: string }) {
  return (
    <span
      aria-hidden
      className={`${size} grid shrink-0 place-items-center rounded-full text-lg`}
      style={{ background: `${cat?.color ?? '#71717a'}33`, boxShadow: `inset 0 0 0 1.5px ${cat?.color ?? '#71717a'}` }}
    >
      {cat?.icon ?? '•'}
    </span>
  )
}

export function CategoryPicker({ data, value, onChange }: { data: Data; value: string | null; onChange: (id: string | null) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {data.categories.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(value === c.id ? null : c.id)}
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm transition ${
            value === c.id ? 'text-zinc-50' : 'border-zinc-700 text-zinc-300 hover:bg-zinc-800'
          }`}
          style={value === c.id ? { borderColor: c.color, background: `${c.color}33` } : undefined}
        >
          <span aria-hidden>{c.icon}</span>
          {c.name}
        </button>
      ))}
    </div>
  )
}

export const PRIORITIES: [number, string][] = [[0, 'Low'], [1, 'Normal'], [2, 'High']]

export function fmtSeconds(s: number) {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`
}

export function Fab({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 grid size-14 place-items-center rounded-2xl bg-emerald-500 text-3xl text-zinc-950 shadow-lg shadow-emerald-950 transition hover:bg-emerald-400 active:scale-95"
    >
      +
    </button>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="mt-16 text-center text-zinc-500">{children}</p>
}
