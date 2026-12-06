import { Link } from 'react-router-dom'
import { CheckCircle2, CircleAlert, Compass, ScanLine, Target } from 'lucide-react'
import { motion } from 'motion/react'
import { CardSpotlight } from '../components/registry'
import { useScrollReveal } from '../components/scroll-motion'
import { EmptyState, Meter, PageTitle, RiskBadge, ScoreRing, SectionTitle, SimulationNote } from '../components/ui'
import { useMission } from '../mission/context'
import { assessableFactors, coordinates, rankingReason } from '../mission/model'

export default function Recommendations() {
  const { ranked } = useMission()
  const reveal = useScrollReveal()
  const best = ranked[0]
  const factors = best ? assessableFactors(best).filter(factor => factor.weight > 0) : []
  const strengths = factors.filter(factor => factor.quality >= 75)
  const hazards = factors.filter(factor => factor.quality < 75)

  return <>
    <PageTitle title="Recommendations" description="Review the strongest candidate under the current simulation settings." action={best && <Link className="button secondary" to="/comparison">Compare candidates</Link>} />
    {best ? <>
      <CardSpotlight className="recommendation-hero" color="#A9B5A028">
        <div className="recommendation-image" aria-hidden />
        <div className="recommendation-content"><p className="eyebrow"><Target size={17} /> SIMULATED RECOMMENDATION</p><h2>{best.site.name}</h2><p className="mono coordinate">{best.site.id} / {coordinates(best.site)}</p><RiskBadge risk={best.risk} /><p>{rankingReason(best, ranked[1])}</p>
          <div className="button-group"><Link className="button hero-button" to={`/explorer?site=${encodeURIComponent(best.site.id)}`}><Compass size={17} /> Locate site</Link><Link className="button dark-secondary" to={`/analysis?site=${encodeURIComponent(best.site.id)}`}><ScanLine size={16} /> Detailed analysis</Link></div>
        </div><ScoreRing score={best.score} risk={best.risk} />
      </CardSpotlight>
      <SimulationNote>This recommendation ranks candidates in an academic simulation. A scientifically validated landing decision requires mission-specific measurements, constraints and independent review.</SimulationNote>
      {best.risk === 'High Risk' && <p className="risk-notice" role="status"><CircleAlert size={18} />The highest-scoring candidate still falls within the model’s high-risk range.</p>}
      <motion.div className="chart-grid page-section" data-scroll-reveal="" {...reveal}>
        <section className="panel detail-panel"><SectionTitle title="Risk breakdown" description="Normalized suitability by active parameter." /><ul className="breakdown-list">{factors.map(factor => <li key={factor.key}><div><strong>{factor.label}</strong><span className="mono">{factor.measurement} · {factor.level}</span></div><Meter value={factor.quality} label={`${factor.label} suitability`} /></li>)}</ul></section>
        <section className="panel detail-panel"><SectionTitle title="Surface assessment" /><div className="recommendation-findings"><h3><CheckCircle2 size={18} /> Advantages</h3>{strengths.length ? <ul>{strengths.map(factor => <li key={factor.key}>{factor.label} — {Math.round(factor.quality)}% suitability</li>)}</ul> : <p>No active factor reaches 75% suitability.</p>}
          <h3><CircleAlert size={18} /> Identified hazards</h3>{hazards.length ? <ul>{hazards.map(factor => <li key={factor.key}>{factor.label} — {Math.round(factor.quality)}% suitability</li>)}</ul> : <p>All active factors meet the 75% suitability threshold. Terrain hazards still require further study.</p>}</div>
        </section>
      </motion.div>
    </> : <EmptyState title="No recommendation available">Add at least one candidate to generate a simulated recommendation.<Link className="button primary" to="/sites">Manage landing sites</Link></EmptyState>}
  </>
}
