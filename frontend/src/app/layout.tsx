import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'SkillXchange - The Netflix of Skills',
  description: 'Connect, learn, and grow with expert mentors worldwide. Book 1-on-1 sessions, join group classes, and accelerate your learning journey.',
  keywords: ['skills', 'learning', 'mentorship', 'education', 'online courses', 'expert sessions'],
  authors: [{ name: 'SkillXchange Team' }],
  creator: 'SkillXchange',
  publisher: 'SkillXchange',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://skillxchange.com'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://skillxchange.com',
    title: 'SkillXchange - The Netflix of Skills',
    description: 'Connect, learn, and grow with expert mentors worldwide.',
    siteName: 'SkillXchange',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'SkillXchange - The Netflix of Skills',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SkillXchange - The Netflix of Skills',
    description: 'Connect, learn, and grow with expert mentors worldwide.',
    images: ['/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0f23' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <div className="min-h-screen bg-background font-sans antialiased">
          <Navbar />
          <main className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  )
}
