import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'
import { CtaSection, PageHero, Steps } from '@/components/site/Blocks'
import { getDictionary, type Locale } from '@/lib/i18n'
import { getGlobal, getSettings } from '@/lib/payload'
import { buildMetadata, telHref, whatsappHref } from '@/lib/site'

type Params = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params
  const page = await getGlobal('process-page', locale)
  return buildMetadata({ locale, path: '/process', title: page.title, description: page.lead, meta: page.meta, settings: await getSettings(locale) })
}

export default async function ProcessPage({ params }: Params) {
  const { locale } = await params
  const dict = getDictionary(locale)
  const [settings, page] = await Promise.all([getSettings(locale), getGlobal('process-page', locale)])
  // Раздел скрыт, пока в админке не включено «Показывать раздел на сайте»
  if (!page.enabled) notFound()
  return (
    <>
      <PageHero eyebrow={dict.nav.process} title={page.title || dict.nav.process} lead={page.lead} />
      <section className="section section--tight">
        <div className="container container--narrow">
          <Steps steps={page.steps || []} variant="list" />
          {page.note && <p className="note">{page.note}</p>}
        </div>
      </section>
      <CtaSection
        title={dict.cta.discuss}
        dict={dict}
        locale={locale}
        formType="process"
        whatsappHref={whatsappHref(settings)}
        phone={settings.phone}
        telHref={telHref(settings.phone)}
      />
    </>
  )
}
