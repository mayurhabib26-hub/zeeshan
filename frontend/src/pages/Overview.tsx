import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Activity, BadgeCheck, Check, CircleAlert, Compass, Crosshair, MapPin, Mountain, ScanLine, ShieldCheck, Sun, Target } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { BentoGrid, BentoGridItem, CardSpotlight, NumberTicker } from '../components/registry'
import { useScrollReveal } from '../components/scroll-motion'
import { DetailLink, EmptyState, Meter, PageTitle, RiskBadge, SectionTitle } from '../components/ui'
import { useMission } from '../mission/context'
import { coordinates, dateLabel, missionName, riskTone, type Assessment } from '../mission/model'

export function SiteSignals({ assessment }: { assessment: Assessment }) {
  const [crater, slope, sunlight] = assessment.factors
  return <dl className="site-signals">
    <div><dt><ScanLine size={14} aria-hidden /> Crater risk</dt><dd>{crater.level}</dd></div>
    <div><dt><Mountain size={14} aria-hidden /> Slope risk</dt><dd>{slope.level}</dd></div>
    <div><dt><Sun size={14} aria-hidden /> Sunlight</dt><dd>{sunlight.level}</dd></div>
  </dl>
}

function Candidate({ assessment, featured }: { assessment: Assessment; featured: boolean }) {
  const { site, score, risk } = assessment
  return <CardSpotlight className={`candidate ${featured ? 'featured-candidate' : ''}`}>
    <div className="candidate-meta"><span className="mono">{site.id}</span>{featured && <span className="candidate-feature"><Target size={13} /> Recommended</span>}</div>
    <div className="candidate-title"><div><h3>{site.name}</h3><span className="mono coordinate">{coordinates(site)}</span></div><RiskBadge risk={risk} /></div>
    <div className="candidate-score"><span>Safety score</span><strong aria-label={`${score}%`}><NumberTicker value={score} aria-hidden />%</strong></div>
    <Meter value={score} tone={riskTone(risk)} label={`${site.name} safety score`} />
    <SiteSignals assessment={assessment} />
    <DetailLink to={`/explorer?site=${encodeURIComponent(site.id)}`}>View details <span className="sr-only">for {site.name}</span></DetailLink>
  </CardSpotlight>
}

export function Overview() {
  const { data, ranked } = useMission()
  const hero = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start 25%', 'end start'] })
  const parallax = useTransform(scrollYProgress, [0, 1], [0, 38])
  const recommended = ranked[0]
  const recommendationIsSeed = recommended?.site.id === 'LS-01' && recommended.factors[0].level === 'Low' && recommended.factors[1].level === 'Low' && recommended.factors[2].level === 'High'
  const displaySites = data.sites.slice(0, 3).map(site => ranked.find(result => result.site.id === site.id)!)
  if (recommended && !displaySites.some(result => result.site.id === recommended.site.id)) displaySites[2] = recommended
  const highRisk = ranked.filter(item => item.risk === 'High Risk').length
  const reveal = useScrollReveal()

  return <>
    <PageTitle title="Mission Overview" description="Lunar Landing Site Selection & Risk Analysis System" />
    <section className="hero" ref={hero} aria-labelledby="hero-title">
      <motion.div className="hero-photo" style={reduced ? undefined : { y: parallax }}><img src="./shackleton.jpg" alt="LROC and ShadowCam mosaic of Shackleton crater at the Moon’s south pole" fetchPriority="high" /></motion.div>
      <div className="hero-shade" />
      <div className="hero-survey" aria-hidden><span className="survey-target"><Crosshair size={32} strokeWidth={1} /><span>SHACKLETON REGION</span></span><span className="survey-corner one" /><span className="survey-corner two" /></div>
      <div className="hero-content"><p className="hero-eyebrow"><span /> {missionName.toUpperCase()}</p>
        <h2 id="hero-title">Find the right<br /> place to land.</h2>
        <p className="hero-description">Explore lunar terrain, evaluate surface conditions and identify suitable landing locations through intelligent risk analysis.</p>
        <Link className="button hero-button" to="/explorer"><Compass size={18} /> Open Mission Explorer</Link>
      </div>
      <p className="hero-credit">LUNAR SOUTH POLE <span /> LROC / SHADOWCAM</p>
    </section>

    <BentoGrid className="telemetry" >
      <BentoGridItem icon={<MapPin size={20} />} title="Candidate locations" description={<><span aria-hidden>{data.sites.length < 10 ? '0' : ''}</span><NumberTicker value={data.sites.length} /></>} />
      <BentoGridItem icon={<ShieldCheck size={20} />} title="Highest safety score" description={recommended ? <><NumberTicker value={recommended.score} />%</> : '—'} />
      <BentoGridItem icon={<CircleAlert size={20} />} title="High-risk locations" description={<><span aria-hidden>{highRisk < 10 ? '0' : ''}</span><NumberTicker value={highRisk} /></>} />
      <BentoGridItem className="telemetry-last" icon={<BadgeCheck size={20} />} title="Analysis status" description={recommended ? 'Completed' : 'Pending'} />
    </BentoGrid>

    <section className="page-section">
      <SectionTitle title="Candidate Landing Sites" description="Surface conditions and safety assessments for the current mission." action={<Link className="button secondary" to="/sites">All landing sites</Link>} />
      {displaySites.length ? <div className="candidate-grid">{displaySites.map((assessment, index) => <motion.div key={assessment.site.id} data-scroll-reveal="" {...reveal} transition={{ ...reveal.transition, delay: reduced ? 0 : index * 0.055 }}><Candidate assessment={assessment} featured={assessment.site.id === recommended?.site.id} /></motion.div>)}</div> : <EmptyState title="No candidate locations">Add a site to begin analyzing this mission.<Link className="button primary" to="/sites">Manage landing sites</Link></EmptyState>}
    </section>

    <motion.div className="overview-bottom page-section" data-scroll-reveal="" {...reveal}>
      {recommended && <section><CardSpotlight className="overview-recommendation" color="#A9B5A033"><div className="section-icon"><Target size={22} /></div><p className="eyebrow">Recommended landing location</p><h2>{recommended.site.name} <span>{recommended.score}%</span></h2>
        <p>{recommendationIsSeed ? 'Low crater risk, low surface slope and good sunlight availability.' : `${recommended.site.name} has the highest weighted safety score in the current simulation.`}</p><Link className="button primary" to={`/analysis?site=${encodeURIComponent(recommended.site.id)}`}>View detailed analysis</Link>
      </CardSpotlight></section>}
      <section className="panel activity-panel"><SectionTitle title="Recent Activity" action={<DetailLink to="/history">Mission history</DetailLink>} />
        <ol className="timeline">{data.activity.slice(0, 3).map(item => <li key={item.id}><span className="timeline-icon">{item.kind === 'analysis' ? <Check size={15} /> : item.kind === 'site' ? <MapPin size={15} /> : <Activity size={15} />}</span><div><strong>{item.title}</strong><p>{item.detail}</p><time dateTime={item.date}>{dateLabel(item.date)}</time></div></li>)}</ol>
      </section>
    </motion.div>
  </>
}
