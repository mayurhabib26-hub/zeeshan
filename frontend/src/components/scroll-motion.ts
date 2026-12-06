import { useLayoutEffect, useRef } from 'react'
import Lenis from 'lenis'
import { useReducedMotion, type MotionProps } from 'motion/react'
import 'lenis/dist/lenis.css'

export function useSmoothPageScroll(pathname: string) {
  const scroll = useRef<Lenis | null>(null)

  useLayoutEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')

    function updateScrolling() {
      if (preference.matches) {
        scroll.current?.destroy()
        scroll.current = null
      } else if (!scroll.current) {
        scroll.current = new Lenis({ autoRaf: true, lerp: 0.15, syncTouch: false, allowNestedScroll: true })
      }
    }

    updateScrolling()
    preference.addEventListener('change', updateScrolling)
    return () => {
      preference.removeEventListener('change', updateScrolling)
      scroll.current?.destroy()
      scroll.current = null
    }
  }, [])

  useLayoutEffect(() => {
    scroll.current?.reset()
    if (scroll.current) scroll.current.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
}

export function stopPageScrollMomentum() {
  Lenis.get(document.documentElement)?.reset()
}

export function useScrollReveal(): MotionProps {
  const reduced = useReducedMotion()
  return reduced ? {} : {
    initial: { opacity: 0.55, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.38, ease: 'easeOut' },
  }
}
