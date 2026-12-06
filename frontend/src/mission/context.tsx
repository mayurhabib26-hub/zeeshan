import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { rank, type Activity, type Workspace } from './model'
import { repository, type Snapshot } from './repository'

type Toast = { title: string; type: 'success' | 'error' }
type ActivityInput = Pick<Activity, 'title' | 'detail' | 'kind'>
interface MissionState {
  data: Workspace
  ranked: ReturnType<typeof rank>
  busy: boolean
  toast: Toast | null
  reload: () => void
  dismissToast: () => void
  commit: (edit: (data: Workspace) => Workspace, activity?: ActivityInput) => Promise<void>
}

const MissionContext = createContext<MissionState | null>(null)

export function MissionProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const saving = useRef(false)

  const reload = useCallback(() => {
    setError('')
    setSnapshot(null)
    void repository.load().then(setSnapshot, (failure: unknown) => setError(failure instanceof Error ? failure.message : 'The workspace could not be loaded.'))
  }, [])

  useEffect(reload, [reload])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])

  if (!snapshot) return <main className="startup"><div className="panel"><h1>Lunar Frontier</h1>{error ? <><p role="alert">{error}</p><button className="button primary" onClick={reload}>Retry</button></> : <p role="status">Loading mission workspace…</p>}</div></main>

  async function commit(edit: (data: Workspace) => Workspace, activity?: ActivityInput) {
    if (saving.current || !snapshot) throw new Error('A workspace save is in progress.')
    saving.current = true
    setBusy(true)
    try {
      let updated = edit(snapshot.data)
      if (activity) {
        const entry: Activity = { ...activity, id: crypto.randomUUID(), date: new Date().toISOString(), read: false }
        updated = { ...updated, activity: [entry, ...updated.activity].slice(0, 50) }
      }
      setSnapshot(await repository.save(updated, snapshot.version))
      if (activity) setToast({ title: activity.title, type: 'success' })
    } catch (failure) {
      const title = failure instanceof Error ? failure.message : 'The change could not be saved.'
      setToast({ title, type: 'error' })
      throw failure
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  const { data } = snapshot
  return <MissionContext.Provider value={{ data, ranked: rank(data.sites, data.settings), busy, commit, reload, toast, dismissToast: () => setToast(null) }}>{children}</MissionContext.Provider>
}

export function useMission() {
  const state = useContext(MissionContext)
  if (!state) throw new Error('Mission data requires a mission provider.')
  return state
}
