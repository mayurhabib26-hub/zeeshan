import { useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react'
import { motion, useInView, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs: Parameters<typeof clsx>) => twMerge(clsx(...inputs))

// Magic UI Number Ticker, adapted from the published registry.
export function NumberTicker({ value, startValue = 0, delay = 0, className, ...props }: ComponentProps<'span'> & { value: number; startValue?: number; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const motionValue = useMotionValue(startValue)
  const springValue = useSpring(motionValue, { damping: 32, stiffness: 185 })
  const isInView = useInView(ref, { once: true })

  useEffect(() => {
    if (!isInView || reduced) return
    const timer = setTimeout(() => motionValue.set(value), delay * 1000)
    return () => clearTimeout(timer)
  }, [motionValue, isInView, delay, value, reduced])

  useEffect(() => springValue.on('change', latest => {
    if (ref.current && !reduced) ref.current.textContent = String(Math.round(latest))
  }), [springValue, reduced])

  return <span ref={ref} className={cn('tabular-nums', className)} {...props}>{reduced ? value : startValue}</span>
}

// Aceternity Card Spotlight. The pointer-tracked mask is retained with a muted mineral highlight.
export function CardSpotlight({ children, radius = 265, color = '#A9B5A033', className, ...props }: ComponentProps<'div'> & { radius?: number; color?: string }) {
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const reduced = useReducedMotion()
  const maskImage = useMotionTemplate`radial-gradient(${radius}px circle at ${mouseX}px ${mouseY}px, white, transparent 80%)`
  function handleMouseMove({ currentTarget, clientX, clientY }: MouseEvent<HTMLDivElement>) {
    if (reduced) return
    const { left, top } = currentTarget.getBoundingClientRect()
    mouseX.set(clientX - left)
    mouseY.set(clientY - top)
  }
  return <div className={cn('spotlight-card', className)} onMouseMove={handleMouseMove} {...props}>
    {!reduced && <motion.div aria-hidden className="spotlight-mask" style={{ backgroundColor: color, maskImage }} />}
    {children}
  </div>
}

// Aceternity Bento Grid, adapted for a short mission telemetry strip.
export function BentoGrid({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('grid grid-cols-1 md:grid-cols-3', className)}>{children}</div>
}

export function BentoGridItem({ className, title, description, icon }: { className?: string; title: ReactNode; description: ReactNode; icon: ReactNode }) {
  return <div className={cn('bento-item', className)}><div className="telemetry-icon">{icon}</div><div><div className="telemetry-label">{title}</div><div className="telemetry-value">{description}</div></div></div>
}

// Aceternity Sticky Scroll Reveal, using page scroll and a static mobile layout.
export function StickyScroll({ content }: { content: { title: string; description: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 45%'] })
  useMotionValueEvent(scrollYProgress, 'change', latest => {
    const breakpoints = content.map((_, index) => index / content.length)
    const nearest = breakpoints.reduce((best, point, index) => Math.abs(latest - point) < Math.abs(latest - breakpoints[best]) ? index : best, 0)
    setActive(nearest)
  })
  return <div ref={ref} className="workflow-grid"><ol>{content.map((item, index) => <li key={item.title} data-active={active === index}><h3>{item.title}</h3><p>{item.description}</p></li>)}</ol>
    <aside aria-hidden className="workflow-sticky"><motion.div key={active} initial={reduced ? false : { opacity: 0.4 }} animate={{ opacity: 1 }}>{content[active].content}</motion.div></aside>
  </div>
}
