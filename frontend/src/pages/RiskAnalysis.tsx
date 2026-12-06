import { Link, useSearchParams } from 'react-router-dom'
import { Crosshair, Layers3, Mountain, ScanLine, ShieldCheck, Sun } from 'lucide-react'
import { motion } from 'motion/react'
import { ContributionChart, SuitabilityRadar } from '../components/charts'
import { StickyScroll } from '../components/registry'
import { useScrollReveal } from '../components/scroll-motion'
import { EmptyState, Help, Meter, PageTitle, RiskBadge, ScoreRing, SectionTitle, Select, SimulationNote, Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui'
import { useMission } from '../mission/context'
import { coordinates, type Factor } from '../mission/model'

const factorIcons = { crater: ScanLine, slope: Mountain, sunlight: Sun, obstacles: Layers3 }

export default function RiskAnalysis() {
  const { data, ranked } = useMission()
  const [params, setParams] = useSearchParams()
  const reveal = useScrollReveal()
  const assessment = ranked.find(item => item.site.id === params.get('site')) ?? ranked[0]
  const active = assessment?.factors.some(factor => factor.key === params.get('factor')) ? params.get('factor') as Factor : 'crater'

  return <>
    <PageTitle title="Risk Analysis" description="Understand how each surface condition contributes to landing suitability." action={assessment && <label className="field heading-control"><span>Candidate site</span><Select value={assessment.site.id} onChange={event => setParams({ site: event.target.value, factor: active }, { replace: true })}>{data.sites.map(site => <option key={site.id} value={site.id}>{site.name} · {site.id}</option>)}</Select></label>} />
    {assessment ? <>
      <div className="analysis-summary panel"><div><p className="eyebrow"><ShieldCheck size={16} /> OVERALL ASSESSMENT</p><h2>{assessment.site.name}</h2><p className="mono coordinate">{assessment.site.id} / {coordinates(assessment.site)}</p><RiskBadge risk={assessment.risk} /><p>Weighted score across terrain hazards and sunlight. Safe ≥85, moderate 65–84, high risk &lt;65.</p></div><ScoreRing score={assessment.score} risk={assessment.risk} /></div>
      <section className="page-section"><SectionTitle title="Parameter Breakdown" action={<Help text="A factor contributes its suitability multiplied by its weight. The final score is rounded after adding the contributions." />} />
        <Tabs value={active} onValueChange={factor => setParams({ site: assessment.site.id, factor }, { replace: true })} className="panel parameter-panel">
          <TabsList aria-label="Risk parameters">{assessment.factors.map(factor => { const Icon = factorIcons[factor.key]; return <TabsTrigger key={factor.key} value={factor.key}><Icon size={16} />{factor.label}</TabsTrigger> })}</TabsList>
          {assessment.factors.map(factor => <TabsContent value={factor.key} key={factor.key} className="parameter-detail"><div><h3>{factor.label}</h3><p>{factor.explanation}</p>{factor.weight === 0 && <p className="muted">This factor has a 0% weight. Adjust its influence in <Link className="text-link" to="/settings">Settings</Link>.</p>}</div>
            <dl className="factor-metrics"><div><dt>Input measurement</dt><dd>{factor.measurement}</dd></div><div><dt>{factor.key === 'sunlight' ? 'Availability' : 'Hazard level'}</dt><dd>{factor.level}</dd></div><div><dt>Safety contribution</dt><dd>{factor.contribution.toFixed(1)} <small>/ {factor.weight} pts</small></dd></div></dl>
            <div><p className="meter-caption"><span>Normalized suitability</span><strong className="mono">{Number(factor.quality.toFixed(1))}%</strong></p><Meter value={factor.quality} label={`${factor.label} suitability`} /></div>
          </TabsContent>)}
        </Tabs>
      </section>
      <motion.div className="chart-grid page-section" data-scroll-reveal="" {...reveal}><section className="panel chart-panel"><SectionTitle title="Suitability profile" description="Normalized conditions on a 0–100 scale." /><SuitabilityRadar assessments={[assessment]} /></section><section className="panel chart-panel"><SectionTitle title="Weighted contributions" description="Earned points and available points by parameter." /><ContributionChart assessment={assessment} /></section></motion.div>
      <section className="panel workflow-panel page-section"><SectionTitle title="How the analysis works" /><StickyScroll content={[
        { title: 'Normalize the measurements', description: 'Convert each measurement to a suitability score between 0 and 100. Less crater exposure and gentler slopes improve suitability. More sunlight raises it.', content: <><ScanLine size={34} /><strong>Normalize</strong><span>0–100 suitability</span></> },
        { title: 'Apply mission weights', description: 'Multiply each suitability by its share of the total weight. Set weights according to mission priorities, including a fourth hazard when needed.', content: <><Crosshair size={34} /><strong>Weight</strong><span>Suitability × priority</span></> },
        { title: 'Score and rank candidates', description: 'Add the weighted contributions and round to a whole percentage. The highest-scoring candidate becomes the simulated recommendation.', content: <><ShieldCheck size={34} /><strong>Assess</strong><span>Weighted safety score</span></> },
      ]} /></section>
      <SimulationNote />
    </> : <EmptyState title="No candidates to analyze">Add a site to calculate its safety score.<Link to="/sites" className="button primary">Manage landing sites</Link></EmptyState>}
  </>
}
