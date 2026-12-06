import { initialWorkspace, type Workspace } from './model'

const storageKey = 'lunar-frontier.workspace.v1'
const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '')

export const isRemoteWorkspace = Boolean(apiBase)

export interface Snapshot {
  data: Workspace
  version: number
}

function isSnapshot(value: unknown): value is Snapshot {
  if (!value || typeof value !== 'object' || !('data' in value) || !('version' in value)) return false
  const { data, version } = value as Snapshot
  return Number.isInteger(version) && Boolean(data && Array.isArray(data.sites) && Array.isArray(data.activity)
    && Array.isArray(data.history) && data.settings?.weights && Number.isSafeInteger(data.nextSite))
}

async function remote(response: Response): Promise<Snapshot> {
  if (response.status === 409) throw new Error('This workspace changed in another session. Reload it before saving again.')
  if (!response.ok) throw new Error(`The workspace service returned ${response.status}. Try again in a moment.`)
  const snapshot: unknown = await response.json()
  if (!isSnapshot(snapshot)) throw new Error('The workspace service returned an unexpected response.')
  return snapshot
}

function loadBrowserWorkspace(): Snapshot {
  const stored = localStorage.getItem(storageKey)
  if (!stored) return { data: initialWorkspace, version: 0 }
  try {
    const snapshot: unknown = JSON.parse(stored)
    if (isSnapshot(snapshot)) return snapshot
  } catch {
    throw new Error('The saved simulation could not be read.')
  }
  throw new Error('The saved simulation format is invalid.')
}

export const repository = {
  async load(): Promise<Snapshot> {
    if (apiBase) {
      const response = await fetch(`${apiBase}/workspace`)
      return response.status === 204 ? { data: initialWorkspace, version: 0 } : remote(response)
    }
    return loadBrowserWorkspace()
  },

  async save(data: Workspace, version: number): Promise<Snapshot> {
    if (apiBase) {
      return remote(await fetch(`${apiBase}/workspace`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data, version }),
      }))
    }
    function saveLocal() {
      const current = loadBrowserWorkspace()
      if (current.version !== version) throw new Error('This workspace changed in another tab. Reload it before saving again.')
      const snapshot = { data, version: version + 1 }
      localStorage.setItem(storageKey, JSON.stringify(snapshot))
      return snapshot
    }
    return navigator.locks ? navigator.locks.request(storageKey, saveLocal) : saveLocal()
  },
}
