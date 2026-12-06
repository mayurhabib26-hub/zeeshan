import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChartNoAxesCombined, Target } from 'lucide-react'
import { motion } from 'motion/react'
import { GroupedScores, SuitabilityRadar } from '../components/charts'
import { useScrollReveal } from '../components/scroll-motion'
import { EmptyState, Meter, PageTitle, RiskBadge, SectionTitle, SimulationNote, Table } from '../components/ui'
import { useMission } from '../mission/context'
import { assessableFactors, coordinates, rankingReason, riskTone } from '../mission/model'

export default function Comparison() {
  const { data, ranked } = useMission()
  const [selection, setSelection] = useState(() => data.sites.slice(0, 3).map(site => site.id))
  const reveal = useScrollReveal()
  const selected = ranked.filter(result => selection.includes(result.site.id))
  const best = selected[0]
  const bounds = best ? assessableFactors(best).map(factor => {
    const values = selected.map(result => result.factors.find(item => item.key === factor.key)!.quality)
    return { ...factor, low: Math.min(...values), high: Math.max(...values) }
  }) : []

  function toggle(id: string) {
    setSelection(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  }

  return <>
    <PageTitle title="Site Comparison" description="Compare candidate terrain, lighting and landing safety side by side." />
    {data.sites.length ? <section className="panel comparison-select"><SectionTitle title="Select landing sites" description="Choose two or more candidates to compare." /><div className="comparison-options">{data.sites.map(site => <label className="choice-pill" key={site.id}><input type="checkbox" checked={selection.includes(site.id)} onChange={() => toggle(site.id)} /><span><Check size={15} />{site.name}<small className="mono">{site.id}</small></span></label>)}</div></section> : null}
    {selected.length >= 2 ? <>
      <section className="comparison-summary"><div className="section-icon"><Target size={22} /></div><div><h2>{best.site.name} ranks first</h2><p>{rankingReason(best, selected[1])}</p></div><strong className="mono">{best.score}%</strong></section>
      <section className="panel table-panel"><div className="panel-title"><SectionTitle title="Candidate measurements" description="Strongest and weakest values are based on normalized suitability." /></div>
        <Table className="comparison-table" aria-label="Side-by-side site measurements"><thead><tr><th scope="col">Parameter</th>{selected.map((result, i) => <th key={result.site.id} scope="col"><Link className="table-link" to={`/explorer?site=${encodeURIComponent(result.site.id)}`}>{i + 1}. {result.site.name}</Link><span className="coordinate mono">{coordinates(result.site)}</span></th>)}</tr></thead>
          <tbody><tr><th scope="row">Overall safety</th>{selected.map(result => <td key={result.site.id}><div className="table-score-line"><strong className="mono">{result.score}%</strong><RiskBadge risk={result.risk} /></div><Meter value={result.score} tone={riskTone(result.risk)} label={`${result.site.name} score`} /></td>)}</tr>
            {bounds.map(bound => <tr key={bound.key}><th scope="row">{bound.label}</th>{selected.map(result => {
              const factor = result.factors.find(item => item.key === bound.key)!
              const different = bound.high !== bound.low
              const edge = different && factor.quality === bound.high ? 'Strongest' : different && factor.quality === bound.low ? 'Weakest' : ''
              return <td key={result.site.id}><strong className="mono">{factor.measurement}</strong>{edge && <span className={`compare-tag ${edge.toLowerCase()}`}>{edge}</span>}</td>
            })}</tr>)}</tbody>
        </Table>
      </section>
      <motion.div className="chart-grid page-section" data-scroll-reveal="" {...reveal}><section className="panel chart-panel"><SectionTitle title="Safety and suitability" description="Overall score and normalized factor values." /><GroupedScores assessments={selected} /></section><section className="panel chart-panel"><SectionTitle title="Terrain profiles" description="Compare the shape of each site’s strengths." /><SuitabilityRadar assessments={selected} /></section></motion.div>
      <SimulationNote />
    </> : <div className="panel page-section"><EmptyState title="Two candidates are needed">{data.sites.length >= 2 ? 'Select another candidate to display the comparison.' : 'Add enough sites to compare their assessments.'}{data.sites.length < 2 && <Link className="button primary" to="/sites"><ChartNoAxesCombined size={16} /> Manage landing sites</Link>}</EmptyState></div>}
  </>
}
