import { useId } from 'react'
import { useReducedMotion } from 'motion/react'
import { Bar, BarChart, CartesianGrid, Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { assessableFactors, type Assessment } from '../mission/model'

const colors = ['#747A6A', '#C8754D', '#A9B5A0', '#477B62', '#C18A3C', '#666C63', '#C65F52']
const axisStyle = { fill: '#666C63', fontSize: 12 }
const tooltipStyle = { background: '#F7F6F1', border: '1px solid #DAD6CA', borderRadius: 6, fontSize: 13 }

function normalized(assessments: Assessment[]) {
  return assessableFactors(assessments[0]).map(factor => ({
    factor: factor.key === 'slope' ? 'Slope' : factor.label,
    ...Object.fromEntries(assessments.map(assessment => [assessment.site.id, assessment.factors.find(item => item.key === factor.key)!.quality])),
  }))
}

export function SuitabilityRadar({ assessments }: { assessments: Assessment[] }) {
  const reduced = useReducedMotion()
  const id = useId()
  return <figure className="chart-figure" aria-labelledby={id}>
    <figcaption id={id} className="sr-only">Normalized suitability by factor, from 0 to 100. Higher values indicate better conditions. Exact measurements appear in the site breakdown.</figcaption>
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <RadarChart data={normalized(assessments)} outerRadius="63%" margin={{ top: 8, right: 24, bottom: 2, left: 24 }}>
        <PolarGrid stroke="#d9d6ca" /><PolarAngleAxis dataKey="factor" tick={axisStyle} /><PolarRadiusAxis angle={90} domain={[0, 100]} tickCount={5} tick={axisStyle} axisLine={false} />
        {assessments.map((assessment, i) => <Radar key={assessment.site.id} name={assessment.site.name} dataKey={assessment.site.id} stroke={colors[i % colors.length]} strokeWidth={2} fill={colors[i % colors.length]} fillOpacity={assessments.length === 1 ? 0.23 : 0.13} isAnimationActive={!reduced} animationDuration={500} />)}
        {assessments.length > 1 && <Legend wrapperStyle={{ fontSize: 12, paddingTop: 5 }} />}
        <Tooltip contentStyle={tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  </figure>
}

export function ContributionChart({ assessment }: { assessment: Assessment }) {
  const reduced = useReducedMotion()
  const data = assessableFactors(assessment).map(factor => ({ label: factor.key === 'slope' ? 'Slope' : factor.label, points: Number(factor.contribution.toFixed(1)), unused: Number((factor.weight - factor.contribution).toFixed(1)) }))
  return <div className="chart-figure contribution-chart">
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <BarChart data={data} layout="vertical" margin={{ top: 12, right: 14, bottom: 3, left: 5 }} barSize={17}>
        <CartesianGrid horizontal={false} stroke="#ddd9ce" strokeDasharray="3 4" />
        <XAxis type="number" domain={[0, 'dataMax']} tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="label" width={90} tick={axisStyle} axisLine={false} tickLine={false} />
        <Bar dataKey="points" name="Earned points" stackId="weight" fill={colors[0]} isAnimationActive={!reduced} animationDuration={500} />
        <Bar dataKey="unused" name="Remaining points" stackId="weight" fill="#e7e3d7" radius={[0, 3, 3, 0]} isAnimationActive={!reduced} animationDuration={500} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#E9E4D955' }} />
      </BarChart>
    </ResponsiveContainer>
  </div>
}

export function GroupedScores({ assessments }: { assessments: Assessment[] }) {
  const reduced = useReducedMotion()
  const data = [{ factor: 'Safety score', ...Object.fromEntries(assessments.map(assessment => [assessment.site.id, assessment.score])) }, ...normalized(assessments)]
  return <div className="chart-figure grouped-chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <BarChart data={data} margin={{ top: 10, right: 10, left: -17, bottom: 3 }} barGap={4}>
      <CartesianGrid vertical={false} stroke="#ddd9ce" strokeDasharray="3 4" /><XAxis dataKey="factor" tick={axisStyle} interval={0} axisLine={false} tickLine={false} /><YAxis domain={[0, 100]} tick={axisStyle} tickLine={false} axisLine={false} />
      {assessments.map((assessment, i) => <Bar key={assessment.site.id} name={assessment.site.name} dataKey={assessment.site.id} fill={colors[i % colors.length]} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={!reduced} animationDuration={500} />)}
      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#E9E4D955' }} />
    </BarChart>
  </ResponsiveContainer></div>
}
