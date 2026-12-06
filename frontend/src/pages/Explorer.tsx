import { useRef, useState, type PointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Compass, Crosshair, Layers3, MapPin, Minus, Mountain, Plus, RotateCcw, ScanLine, Sun } from 'lucide-react'
import { DetailLink, EmptyState, PageTitle, RiskBadge, ScoreRing, Select, SimulationNote, Tooltip } from '../components/ui'
import { useMission } from '../mission/context'
import { coordinate, coordinates, riskClasses, riskTone, type Site } from '../mission/model'

const layerLabels = { imagery: 'Terrain imagery', grid: 'Coordinate grid', markers: 'Candidate sites', halos: 'Risk halos' }
const gridSteps = [0.2, 0.4, 0.6, 0.8]
const center = { x: 0, y: 0 }

export default function Explorer() {
  const { data, ranked } = useMission()
  const [params, setParams] = useSearchParams()
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState(center)
  const [layerPanel, setLayerPanel] = useState(false)
  const [layers, setLayers] = useState({ imagery: true, grid: true, markers: true, halos: false })
  const frame = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; pan: typeof center } | null>(null)
  const selected = ranked.find(result => result.site.id === params.get('site')) ?? ranked[0]
  const grid = {
    south: Math.min(-89.85, ...data.sites.map(site => site.latitude - 0.15)),
    north: Math.max(-88.6, ...data.sites.map(site => site.latitude + 0.15)),
    west: Math.min(0, ...data.sites.map(site => site.longitude - 8)),
    east: Math.max(90, ...data.sites.map(site => site.longitude + 8)),
  }
  const latitudeSpan = grid.north - grid.south
  const longitudeSpan = grid.east - grid.west

  function position(site: Site) {
    return { x: (site.longitude - grid.west) / longitudeSpan, y: (grid.north - site.latitude) / latitudeSpan }
  }

  function clampPan(next: typeof center, scale: number) {
    const width = frame.current?.clientWidth ?? 0
    const height = frame.current?.clientHeight ?? 0
    const limitX = width * (scale - 1) / 2
    const limitY = height * (scale - 1) / 2
    return { x: Math.max(-limitX, Math.min(limitX, next.x)), y: Math.max(-limitY, Math.min(limitY, next.y)) }
  }

  function changeZoom(value: number) {
    const next = Math.max(1, Math.min(3, value))
    setZoom(next)
    setPan(previous => clampPan({ x: previous.x * next / zoom, y: previous.y * next / zoom }, next))
  }

  function focusSite(site: Site) {
    setParams({ site: site.id }, { replace: true })
    const point = position(site)
    setPan(clampPan({ x: (0.5 - point.x) * (frame.current?.clientWidth ?? 0) * zoom, y: (0.5 - point.y) * (frame.current?.clientHeight ?? 0) * zoom }, zoom))
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (zoom === 1 || event.button !== 0 || (event.target as HTMLElement).closest('button, a, label')) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, pan }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const origin = drag.current
    if (!origin || origin.id !== event.pointerId) return
    setPan(clampPan({ x: origin.pan.x + event.clientX - origin.x, y: origin.pan.y + event.clientY - origin.y }, zoom))
  }

  return <>
    <PageTitle title="Mission Explorer" description="Inspect simulated landing sites across a lunar south pole terrain view." action={<Link to="/sites" className="button secondary"><MapPin size={16} /> Manage sites</Link>} />
    <div className="explorer-layout">
      <section className="terrain-panel" aria-label="Lunar terrain explorer">
        <div className="terrain-toolbar"><div><Compass size={18} /><strong>South Polar Region</strong></div><span>TRAINING OVERLAY</span></div>
        <div ref={frame} className={`map-viewport ${zoom > 1 ? 'pannable' : ''}`} onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null }}>
          <div className="map-world" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
            {layers.imagery && <img draggable={false} src="./shackleton.jpg" alt="Shackleton crater mosaic from LROC and ShadowCam" className="map-image" />}
            {layers.grid && <div className="map-grid" aria-hidden>{gridSteps.map(value => <div key={value} className="longitude-line" style={{ left: `${value * 100}%` }}><span>{coordinate(grid.west + longitudeSpan * value, false)}</span></div>)}{gridSteps.map(value => <div key={value} className="latitude-line" style={{ top: `${value * 100}%` }}><span>{coordinate(grid.north - latitudeSpan * value, true)}</span></div>)}</div>}
            {layers.markers && ranked.map(result => {
              const point = position(result.site)
              const active = selected?.site.id === result.site.id
              return <button type="button" key={result.site.id} aria-label={`Inspect ${result.site.name}, ${result.risk}`} aria-pressed={active} className={`map-marker ${riskTone(result.risk)} ${layers.halos ? 'has-halo' : ''}`} style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%`, transform: `translate(-50%, -50%) scale(${1 / zoom})` }} onClick={() => setParams({ site: result.site.id }, { replace: true })}>
                <span className="marker-point"><Crosshair size={16} /></span><span className="marker-label">{result.site.name}</span>
              </button>
            })}
          </div>
          <div className="map-controls" aria-label="Map controls">
            <Tooltip text="Zoom in"><button aria-label="Zoom in" onClick={() => changeZoom(zoom + 0.5)} disabled={zoom === 3}><Plus size={19} /></button></Tooltip>
            <Tooltip text="Zoom out"><button aria-label="Zoom out" onClick={() => changeZoom(zoom - 0.5)} disabled={zoom === 1}><Minus size={19} /></button></Tooltip>
            <Tooltip text="Reset map"><button aria-label="Reset map" onClick={() => { setZoom(1); setPan(center) }}><RotateCcw size={16} /></button></Tooltip>
            <Tooltip text="Map layers"><button aria-label="Map layers" aria-expanded={layerPanel} aria-controls="map-layers" onClick={() => setLayerPanel(open => !open)}><Layers3 size={17} /></button></Tooltip>
          </div>
          {layerPanel && <fieldset id="map-layers" className="map-layer-menu"><legend>Map layers</legend>{Object.entries(layerLabels).map(([key, label]) => {
            const layer = key as keyof typeof layers
            return <label key={layer}><input type="checkbox" checked={layers[layer]} onChange={event => setLayers({ ...layers, [layer]: event.target.checked })} />{label}</label>
          })}</fieldset>}
          <div className="map-scale" aria-label={`Map magnification ${zoom} times`}>{zoom.toFixed(1)}×</div>
        </div>
        <div className="terrain-legend">{riskClasses.map(risk => <span key={risk} className={riskTone(risk)}><i className="dot" />{risk}</span>)}<a href="https://www.nasa.gov/missions/lro/nasa-moon-camera-mosaic-sheds-light-on-lunar-south-pole/" target="_blank" rel="noreferrer">LROC / ShadowCam imagery</a></div>
      </section>
      <aside className="panel inspector" aria-label="Site inspector">
        <div className="inspector-header"><Crosshair size={18} /><h2>Site Inspector</h2></div>
        {selected ? <>
          <label className="field"><span>Candidate site</span><Select value={selected.site.id} onChange={event => { const site = data.sites.find(item => item.id === event.target.value); if (site) focusSite(site) }}>{data.sites.map(site => <option key={site.id} value={site.id}>{site.name} · {site.id}</option>)}</Select></label>
          <div className="inspector-name"><div><h3>{selected.site.name}</h3><p className="mono coordinate">{coordinates(selected.site)}</p></div><RiskBadge risk={selected.risk} /></div>
          <ScoreRing score={selected.score} risk={selected.risk} />
          <dl className="inspector-factors">{[ScanLine, Mountain, Sun].map((Icon, i) => { const factor = selected.factors[i]; return <div key={factor.key}><dt><Icon size={16} />{factor.label}</dt><dd><span>{factor.level}</span><strong className="mono">{factor.measurement}</strong></dd></div> })}</dl>
          <Link className="button primary" to={`/analysis?site=${encodeURIComponent(selected.site.id)}`}><ScanLine size={16} /> View risk analysis</Link>
        </> : <EmptyState title="No sites to inspect">Add a candidate to see its safety assessment.<DetailLink to="/sites">Manage landing sites</DetailLink></EmptyState>}
      </aside>
    </div>
    <SimulationNote>Terrain photograph from LROC and ShadowCam. The grid, site markers and coordinates use a simulated frame independent of the imagery’s geographic projection.</SimulationNote>
  </>
}
