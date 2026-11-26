export const homepageSections = [
  'home',
  'work',
  'services',
  'process',
  'about',
  'faq',
  'contact',
] as const;
export type HomepageSection = (typeof homepageSections)[number];

export function isHomepageSection(value: string): value is HomepageSection {
  return homepageSections.some((section) => section === value);
}

export function sectionHref(locale: string, section: HomepageSection = 'home') {
  const base = locale === 'ar' ? '/ar' : '';
  return section === 'home' ? base || '/' : `${base}/${section}`;
}

export function parseSectionRoute(pathname: string) {
  const parts = pathname.split('/').filter(Boolean);
  const locale = parts[0] === 'ar' ? 'ar' : 'en';
  if (parts[0] === 'ar' || parts[0] === 'en') parts.shift();
  if (parts.length === 0) return { locale, section: 'home' as HomepageSection };
  if (parts.length === 1 && isHomepageSection(parts[0]) && parts[0] !== 'home')
    return { locale, section: parts[0] };
  return null;
}

export function navigationSection(href: string) {
  return href.includes('#')
    ? href.split('#')[1]
    : parseSectionRoute(href)?.section;
}

export const languagePositionKey = 'portfolio-language-position';
