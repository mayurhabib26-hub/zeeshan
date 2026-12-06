import { useCallback, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { Check, ChevronDown, CircleHelp, Crosshair, Database, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { riskTone, type Risk } from '../mission/model'
import { cn, NumberTicker } from './registry'
import { stopPageScrollMomentum } from './scroll-motion'

// Radix shadcn/ui registry primitives, styled for the mission workspace.
export const Dialog = DialogPrimitive.Root
export const DialogClose = DialogPrimitive.Close
export const DialogTitle = DialogPrimitive.Title
export const DialogDescription = DialogPrimitive.Description
export function useDialogState<T>() {
  const [state, setState] = useState<{ value: T | null; open: boolean }>({ value: null, open: false })
  const show = useCallback((value: T) => setState({ value, open: true }), [])
  const close = useCallback(() => setState(current => ({ ...current, open: false })), [])
  return { ...state, show, close }
}

export function DialogContent({ children, className, overlayClassName, onOpenAutoFocus, onCloseAutoFocus, ...props }: ComponentProps<typeof DialogPrimitive.Content> & { overlayClassName?: string }) {
  const opener = useRef<HTMLElement | null>(null)
  return <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className={cn('dialog-overlay', overlayClassName)} data-lenis-prevent="" />
    <DialogPrimitive.Content data-slot="dialog-content" data-lenis-prevent="" className={cn('dialog-content', className)} {...props}
      onOpenAutoFocus={event => {
        stopPageScrollMomentum()
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        onOpenAutoFocus?.(event)
      }}
      onCloseAutoFocus={event => {
        onCloseAutoFocus?.(event)
        if (!event.defaultPrevented && opener.current?.isConnected) {
          event.preventDefault()
          opener.current.focus()
        }
      }}>
      {children}
      <DialogPrimitive.Close className="icon-button dialog-close" aria-label="Close"><X size={18} /></DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
}

export const TooltipProvider = TooltipPrimitive.Provider
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return <TooltipPrimitive.Root>
    <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
    <TooltipPrimitive.Portal><TooltipPrimitive.Content className="ui-tooltip" sideOffset={8}>{text}<TooltipPrimitive.Arrow className="tooltip-arrow" /></TooltipPrimitive.Content></TooltipPrimitive.Portal>
  </TooltipPrimitive.Root>
}

export const Tabs = TabsPrimitive.Root
export const TabsContent = TabsPrimitive.Content
export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List data-slot="tabs-list" className={cn('tab-list', className)} {...props} />
}
export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger" className={cn('tab-trigger', className)} {...props} />
}

export function Table({ className, ...props }: ComponentProps<'table'>) {
  return <div data-slot="table-container" className="table-scroll" tabIndex={0} role="region" aria-label={props['aria-label']}><table data-slot="table" className={cn('data-table', className)} {...props} /></div>
}

export function Select({ children, className, ...props }: ComponentProps<'select'>) {
  return <span className={cn('select-wrap', className)}><select className="input" {...props}>{children}</select><ChevronDown size={15} className="select-arrow" aria-hidden /></span>
}

export function PageTitle({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action && <div className="page-actions">{action}</div>}</div>
}

export function SectionTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>
}

export function RiskBadge({ risk }: { risk: Risk }) {
  return <span className={`risk-badge ${riskTone(risk)}`}><span className="dot" />{risk}</span>
}

export function SimulationNote({ children }: { children?: ReactNode }) {
  return <div className="simulation-note"><Database size={16} aria-hidden /><span>{children ?? 'Simulated data for academic analysis. Landing decisions require independent validation.'}</span></div>
}

export function Meter({ value, tone = '', label }: { value: number; tone?: string; label: string }) {
  const reduced = useReducedMotion()
  return <div className={`meter ${tone}`} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
    <motion.span initial={reduced ? false : { width: 0 }} whileInView={{ width: `${value}%` }} viewport={{ once: true }} transition={{ duration: reduced ? 0 : 0.6 }} />
  </div>
}

export function ScoreRing({ score, risk }: { score: number; risk: Risk }) {
  const reduced = useReducedMotion()
  return <div className={`score-ring ${riskTone(risk)}`} aria-label={`${score}% safety score`}>
    <svg viewBox="0 0 120 120" aria-hidden>
      <circle cx="60" cy="60" r="51" pathLength="100" className="ring-track" />
      <motion.circle cx="60" cy="60" r="51" pathLength="100" className="ring-fill" strokeDasharray="100" initial={reduced ? false : { strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - score }} transition={{ duration: reduced ? 0 : 0.65 }} />
    </svg>
    <div className="ring-text" aria-hidden><strong><NumberTicker value={score} />%</strong><span>Safety score</span></div>
  </div>
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty-state"><Crosshair size={28} aria-hidden /><h2>{title}</h2><p>{children}</p>{action}</div>
}

export function DetailLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="text-link" to={to}>{children}</Link>
}

export function Help({ text }: { text: string }) {
  return <Tooltip text={text}><button type="button" className="help-button" aria-label={text}><CircleHelp size={16} /></button></Tooltip>
}

export function SavedIndicator() {
  return <span className="saved-indicator"><Check size={14} /> Settings saved</span>
}
