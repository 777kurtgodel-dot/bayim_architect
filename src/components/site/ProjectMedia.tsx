'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { Media } from '@/payload-types'
import { Img } from './Img'

export type MediaItem = { id?: string | null; image: Media | number; kind?: string | null; caption?: string | null }

type Labels = { prev: string; next: string; close: string; open: string; of: string }

const isMedia = (m: MediaItem): m is MediaItem & { image: Media } => typeof m.image === 'object' && m.image !== null

/** Полноэкранный просмотр с перелистыванием стрелками, клавишами и свайпом */
function Lightbox({
  items,
  index,
  setIndex,
  labels,
  kinds,
}: {
  items: (MediaItem & { image: Media })[]
  index: number | null
  setIndex: (i: number | null) => void
  labels: Labels
  kinds: Record<string, string>
}) {
  const n = items.length
  const go = useCallback((d: number) => setIndex(index === null ? null : (index + d + n) % n), [index, n, setIndex])
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    if (index === null) return
    document.documentElement.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndex(null)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = ''
    }
  }, [index, go, setIndex])

  if (index === null || !items[index]) return null
  const current = items[index]
  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      onClick={() => setIndex(null)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
        touchX.current = null
      }}
    >
      <button type="button" className="lightbox__close" aria-label={labels.close} onClick={() => setIndex(null)}>
        ×
      </button>
      {n > 1 && (
        <button
          type="button"
          className="lightbox__nav lightbox__nav--prev"
          aria-label={labels.prev}
          onClick={(e) => {
            e.stopPropagation()
            go(-1)
          }}
        >
          ‹
        </button>
      )}
      <figure onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={current.image.id} src={current.image.sizes?.large?.url || current.image.url || ''} alt={current.image.alt || ''} />
        <figcaption>
          <span className="lightbox__count">
            {index + 1} {labels.of} {n}
          </span>
          {[kinds[current.kind || 'photo'], current.caption].filter(Boolean).join(' — ')}
        </figcaption>
      </figure>
      {n > 1 && (
        <button
          type="button"
          className="lightbox__nav lightbox__nav--next"
          aria-label={labels.next}
          onClick={(e) => {
            e.stopPropagation()
            go(1)
          }}
        >
          ›
        </button>
      )}
    </div>
  )
}

/**
 * Карусель фотографий объекта в верхней части страницы проекта:
 * текущий кадр по центру, соседние — по бокам с перспективой (как стопка слайдов).
 * Листается стрелками, точками, свайпом и клавишами; сама переключается каждые 6 секунд,
 * пока посетитель не навёл курсор. Клик по центральному кадру открывает его на весь экран.
 */
export function ProjectCarousel({ items, labels, kinds }: { items: MediaItem[]; labels: Labels; kinds: Record<string, string> }) {
  const slides = items.filter(isMedia)
  const n = slides.length
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const drag = useRef<{ x: number } | null>(null)
  const dragged = useRef(false)
  const root = useRef<HTMLDivElement>(null)

  const go = useCallback((d: number) => setActive((a) => (a + d + n) % n), [n])

  useEffect(() => {
    if (n < 2 || paused || open !== null) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setInterval(() => go(1), 6000)
    return () => window.clearInterval(t)
  }, [n, paused, open, go])

  if (!n) return null

  // Смещение слайда относительно активного с учётом «кольца»: -2…2
  const offsetOf = (i: number) => {
    let d = i - active
    if (d > n / 2) d -= n
    if (d < -n / 2) d += n
    return d
  }

  return (
    <div
      ref={root}
      className={`pcarousel ${n === 1 ? 'pcarousel--single' : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.open}
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        drag.current = { x: e.clientX }
        dragged.current = false
      }}
      onPointerUp={(e) => {
        const d = drag.current
        drag.current = null
        if (!d) return
        const dx = e.clientX - d.x
        dragged.current = Math.abs(dx) > 8
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
      }}
    >
      <div className="pcarousel__stage">
        {slides.map((s, i) => {
          const off = offsetOf(i)
          const abs = Math.abs(off)
          const hidden = abs > 2
          return (
            <button
              type="button"
              key={s.id || i}
              className={`pcarousel__slide ${off === 0 ? 'is-active' : ''}`}
              style={{ '--off': off, '--abs': abs, zIndex: 10 - abs, opacity: hidden ? 0 : 1, pointerEvents: hidden ? 'none' : undefined } as React.CSSProperties}
              aria-hidden={off !== 0}
              tabIndex={off === 0 ? 0 : -1}
              aria-label={off === 0 ? `${labels.open}: ${s.caption || kinds[s.kind || 'photo'] || ''}` : undefined}
              onClick={() => {
                // После перетаскивания клик не открывает кадр
                if (dragged.current) {
                  dragged.current = false
                  return
                }
                if (off === 0) setOpen(i)
                else setActive(i)
              }}
            >
              <Img media={s.image} priority={i === 0} sizes="(max-width: 700px) 92vw, 70vw" />
              {off === 0 && s.caption && <span className="pcarousel__caption">{s.caption}</span>}
            </button>
          )
        })}
      </div>

      {n > 1 && (
        <div className="pcarousel__controls">
          <button type="button" className="pcarousel__arrow" aria-label={labels.prev} onClick={() => go(-1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <div className="pcarousel__dots" role="tablist">
            {slides.map((s, i) => (
              <button
                type="button"
                key={s.id || i}
                role="tab"
                aria-selected={i === active}
                aria-label={`${i + 1} ${labels.of} ${n}`}
                className={i === active ? 'is-active' : ''}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
          <span className="pcarousel__count" aria-live="polite">
            {String(active + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
          </span>
          <button type="button" className="pcarousel__arrow" aria-label={labels.next} onClick={() => go(1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}

      <Lightbox items={slides} index={open} setIndex={setOpen} labels={labels} kinds={kinds} />
    </div>
  )
}

/** Планировки и чертежи объекта: сетка превью, по клику — просмотр на весь экран */
export function PlanGallery({ items, labels, kinds }: { items: MediaItem[]; labels: Labels; kinds: Record<string, string> }) {
  const plans = items.filter(isMedia)
  const [open, setOpen] = useState<number | null>(null)
  if (!plans.length) return null
  return (
    <>
      <div className={`plans plans--${Math.min(plans.length, 3)}`}>
        {plans.map((p, i) => (
          <button type="button" key={p.id || i} className="plans__item" onClick={() => setOpen(i)} aria-label={`${labels.open}: ${p.caption || kinds.plan}`}>
            <Img media={p.image} sizes="(max-width: 700px) 100vw, 50vw" />
            {p.caption && <span className="plans__caption">{p.caption}</span>}
            <span className="plans__zoom" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.5 4.5M11 8v6M8 11h6" />
              </svg>
            </span>
          </button>
        ))}
      </div>
      <Lightbox items={plans} index={open} setIndex={setOpen} labels={labels} kinds={kinds} />
    </>
  )
}
