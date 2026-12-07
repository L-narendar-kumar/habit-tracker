import { useState } from 'react'
import { emptyData, isData, localDate, type Data } from '../habits'
import { Choice, Field, ghostBtn, type SetData } from '../ui'

const canNotify = 'Notification' in window

export function Settings({ data, set }: { data: Data; set: SetData }) {
  const [perm, setPerm] = useState(canNotify ? Notification.permission : 'denied')

  const exportData = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = `habits-backup-${localDate()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const importData = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isData(parsed)) throw new Error('not a backup')
      if (confirm(`Replace everything on this device with the backup (${parsed.habits.length} habits, ${parsed.tasks.length} tasks)?`)) set(() => ({ ...emptyData(), ...parsed }))
    } catch {
      alert('That file is not a habit tracker backup.')
    }
  }

  return (
    <>
      <Field label="First day of the week">
        <Choice value={data.weekStart} options={[[1, 'Monday'], [0, 'Sunday'], [6, 'Saturday']]} onChange={(weekStart) => set((d) => ({ ...d, weekStart }))} />
      </Field>

      <Field label="Reminders">
        {!canNotify ? (
          <p className="text-sm text-zinc-400">This browser can't show notifications. On iPhone, add the app to your home screen first.</p>
        ) : perm === 'granted' ? (
          <p className="text-sm text-emerald-400">Notifications are on.</p>
        ) : perm === 'denied' ? (
          <p className="text-sm text-amber-300">Notifications are blocked. Allow them for this site in your browser settings.</p>
        ) : (
          <button type="button" className={ghostBtn} onClick={async () => setPerm(await Notification.requestPermission())}>Turn on notifications</button>
        )}
        <p className="mt-2 text-xs text-zinc-500">Reminders only fire while the app is open or running in the background.</p>
      </Field>

      <Field label="Backup">
        <p className="mb-3 text-sm text-zinc-400">Your data lives only on this device. Export a backup to move it to another phone or keep it safe.</p>
        <div className="flex gap-2">
          <button type="button" className={ghostBtn} onClick={exportData}>Export</button>
          <label className={`${ghostBtn} cursor-pointer`}>
            Import
            <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) importData(f); e.target.value = '' }} />
          </label>
        </div>
      </Field>
    </>
  )
}
