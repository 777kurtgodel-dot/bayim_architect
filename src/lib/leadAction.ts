'use server'

import { headers } from 'next/headers'
import { getPayloadClient } from './payload'

export type LeadState = { ok: boolean; error?: 'required' | 'rate' | 'server' } | null

// Ограничение частоты: не больше 5 заявок с одного IP за 10 минут
const hits = new Map<string, number[]>()
const WINDOW = 10 * 60_000
const rateLimited = (ip: string) => {
  const now = Date.now()
  if (hits.size > 5000) {
    for (const [key, times] of hits) if (times.every((t) => now - t > WINDOW)) hits.delete(key)
  }
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW)
  recent.push(now)
  hits.set(ip, recent)
  return recent.length > 5
}

const str = (fd: FormData, key: string, max = 500) => {
  const v = fd.get(key)
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

export async function submitLead(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown'

  // Защита от спама: скрытое поле-ловушка и слишком быстрая отправка (боты заполняют форму мгновенно)
  const honeypot = str(fd, 'company_website')
  const startedAt = Number(str(fd, 'started_at')) || 0
  const isBot = Boolean(honeypot) || (startedAt > 0 && Date.now() - startedAt < 2500)

  if (rateLimited(ip)) return { ok: false, error: 'rate' }

  const name = str(fd, 'name', 120)
  const phone = str(fd, 'phone', 40)
  if (!name || phone.replace(/\D/g, '').length < 6) return { ok: false, error: 'required' }

  // Боту отвечаем «успехом», чтобы он не пробовал снова
  if (isBot) return { ok: true }

  const payload = await getPayloadClient()

  try {
    await payload.create({
      collection: 'leads',
      overrideAccess: true,
      data: {
        name,
        phone,
        message: str(fd, 'message', 4000) || undefined,
        consent: true,
        status: 'new',
        meta: {
          formType: str(fd, 'form_type', 80),
          page: str(fd, 'page', 300),
          locale: str(fd, 'locale', 5),
          utmSource: str(fd, 'utm_source', 120),
          utmMedium: str(fd, 'utm_medium', 120),
          utmCampaign: str(fd, 'utm_campaign', 200),
          referrer: str(fd, 'referrer', 300),
          ip,
        },
      },
    })
    return { ok: true }
  } catch (err) {
    payload.logger.error({ err }, 'Ошибка сохранения заявки')
    return { ok: false, error: 'server' }
  }
}
