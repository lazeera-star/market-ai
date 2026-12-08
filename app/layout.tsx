import type { Metadata, Viewport } from 'next'
import { Baloo_2, Fredoka, Hind, Kalam, Rozha_One, Yatra_One } from 'next/font/google'
import { StudioProvider } from '@/components/studio-provider'
import { SiteHeader } from '@/components/site-header'
import './globals.css'

const hind = Hind({ subsets: ['latin', 'devanagari'], weight: ['400', '500', '600', '700'], variable: '--font-hind' })
const yatra = Yatra_One({ subsets: ['latin', 'devanagari'], weight: '400', variable: '--font-yatra' })
const fredoka = Fredoka({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-fredoka' })
const kalam = Kalam({ subsets: ['latin', 'devanagari'], weight: '700', variable: '--font-kalam' })
const baloo = Baloo_2({ subsets: ['latin', 'devanagari'], weight: ['700', '800'], variable: '--font-baloo' })
const rozha = Rozha_One({ subsets: ['latin', 'devanagari'], weight: '400', variable: '--font-rozha' })

export const metadata: Metadata = {
  title: 'MarketMate AI — Marketing studio for small shops',
  description:
    'Write WhatsApp and Instagram posts in English and Hindi, plan a week of campaigns, and grow your chai stall, bakery, flower, grocery or clothing shop.',
}

export const viewport: Viewport = {
  themeColor: '#6B3416',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fontVars = [hind, yatra, fredoka, kalam, baloo, rozha].map((f) => f.variable).join(' ')
  return (
    <html lang="en" data-theme="chai" className={`bg-bg ${fontVars}`}>
      <body className="min-h-screen font-sans text-ink antialiased">
        <StudioProvider>
          <a href="#main" className="btn btn-accent sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">
            Skip to content
          </a>
          <SiteHeader />
          {children}
        </StudioProvider>
      </body>
    </html>
  )
}
