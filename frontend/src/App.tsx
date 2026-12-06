import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Activity, Bell, ChartNoAxesCombined, CheckCircle2, ChevronDown, ChevronRight, Compass, History, LayoutGrid, MapPin, Menu, Orbit, Satellite, Search, Settings2, Target, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, useScroll } from 'motion/react'
import { useSmoothPageScroll } from './components/scroll-motion'
import { Dialog, DialogContent, DialogDescription, DialogTitle, Tooltip, useDialogState } from './components/ui'
import { useMission } from './mission/context'
import { coordinates, dateLabel, missionId, missionName } from './mission/model'
import { isRemoteWorkspace } from './mission/repository'
import { Overview } from './pages/Overview'

const Explorer = lazy(() => import('./pages/Explorer'))
const LandingSites = lazy(() => import('./pages/LandingSites'))
const RiskAnalysis = lazy(() => import('./pages/RiskAnalysis'))
const Comparison = lazy(() => import('./pages/Comparison'))
const Recommendations = lazy(() => import('./pages/Recommendations'))
const MissionHistory = lazy(() => import('./pages/MissionHistory'))
const Settings = lazy(() => import('./pages/Settings'))

const routes = [
  { to: '/', label: 'Overview', short: 'Overview', icon: LayoutGrid },
  { to: '/explorer', label: 'Mission Explorer', short: 'Explorer', icon: Compass },
  { to: '/sites', label: 'Landing Sites', short: 'Sites', icon: MapPin },
  { to: '/analysis', label: 'Risk Analysis', short: 'Analysis', icon: Activity },
  { to: '/comparison', label: 'Site Comparison', short: 'Compare', icon: ChartNoAxesCombined },
  { to: '/recommendations', label: 'Recommendations', short: 'Selection', icon: Target },
  { to: '/history', label: 'Mission History', short: 'History', icon: History },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings2 },
]

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return <Link to="/" className="brand" aria-label="Lunar Frontier home" onClick={onNavigate}><Orbit size={29} strokeWidth={1.4} aria-hidden /><span>LUNAR<br />FRONTIER</span></Link>
}

