import type { ReactNode } from 'react';
import { Arrow } from './ui/arrow';
import { dictionaries, type Locale } from '@/content/dictionaries';
import type { NavigationItem } from './ui/responsive-navigation';
import { navigationSection, sectionHref } from '@/lib/section-routes';
export function SiteFooter({
  locale,
  brand,
  navigation,
  backHref = sectionHref(locale),
}: {
  locale: Locale;
  brand: ReactNode;
  navigation: readonly NavigationItem[];
  backHref?: string;
}) {
  const t = dictionaries[locale];
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          {brand}
          <p>{t.footer.tagline}</p>
          <a className="back-top" href={backHref} data-navigation-top>
            {t.footer.back}
            <Arrow diagonal />
          </a>
        </div>
        <div className="footer-bottom">
          <p>
            © <bdi>{new Date().getFullYear()} KAIROS | Interface Tech.</bdi>{' '}
            {t.footer.rights}
          </p>
          <nav aria-label={t.a11y.footer}>
            {navigation
              .filter(
                (item) =>
                  !['process', 'faq'].includes(
                    navigationSection(item.href) || '',
                  ),
              )
              .map((item) => (
                <a key={item.href} href={item.href}>
                  {item.label}
                </a>
              ))}
          </nav>
          <span className="technical">{t.footer.crafted}</span>
        </div>
      </div>
    </footer>
  );
}
