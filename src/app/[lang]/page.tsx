import { notFound } from 'next/navigation';
import { isLocale } from '@/content/dictionaries';
import { PortfolioPage } from '@/components/portfolio-page';

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: 'en' }, { lang: 'ar' }];
}

export default async function Page({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <PortfolioPage locale={lang} />;
}
