export type Risk = 'Safe' | 'Moderate' | 'High Risk'
export type Factor = 'crater' | 'slope' | 'sunlight' | 'obstacles'
export type Weights = Record<Factor, number>

export interface Site {
  id: string
  name: string
  latitude: number
  longitude: number
  crater: number
  slope: number
  sunlight: number
  obstacles: number
}

export interface ModelSettings {
  weights: Weights
  hazardName: string
}

export interface Assessment {
  site: Site
  score: number
  risk: Risk
  factors: FactorResult[]
}

export interface FactorResult {
  key: Factor
  label: string
  measurement: string
  level: 'Low' | 'Moderate' | 'High'
  quality: number
  contribution: number
  weight: number
  explanation: string
}

export interface AnalysisRun {
  id: string
  name: string
  date: string
  status: 'Completed' | 'Draft'
  sites: Site[]
  settings: ModelSettings
}

export interface Activity {
  id: string
  title: string
  detail: string
  date: string
  kind: 'analysis' | 'site' | 'settings'
  read: boolean
}

export interface Workspace {
  sites: Site[]
  settings: ModelSettings
  history: AnalysisRun[]
  activity: Activity[]
  nextSite: number
}

export const missionName = 'Chandrayaan Simulation'
export const missionId = 'LF–CHD–01'
export const riskClasses = ['Safe', 'Moderate', 'High Risk'] as const
export const factorKeys = ['crater', 'slope', 'sunlight', 'obstacles'] as const
export const defaultSettings: ModelSettings = {
  weights: { crater: 45, slope: 35, sunlight: 20, obstacles: 0 },
  hazardName: 'Surface obstacles',
}

export const siteFields = {
  latitude: { label: 'Latitude (°)', min: -90, max: 90, step: 'any' },
  longitude: { label: 'Longitude (°)', min: -180, max: 180, step: 'any' },
  crater: { label: 'Crater hazard index (%)', min: 0, max: 100, step: 'any' },
  slope: { label: 'Surface slope (°)', min: 0, max: 90, step: 'any' },
  sunlight: { label: 'Sunlight availability (%)', min: 0, max: 100, step: 'any' },
  obstacles: { label: 'Additional hazard index (%)', min: 0, max: 100, step: 'any' },
} as const

export function factorLabel(key: Factor, settings: ModelSettings) {
  return { crater: 'Crater risk', slope: 'Surface slope', sunlight: 'Sunlight', obstacles: settings.hazardName }[key]
}

export function assess(site: Site, settings: ModelSettings): Assessment {
  const hazardLevel = (value: number) => value >= 60 ? 'High' : value >= 30 ? 'Moderate' : 'Low'
  const slopeIndex = Math.min(100, site.slope * 5)
  const inputs = {
    crater: { measurement: `${site.crater}%`, quality: 100 - site.crater, level: hazardLevel(site.crater), explanation: 'A higher crater hazard index reduces the margin for touchdown. This input represents a simulated estimate of crater exposure.' },
    slope: { measurement: `${site.slope}°`, quality: 100 - slopeIndex, level: hazardLevel(slopeIndex), explanation: 'Flatter ground gives the lander more stability. In this model slope suitability falls by five points per degree, reaching zero at 20°.' },
    sunlight: { measurement: `${site.sunlight}%`, quality: site.sunlight, level: site.sunlight >= 78 ? 'High' : site.sunlight >= 50 ? 'Moderate' : 'Low', explanation: 'Greater sunlight availability gives a solar-powered lander more opportunities to generate power during surface operations.' },
    obstacles: { measurement: `${site.obstacles}%`, quality: 100 - site.obstacles, level: hazardLevel(site.obstacles), explanation: 'This configurable hazard accounts for a local surface constraint. A higher index lowers landing suitability when the hazard has a positive weight.' },
  } as const
  const factors = factorKeys.map(key => ({
    key, label: factorLabel(key, settings), ...inputs[key], weight: settings.weights[key],
    contribution: inputs[key].quality * settings.weights[key] / 100,
  }))
  const score = Math.round(factors.reduce((sum, factor) => sum + factor.contribution, 0))
  return { site, score, factors, risk: score >= 85 ? 'Safe' : score >= 65 ? 'Moderate' : 'High Risk' }
}

