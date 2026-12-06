import { useState, type FormEvent } from 'react'
import { Database, RotateCcw, Save } from 'lucide-react'
import { Help, Meter, PageTitle, SavedIndicator, SectionTitle, SimulationNote } from '../components/ui'
import { useMission } from '../mission/context'
import { defaultSettings, factorKeys, factorLabel, type Weights } from '../mission/model'
import { isRemoteWorkspace } from '../mission/repository'

export default function Settings() {
  const { data, busy, commit, reload } = useMission()
  const [weights, setWeights] = useState<Record<keyof Weights, string>>(() => ({ crater: String(data.settings.weights.crater), slope: String(data.settings.weights.slope), sunlight: String(data.settings.weights.sunlight), obstacles: String(data.settings.weights.obstacles) }))
  const [hazardName, setHazardName] = useState(data.settings.hazardName)
  const [message, setMessage] = useState('')
  const [saved, setSaved] = useState(false)
  const numericWeights = Object.fromEntries(factorKeys.map(key => [key, Number(weights[key])])) as Weights
  const total = factorKeys.reduce((sum, key) => sum + numericWeights[key], 0)
  const changed = hazardName !== data.settings.hazardName || factorKeys.some(key => weights[key] !== String(data.settings.weights[key]))

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = hazardName.trim()
    setMessage('')
    if (!name || !factorKeys.every(key => weights[key] !== '' && Number.isInteger(numericWeights[key]) && numericWeights[key] >= 0 && numericWeights[key] <= 100)) {
      setMessage('Enter a hazard name and whole-number weights from 0 to 100.')
      return
    }
    if (total !== 100) { setMessage('The scoring weights must add up to 100%.'); return }
    try {
      await commit(workspace => ({ ...workspace, settings: { weights: numericWeights, hazardName: name } }), { kind: 'settings', title: 'Scoring model updated', detail: 'Candidate scores were recalculated with the saved weights.' })
      setHazardName(name)
      setSaved(true)
    } catch (failure) { setMessage(failure instanceof Error ? failure.message : 'Settings could not be saved.') }
  }

  function resetWeights() {
    setWeights({ crater: '45', slope: '35', sunlight: '20', obstacles: '0' })
    setHazardName(defaultSettings.hazardName)
    setMessage('')
    setSaved(false)
  }

  return <>
    <PageTitle title="Settings" description="Configure the mission scoring model and workspace storage." />
    <div className="settings-layout">
      <section className="panel detail-panel"><SectionTitle title="Safety scoring weights" description="Assign a percentage to each factor. Changes apply to the current mission when saved." action={<Help text="Weights control how strongly each measurement influences the final safety score." />} />
        <form className="settings-form" onSubmit={save}>
          <label className="field"><span>Additional hazard name</span><input className="input" value={hazardName} maxLength={36} required onChange={event => { setHazardName(event.target.value); setSaved(false) }} /></label>
          <div className="field-grid">{factorKeys.map(key => <label className="field" key={key}><span>{factorLabel(key, { ...data.settings, hazardName: hazardName.trim() || 'Additional hazard' })} weight (%)</span><input className="input" type="number" min={0} max={100} step={1} value={weights[key]} required onChange={event => { setWeights({ ...weights, [key]: event.target.value }); setSaved(false) }} /></label>)}</div>
          <div className="weight-total"><span>Total weight</span><strong className={`mono ${total === 100 ? '' : 'danger-text'}`}>{total}% / 100%</strong></div><Meter label="Total weights" value={Math.max(0, Math.min(100, total))} />
          {message && <p className="form-error" role="alert">{message}</p>}
          <div className="settings-actions"><button className="button secondary" type="button" onClick={resetWeights} disabled={busy}><RotateCcw size={16} /> Restore defaults</button><button className="button primary" type="submit" disabled={busy || !changed}><Save size={16} />{busy ? 'Saving…' : 'Save settings'}</button></div>{saved && <SavedIndicator />}
        </form>
      </section>
      <aside className="panel detail-panel storage-panel"><div className="section-icon"><Database size={21} /></div><SectionTitle title="Workspace storage" /><p>{isRemoteWorkspace ? 'Changes are saved through the Spring Boot workspace API.' : 'Candidate sites, weights and analysis history are stored in this browser.'}</p><button className="button secondary" type="button" onClick={reload} disabled={busy}><RotateCcw size={16} /> Reload workspace</button></aside>
    </div>
    <SimulationNote />
  </>
}
