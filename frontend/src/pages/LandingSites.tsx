import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, EmptyState, PageTitle, RiskBadge, Select, SimulationNote, Table, Tooltip, useDialogState } from '../components/ui'
import { useMission } from '../mission/context'
import { coordinates, riskClasses, siteFields, type Site } from '../mission/model'

type Editor = { type: 'add' } | { type: 'edit' | 'delete'; site: Site }
type Measurement = keyof typeof siteFields
const measurementKeys = Object.keys(siteFields) as Measurement[]

export default function LandingSites() {
  const { data, ranked, busy, commit } = useMission()
  const editorDialog = useDialogState<Editor>()
  const editor = editorDialog.value
  const [query, setQuery] = useState('')
  const [risk, setRisk] = useState('all')
  const [minScore, setMinScore] = useState('0')
  const [sort, setSort] = useState('id')
  const [formError, setFormError] = useState('')
  const filtered = ranked.filter(({ site, risk: classification, score }) =>
    `${site.name} ${site.id} ${coordinates(site)}`.toLowerCase().includes(query.trim().toLowerCase())
    && (risk === 'all' || risk === classification) && score >= Number(minScore),
  ).sort((a, b) => {
    if (sort === 'name') return a.site.name.localeCompare(b.site.name)
    if (sort === 'highest') return b.score - a.score
    if (sort === 'lowest') return a.score - b.score
    return a.site.id.localeCompare(b.site.id, undefined, { numeric: true })
  })

  function open(next: Editor) {
    setFormError('')
    editorDialog.show(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor || editor.type === 'delete') return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const existing = editor.type === 'edit' ? editor.site : undefined
    if (!name) { setFormError('Enter a name for the landing site.'); return }
    if (data.sites.some(site => site.id !== existing?.id && site.name.toLowerCase() === name.toLowerCase())) {
      setFormError('A landing site with this name already exists.')
      return
    }
    const measurements = {} as Record<Measurement, number>
    for (const key of measurementKeys) {
      const field = siteFields[key]
      const raw = form.get(key)
      const value = Number(raw)
      if (raw === '' || raw === null || !Number.isFinite(value) || value < field.min || value > field.max) {
        setFormError(`${field.label} must be between ${field.min} and ${field.max}.`)
        return
      }
      measurements[key] = value
    }
    const site: Site = { id: existing?.id ?? `LS-${String(data.nextSite).padStart(2, '0')}`, name, ...measurements }
    try {
      await commit(workspace => ({ ...workspace, sites: existing ? workspace.sites.map(item => item.id === site.id ? site : item) : [...workspace.sites, site], nextSite: existing ? workspace.nextSite : workspace.nextSite + 1 }), {
        kind: 'site', title: existing ? 'Landing site updated' : 'Landing site added', detail: `${site.name} · ${site.id}`,
      })
      editorDialog.close()
    } catch (error) { setFormError(error instanceof Error ? error.message : 'Unable to save the landing site.') }
  }

  async function deleteSite(site: Site) {
    try {
      await commit(workspace => ({ ...workspace, sites: workspace.sites.filter(item => item.id !== site.id) }), { kind: 'site', title: 'Landing site deleted', detail: `${site.name} · ${site.id}` })
      editorDialog.close()
    } catch (error) { setFormError(error instanceof Error ? error.message : 'Unable to delete the landing site.') }
  }

  const editing = editor?.type === 'edit' ? editor.site : undefined

  return <>
    <PageTitle title="Landing Sites" description="Manage the simulated candidates in the current mission." action={<button className="button primary" onClick={() => open({ type: 'add' })}><Plus size={18} /> Add location</button>} />
    <section className="panel table-panel" aria-label="Manage candidate sites">
      <div className="table-toolbar">
        <div className="search-field"><Search size={17} /><input className="input" type="search" aria-label="Search landing sites" placeholder="Search by name, ID or coordinates" value={query} onChange={event => setQuery(event.target.value)} /></div>
        <Select aria-label="Filter by risk" value={risk} onChange={event => setRisk(event.target.value)}><option value="all">All risk levels</option>{riskClasses.map(item => <option key={item}>{item}</option>)}</Select>
        <Select aria-label="Minimum safety score" value={minScore} onChange={event => setMinScore(event.target.value)}><option value="0">All safety scores</option><option value="50">50% and above</option><option value="65">65% and above</option><option value="85">85% and above</option></Select>
        <Select aria-label="Sort landing sites" value={sort} onChange={event => setSort(event.target.value)}><option value="id">Site ID</option><option value="name">Name A–Z</option><option value="highest">Highest score</option><option value="lowest">Lowest score</option></Select>
      </div>
      {filtered.length ? <Table aria-label="Candidate landing sites">
        <thead><tr>{['Site ID', 'Site name', 'Coordinates', 'Crater risk', 'Slope risk', 'Sunlight', 'Safety score', 'Classification', 'Actions'].map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{filtered.map(({ site, risk: classification, score, factors }) => <tr key={site.id}>
          <td className="mono">{site.id}</td><td><Link className="table-link" to={`/explorer?site=${encodeURIComponent(site.id)}`}>{site.name}</Link></td><td className="mono">{coordinates(site)}</td><td>{factors[0].level}</td><td>{factors[1].level}</td><td>{factors[2].measurement}</td><td className="mono table-score">{score}%</td><td><RiskBadge risk={classification} /></td>
          <td><div className="row-actions"><Tooltip text={`Locate ${site.name}`}><Link className="icon-button" aria-label={`Locate ${site.name}`} to={`/explorer?site=${encodeURIComponent(site.id)}`}><MapPin size={16} /></Link></Tooltip><Tooltip text={`Edit ${site.name}`}><button className="icon-button" aria-label={`Edit ${site.name}`} onClick={() => open({ type: 'edit', site })}><Pencil size={16} /></button></Tooltip><Tooltip text={`Delete ${site.name}`}><button className="icon-button danger-text" aria-label={`Delete ${site.name}`} onClick={() => open({ type: 'delete', site })}><Trash2 size={16} /></button></Tooltip></div></td>
        </tr>)}</tbody>
      </Table> : <EmptyState title={data.sites.length ? 'No matching sites' : 'No landing sites'}>{data.sites.length ? 'Change the search or filters to see more candidates.' : 'Add a location to start the assessment.'}</EmptyState>}
      <p className="table-footer">{filtered.length} of {data.sites.length} candidate locations</p>
    </section>
    <SimulationNote />
    <Dialog open={editorDialog.open} onOpenChange={open => { if (!open && !busy) editorDialog.close() }}>
      {editor && <DialogContent>
        {editor.type === 'delete' ? <>
          <DialogTitle>Delete {editor.site.name}?</DialogTitle><DialogDescription>This removes the site from the current mission. Previous analysis runs retain their saved site records.</DialogDescription>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="dialog-actions"><DialogClose asChild><button className="button secondary" disabled={busy}>Cancel</button></DialogClose><button className="button destructive" disabled={busy} onClick={() => deleteSite(editor.site)}>{busy ? 'Deleting…' : 'Delete location'}</button></div>
        </> : <>
          <DialogTitle>{editing ? `Edit ${editing.name}` : 'Add a landing location'}</DialogTitle><DialogDescription>Enter simulated coordinates and surface measurements.</DialogDescription>
          <form onSubmit={submit} className="site-form" key={editing?.id ?? 'new'}>
            <label className="field"><span>Site name</span><input className="input" name="name" defaultValue={editing?.name ?? ''} maxLength={55} placeholder="e.g. Site D" required /></label>
            <div className="field-grid">{measurementKeys.map(key => {
              const field = siteFields[key]
              return <label className="field" key={key}><span>{key === 'obstacles' ? `${data.settings.hazardName} (%)` : field.label}</span><input className="input" type="number" name={key} min={field.min} max={field.max} step={field.step} defaultValue={editing?.[key] ?? (key === 'obstacles' ? 0 : '')} required /></label>
            })}</div>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <div className="dialog-actions"><DialogClose asChild><button className="button secondary" type="button" disabled={busy}>Cancel</button></DialogClose><button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add location'}</button></div>
          </form>
        </>}
      </DialogContent>}
    </Dialog>
  </>
}