export function rank(sites: Site[], settings: ModelSettings) {
  return sites.map(site => assess(site, settings)).sort((a, b) =>
    b.score - a.score || b.factors.reduce((sum, f) => sum + f.contribution, 0)
      - a.factors.reduce((sum, f) => sum + f.contribution, 0) || a.site.id.localeCompare(b.site.id),
  )
}

export function assessableFactors(assessment: Assessment) {
  return assessment.factors.filter(factor => factor.key !== 'obstacles' || factor.weight > 0)
}

export function rankingReason(best: Assessment, runnerUp?: Assessment) {
  if (!runnerUp) return `${best.site.name} is the only candidate in this analysis.`
  const difference = best.score - runnerUp.score
  if (!difference) return `${best.site.name} and ${runnerUp.site.name} both display ${best.score}%. Ranking uses the unrounded score first, then the site ID for an exact tie.`
  const advantages = best.factors.map((factor, index) => ({ ...factor, edge: factor.contribution - runnerUp.factors[index].contribution }))
    .filter(factor => factor.edge > 0).sort((a, b) => b.edge - a.edge)
  return `${best.site.name} leads ${runnerUp.site.name} by ${difference} ${difference === 1 ? 'point' : 'points'}. Its largest weighted advantage is ${advantages[0]?.label.toLowerCase() ?? 'the combined assessment'}.`
}

export function coordinate(value: number, latitude: boolean) {
  const direction = latitude ? (value < 0 ? 'S' : 'N') : (value < 0 ? 'W' : 'E')
  return `${Math.abs(value).toFixed(2)}° ${direction}`
}

export function coordinates(site: Site) {
  return `${coordinate(site.latitude, true)} · ${coordinate(site.longitude, false)}`
}

export const riskTone = (risk: Risk) => ({ Safe: 'safe', Moderate: 'moderate', 'High Risk': 'high' })[risk]
export const dateLabel = (date: string) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(date))

const sites: Site[] = [
  { id: 'LS-01', name: 'Site A', latitude: -89.35, longitude: 44.12, crater: 7, slope: 2, sunlight: 88, obstacles: 10 },
  { id: 'LS-02', name: 'Site B', latitude: -88.94, longitude: 73.65, crater: 64, slope: 7, sunlight: 78, obstacles: 54 },
  { id: 'LS-03', name: 'Site C', latitude: -89.51, longitude: 26.80, crater: 31, slope: 3, sunlight: 77, obstacles: 29 },
]

export const initialWorkspace: Workspace = {
  sites, settings: defaultSettings, nextSite: 4,
  history: [
    { id: 'LF-003', name: missionName, date: '2025-05-24T10:42:00Z', status: 'Completed', sites, settings: defaultSettings },
    { id: 'LF-002', name: 'Polar Illumination Study', date: '2025-05-19T08:15:00Z', status: 'Completed', sites: [sites[1], { ...sites[2], sunlight: 86 }], settings: defaultSettings },
    { id: 'LF-001', name: 'South Pole Reconnaissance', date: '2025-05-12T07:30:00Z', status: 'Draft', sites: [sites[0]], settings: defaultSettings },
  ],
  activity: [
    { id: 'activity-3', title: 'Landing recommendation generated', detail: 'Site A ranked first with a 91% safety score.', date: '2025-05-24T10:42:00Z', kind: 'analysis', read: false },
    { id: 'activity-2', title: 'Risk analysis completed', detail: 'Terrain and illumination assessed for 3 candidates.', date: '2025-05-24T10:18:00Z', kind: 'analysis', read: false },
    { id: 'activity-1', title: 'Candidate locations imported', detail: 'Three simulated lunar sites added to the mission.', date: '2025-05-24T09:55:00Z', kind: 'site', read: true },
  ],
}
