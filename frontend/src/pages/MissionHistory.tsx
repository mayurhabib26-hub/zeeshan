import { useState, type FormEvent } from 'react'
import { Archive, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, EmptyState, PageTitle, RiskBadge, Select, SimulationNote, Table, useDialogState } from '../components/ui'
import { useMission } from '../mission/context'
import { coordinates, dateLabel, missionName, rank, type AnalysisRun } from '../mission/model'

const pageSize = 5

export default function MissionHistory() {
  const { data, busy, commit } = useMission()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const historyDialog = useDialogState<AnalysisRun | 'archive'>()
  const view = historyDialog.value
  const [error, setError] = useState('')
  const records = data.history.map(run => ({ run, results: rank(run.sites, run.settings) }))
    .filter(({ run, results }) => `${run.name} ${run.id} ${results[0]?.site.name ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()) && (status === 'all' || status === run.status))
    .sort((a, b) => {
      const newestFirst = Date.parse(b.run.date) - Date.parse(a.run.date)
      if (sort === 'score') return (b.results[0]?.score ?? -1) - (a.results[0]?.score ?? -1) || newestFirst
      return sort === 'oldest' ? -newestFirst : newestFirst
    })
  const pages = Math.max(1, Math.ceil(records.length / pageSize))
  const currentPage = Math.min(page, pages)
  const visible = records.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const details = view && view !== 'archive' ? rank(view.sites, view.settings) : []

  async function archive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    if (!name) { setError('Enter a mission name.'); return }
    const runStatus = form.get('status') === 'Draft' ? 'Draft' : 'Completed'
    const date = new Date().toISOString()
    try {
      await commit(workspace => ({ ...workspace, history: [{ id: `LF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, name, date, status: runStatus, sites: workspace.sites, settings: workspace.settings }, ...workspace.history] }), { kind: 'analysis', title: 'Analysis snapshot saved', detail: name })
      setPage(1)
      historyDialog.close()
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'The analysis could not be saved.') }
  }

  return <>
    <PageTitle title="Mission History" description="Review previous analyses and save a snapshot of the current mission." action={<button type="button" className="button primary" disabled={!data.sites.length} onClick={() => { setError(''); historyDialog.show('archive') }}><Archive size={17} /> Save current analysis</button>} />
    <section className="panel table-panel" aria-label="Analysis records">
      <div className="table-toolbar"><div className="search-field"><Search size={17} /><input className="input" type="search" aria-label="Search mission history" placeholder="Search mission or site" value={search} onChange={event => { setSearch(event.target.value); setPage(1) }} /></div>
        <Select aria-label="Filter by analysis status" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="all">All statuses</option><option>Completed</option><option>Draft</option></Select>
        <Select aria-label="Sort mission history" value={sort} onChange={event => { setSort(event.target.value); setPage(1) }}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="score">Highest score</option></Select>
      </div>
      {visible.length ? <Table aria-label="Mission analyses"><thead><tr>{['Mission name', 'Analysis date', 'Candidates', 'Recommended site', 'Final score', 'Status', 'Details'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{visible.map(({ run, results }) => <tr key={run.id}><td><strong>{run.name}</strong><span className="coordinate mono">{run.id}</span></td><td><time dateTime={run.date}>{dateLabel(run.date)}</time></td><td className="mono">{run.sites.length}</td><td>{results[0]?.site.name ?? '—'}</td><td className="mono table-score">{results[0] ? `${results[0].score}%` : '—'}</td><td><span className={`risk-badge ${run.status === 'Completed' ? 'safe' : 'moderate'}`}><span className="dot" />{run.status}</span></td><td><button className="button secondary small" onClick={() => historyDialog.show(run)} aria-label={`View ${run.name} analysis`}>View run</button></td></tr>)}</tbody>
      </Table> : <EmptyState title="No matching analyses">Adjust the search or filter to see more results.</EmptyState>}
      <div className="table-footer pagination"><span>{records.length} {records.length === 1 ? 'analysis' : 'analyses'}</span><div><button className="icon-button" aria-label="Previous page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={18} /></button><span className="mono">{currentPage} / {pages}</span><button className="icon-button" aria-label="Next page" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={18} /></button></div></div>
    </section>
    <SimulationNote>History contains simulated analyses with the measurements and scoring weights saved at the time of each run.</SimulationNote>
    <Dialog open={historyDialog.open} onOpenChange={open => { if (!open && !busy) historyDialog.close() }}>
      {view === 'archive' ? <DialogContent><DialogTitle>Save current analysis</DialogTitle><DialogDescription>Save a snapshot of the site measurements, weights, scores and ranking.</DialogDescription><form className="site-form" onSubmit={archive}>
        <label className="field"><span>Mission name</span><input className="input" name="name" defaultValue={missionName} maxLength={80} required /></label>
        <label className="field"><span>Analysis status</span><Select name="status" defaultValue="Completed"><option>Completed</option><option>Draft</option></Select></label>
        {error && <p className="form-error" role="alert">{error}</p>}<div className="dialog-actions"><DialogClose asChild><button type="button" className="button secondary" disabled={busy}>Cancel</button></DialogClose><button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save analysis'}</button></div>
      </form></DialogContent> : view && <DialogContent className="history-dialog"><DialogTitle>{view.name}</DialogTitle><DialogDescription>{view.id} · {dateLabel(view.date)} · {view.status}</DialogDescription>
        <p><strong>{details[0]?.site.name ?? 'No site'}</strong>{details[0] && ` ranked first with ${details[0].score}% safety.`}</p>
        <Table aria-label="Archived site ranking"><thead><tr><th scope="col">Site</th><th scope="col">Coordinates</th><th scope="col">Score</th><th scope="col">Risk</th></tr></thead><tbody>{details.map(result => <tr key={result.site.id}><td>{result.site.name}</td><td className="mono">{coordinates(result.site)}</td><td className="mono">{result.score}%</td><td><RiskBadge risk={result.risk} /></td></tr>)}</tbody></Table>
        <p className="history-weights">The archived model used {view.settings.weights.crater}% crater risk, {view.settings.weights.slope}% slope, {view.settings.weights.sunlight}% sunlight and {view.settings.weights.obstacles}% {view.settings.hazardName.toLowerCase()}.</p>
      </DialogContent>}
    </Dialog>
  </>
}
