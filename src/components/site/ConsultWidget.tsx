'use client'

import React, { useEffect, useState } from 'react'
import type { Dictionary } from '@/lib/i18n'
import { WhatsAppIcon } from './Icons'

const KEY = 'consult-widget-hidden'

/**
 * Мини-окошко «Получить консультацию» в правом нижнем углу каждой страницы (на компьютере).
 * Кнопка ведёт в WhatsApp. Крестик сворачивает окошко в круглую кнопку WhatsApp до конца визита;
 * клик по круглой кнопке разворачивает его снова. На телефоне вместо окошка — нижняя панель.
 */
export function ConsultWidget({ dict, whatsappHref }: { dict: Dictionary; whatsappHref: string }) {
  const t = dict.consultWidget
  // До загрузки скрипта окошко не показываем, чтобы оно не мигало у тех, кто его уже свернул
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let hidden = false
    try {
      hidden = sessionStorage.getItem(KEY) === '1'
    } catch {
      /* sessionStorage может быть недоступен */
    }
    if (hidden) return
    const timer = window.setTimeout(() => setOpen(true), 1200)
    return () => window.clearTimeout(timer)
  }, [])

  const toggle = (value: boolean) => {
    setOpen(value)
    try {
      sessionStorage.setItem(KEY, value ? '0' : '1')
    } catch {
      /* ничего страшного */
    }
  }

  return (
    <div className="consult">
      <div className="consult__card" id="consult-card" role="complementary" aria-label={t.title} hidden={!open}>
        <button type="button" className="consult__close" aria-label={t.hide} onClick={() => toggle(false)}>
          ×
        </button>
        <p className="consult__title">{t.title}</p>
        <p className="consult__text">{t.text}</p>
        <a className="btn btn--accent" href={whatsappHref} target="_blank" rel="noreferrer">
          <WhatsAppIcon size={18} /> {t.button}
        </a>
      </div>
      {open ? (
        <a className="wa-float" href={whatsappHref} target="_blank" rel="noreferrer" aria-label={dict.cta.whatsapp}>
          <WhatsAppIcon size={30} />
        </a>
      ) : (
        <button
          type="button"
          className="wa-float"
          aria-label={t.title}
          aria-expanded={false}
          aria-controls="consult-card"
          onClick={() => toggle(true)}
          style={{ border: 0, cursor: 'pointer' }}
        >
          <WhatsAppIcon size={30} />
        </button>
      )}
    </div>
  )
}
