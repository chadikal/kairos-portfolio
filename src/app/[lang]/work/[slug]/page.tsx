import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CaseStudyPage } from '@/components/case-study';
import { caseStudies, getCaseStudy, projectHref } from '@/content/case-studies';
import { isLocale } from '@/content/dictionaries';

type PageProps = { params: Promise<{ lang: string; slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return caseStudies.flatMap((project) =>
    ['en', 'ar'].map((lang) => ({ lang, slug: project.slug })),
  );
}
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  const project = getCaseStudy(slug);
  if (!isLocale(lang) || !project) notFound();
  const copy = project.content[lang];
  const title = `${copy.title} — ${lang === 'ar' ? 'دراسة حالة' : 'Case study'} | KAIROS`;
  return {
    title,
    description: copy.description,
    alternates: {
      canonical: projectHref(lang, slug),
      languages: {
        en: projectHref('en', slug),
        ar: projectHref('ar', slug),
        'x-default': projectHref('en', slug),
      },
    },
    openGraph: {
      title,
      description: copy.description,
      url: projectHref(lang, slug),
      siteName: 'KAIROS | Interface Tech',
      type: 'article',
      locale: lang === 'ar' ? 'ar_LB' : 'en_US',
      images: [
        { url: '/opengraph-image.jpeg', alt: 'KAIROS | Interface Tech' },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: copy.description,
    },
  };
}
export default async function Page({ params }: PageProps) {
  const { lang, slug } = await params;
  const project = getCaseStudy(slug);
  if (!isLocale(lang) || !project) notFound();
  return <CaseStudyPage project={project} locale={lang} />;
}