function Navigation({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const reduced = useReducedMotion()
  return <nav className="rail-links" aria-label="Mission navigation">
    {routes.map(({ to, label, short, icon: Icon }) => {
      const link = <NavLink end to={to} className="rail-link" aria-label={label} onClick={onNavigate}>
        {({ isActive }) => <>{isActive && <motion.span className="nav-active" layoutId={reduced ? undefined : mobile ? 'mobile-active' : 'rail-active'} transition={{ duration: 0.18 }} />}<Icon size={19} strokeWidth={1.65} aria-hidden /><span>{mobile ? label : short}</span></>}
      </NavLink>
      return mobile ? <div key={to}>{link}</div> : <Tooltip key={to} text={label}>{link}</Tooltip>
    })}
  </nav>
}

type Overlay = 'search' | 'notifications' | 'profile' | 'menu'

export function App() {
  const location = useLocation()
  const { data, busy, commit, toast, dismissToast } = useMission()
  const { value: overlay, open: overlayOpen, show: showOverlay, close: closeOverlay } = useDialogState<Overlay>()
  const [query, setQuery] = useState('')
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  useSmoothPageScroll(location.pathname)
  const { label: current, icon: CurrentIcon } = routes.find(route => route.to === location.pathname) ?? routes[0]
  const hasCandidates = data.sites.length > 0
  const unread = data.activity.filter(item => !item.read).length
  const normalizedQuery = query.trim().toLowerCase()
  const siteResults = data.sites.filter(site => `${site.name} ${site.id} ${coordinates(site)}`.toLowerCase().includes(normalizedQuery))
  const pageResults = routes.filter(route => route.label.toLowerCase().includes(normalizedQuery))

  useEffect(() => {
    document.title = `${current} · Lunar Frontier`
  }, [current])

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setQuery('')
        showOverlay('search')
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [showOverlay])

  async function markRead() {
    try {
      await commit(workspace => ({ ...workspace, activity: workspace.activity.map(item => ({ ...item, read: true })) }))
    } catch { /* The workspace toast reports persistence errors. */ }
  }

  return <div className="app-shell">
    <a href="#main-content" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus() }}>Skip to content</a>
    <aside className="rail"><Brand /><Navigation /><div className="rail-bottom"><span className="dot" /><span>SIM MODE</span></div></aside>
    <header className="topbar">
      <div className="mission-context">
        <button className="bar-control mobile-menu" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={overlayOpen && overlay === 'menu'} onClick={() => showOverlay('menu')}><Menu size={21} aria-hidden /></button>
        <Link className="mission-link" to="/" aria-label={`${missionName}, mission overview`}>
          <span className="mission-mark"><Satellite size={21} strokeWidth={1.5} aria-hidden /></span>
          <span className="mission-caption">
            <span className="mission-title">{missionName}</span>
            <span className="mission-code mono">{missionId}</span>
            <span className="mission-route">{current}</span>
          </span>
        </Link>
      </div>
      <button className="bar-control workspace-trigger" aria-label={`Switch workspace, ${current}`} aria-haspopup="dialog" aria-expanded={overlayOpen && overlay === 'menu'} onClick={() => showOverlay('menu')}>
        <CurrentIcon size={17} aria-hidden /><span>{current}</span><ChevronDown size={14} aria-hidden />
      </button>
      <div className="topbar-right">
        <div className="mission-status" data-ready={hasCandidates} title={hasCandidates ? 'Analysis ready' : 'No candidates'}><span className="dot" /><span className="mission-status-text">{hasCandidates ? 'Analysis ready' : 'No candidates'}</span></div>
        <div className="topbar-actions" role="group" aria-label="Workspace controls">
          <button className="bar-control search-trigger" onClick={() => { setQuery(''); showOverlay('search') }} aria-label="Search workspace" aria-haspopup="dialog"><Search size={17} aria-hidden /><span>Search</span><kbd>Ctrl K</kbd></button>
          <Tooltip text="Notifications"><button className="bar-control notification-button" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-haspopup="dialog" onClick={() => showOverlay('notifications')}><Bell size={19} aria-hidden />{unread > 0 && <i aria-hidden />}</button></Tooltip>
          <button className="bar-control profile-trigger" aria-label="User profile" aria-haspopup="dialog" onClick={() => showOverlay('profile')}><span className="avatar" aria-hidden>MA</span><ChevronDown size={13} aria-hidden /></button>
        </div>
      </div>
      {!reduced && <motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden />}
    </header>
    <main id="main-content" className="main-content" tabIndex={-1}>
      <motion.div key={location.pathname} className="page" initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
        <Suspense fallback={<div className="panel route-loading" role="status">Loading {current.toLowerCase()}…</div>}>
          <Routes><Route path="/" element={<Overview />} /><Route path="/explorer" element={<Explorer />} /><Route path="/sites" element={<LandingSites />} /><Route path="/analysis" element={<RiskAnalysis />} /><Route path="/comparison" element={<Comparison />} /><Route path="/recommendations" element={<Recommendations />} /><Route path="/history" element={<MissionHistory />} /><Route path="/settings" element={<Settings />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>
        </Suspense>
      </motion.div>
      <footer className="app-footer"><span>LUNAR FRONTIER <span className="footer-divider">/</span> Academic simulation</span><span>Lunar Landing Site Selection &amp; Risk Analysis System</span></footer>
    </main>
    <Dialog open={overlayOpen} onOpenChange={open => { if (!open) closeOverlay() }}>
      {overlay === 'menu' && <DialogContent className="drawer workspace-menu" overlayClassName="workspace-overlay" onOpenAutoFocus={event => {
        const activeLink = (event.target as HTMLElement)?.querySelector<HTMLAnchorElement>('.rail-link[aria-current="page"]')
        if (activeLink) {
          event.preventDefault()
          activeLink.focus()
        }
      }}><DialogTitle className="workspace-menu-title max-[760px]:sr-only">Mission workspaces</DialogTitle><DialogDescription className="sr-only">Select a mission workspace.</DialogDescription><Brand onNavigate={closeOverlay} /><Navigation mobile onNavigate={closeOverlay} /></DialogContent>}
      {overlay === 'search' && <DialogContent className="search-dialog"><DialogTitle>Search workspace</DialogTitle><DialogDescription>Find a landing site or jump to a workspace.</DialogDescription>
        <div className="search-field"><Search size={18} /><input className="input" type="search" aria-label="Search sites and pages" value={query} onChange={event => setQuery(event.target.value)} placeholder="Site name, ID or page" /></div>
        <div className="search-results">{pageResults.map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={closeOverlay}><Icon size={17} />{label}<ChevronRight size={14} /></Link>)}
          {siteResults.map(site => <Link key={site.id} to={`/explorer?site=${encodeURIComponent(site.id)}`} onClick={closeOverlay}><MapPin size={17} />{site.name}<span className="mono">{site.id}</span></Link>)}
          {!pageResults.length && !siteResults.length && <p>No sites or pages match “{query}”.</p>}
        </div>
      </DialogContent>}
      {overlay === 'notifications' && <DialogContent className="header-dialog"><DialogTitle>Notifications</DialogTitle><DialogDescription>{unread ? `${unread} unread mission updates` : 'You’re up to date.'}</DialogDescription>
        <div className="notification-list">{data.activity.slice(0, 8).map(item => <article key={item.id} className={item.read ? '' : 'unread'}><strong>{item.title}</strong><p>{item.detail}</p><time dateTime={item.date}>{dateLabel(item.date)}</time></article>)}{!data.activity.length && <p>No notifications yet.</p>}</div>
        {unread > 0 && <button className="button secondary" onClick={markRead} disabled={busy}>Mark all as read</button>}
      </DialogContent>}
      {overlay === 'profile' && <DialogContent className="header-dialog"><DialogTitle>Mission Analyst</DialogTitle><DialogDescription>Simulation workspace profile</DialogDescription><p>{isRemoteWorkspace ? 'Connected to the shared mission workspace.' : 'Changes are saved in this browser.'}</p><Link to="/settings" className="button secondary" onClick={closeOverlay}><Settings2 size={16} /> Workspace settings</Link></DialogContent>}
    </Dialog>
    <AnimatePresence>{toast && <motion.div className={`toast ${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      {toast.type === 'success' ? <CheckCircle2 size={19} /> : <Activity size={19} />}<span>{toast.title}</span><button className="icon-button" aria-label="Dismiss notification" onClick={dismissToast}><X size={17} /></button>
    </motion.div>}</AnimatePresence>
  </div>
}
