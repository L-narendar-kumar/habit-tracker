import type { Data } from '../habits'
import { CatIcon } from '../ui'
import type { Actions } from '../App'

export function Categories({ data, act }: { data: Data; act: Actions }) {
  return (
    <ul className="grid grid-cols-2 gap-2">
      {data.categories.map((c) => {
        const habits = data.habits.filter((h) => h.categoryId === c.id && !h.archived).length
        const tasks = data.tasks.filter((t) => t.categoryId === c.id).length
        return (
          <li key={c.id}>
            <button onClick={() => act.editCategory(c)} className="flex w-full items-center gap-3 rounded-2xl bg-zinc-900 p-3 text-left transition hover:bg-zinc-800/80">
              <CatIcon cat={c} />
              <span className="min-w-0">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="block text-xs text-zinc-500">{habits} habit{habits === 1 ? '' : 's'} · {tasks} task{tasks === 1 ? '' : 's'}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
