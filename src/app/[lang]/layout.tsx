import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import {
  Space_Grotesk,
  Inter,
  IBM_Plex_Mono,
  IBM_Plex_Sans_Arabic,
} from 'next/font/google';
import '../globals.css';
import { notFound } from 'next/navigation';
import { dictionaries, isLocale } from '@/content/dictionaries';
import { DocumentScript } from '@/components/ui/document-script';
import { NavigationScroll } from '@/components/ui/top-navigation-link';
import { SectionEntry } from '@/components/ui/section-entry';
import { heroEntranceBootstrap } from '@/lib/hero-entrance';
import { HeroEntranceStart } from '@/components/ui/hero-entrance';
const heading = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
});
const body = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});
const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600'],
  variable: '--font-arabic',
  display: 'swap',
  preload: false,
});
export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang];
  return {
    ...(process.env.SITE_URL
      ? {
          metadataBase: new URL(process.env.SITE_URL),
        }
      : {}),
    alternates: {
      canonical: lang === 'en' ? '/' : '/ar',
      languages: { en: '/', ar: '/ar', 'x-default': '/' },
    },
    title: t.meta.title,
    description: t.meta.description,
    applicationName: 'KAIROS | Interface Tech',
    authors: [{ name: 'Chadi' }],
    openGraph: {
      title: 'KAIROS | Interface Tech',
      description: t.meta.social,
      siteName: 'KAIROS | Interface Tech',
      type: 'website',
      locale: lang === 'ar' ? 'ar_LB' : 'en_US',
      images: [{ url: '/opengraph-image.jpeg', alt: t.footer.tagline }],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'KAIROS | Interface Tech',
      description: t.footer.tagline,
    },
    robots: { index: false, follow: false },
    icons: {
      icon: [
        {
          url: '/brand/derived/kairos-favicon-v5-32.png',
          type: 'image/png',
          sizes: '32x32',
        },
        {
          url: '/brand/derived/kairos-favicon-v5-16.png',
          type: 'image/png',
          sizes: '16x16',
        },
      ],
      apple: [
        { url: '/brand/derived/kairos-favicon-v5-180.png', sizes: '180x180' },
      ],
    },
  };
}
export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html
      suppressHydrationWarning
      lang={lang}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className={`${heading.variable} ${body.variable} ${mono.variable} ${arabic.variable}`}
    >
      <head>
        <style id="hero-entrance-initial-state">{`
          html[data-hero-entrance='pending'] { background: #080a18; }
          html[data-hero-entrance='pending'] body { opacity: 0; }
        `}</style>
        <DocumentScript
          id="hero-entrance-bootstrap"
          source={heroEntranceBootstrap}
        />
        <HeroEntranceStart />
      </head>
      <body>
        {children}
        <SectionEntry />
        <NavigationScroll />
      </body>
    </html>
  );
}
