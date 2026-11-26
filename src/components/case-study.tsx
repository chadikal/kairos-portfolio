import Image from 'next/image';
import Link from 'next/link';
import wordmark from '../../public/brand/derived/kairos-interface-tech-wordmark.png';
import { dictionaries, type Locale } from '@/content/dictionaries';
import {
  caseStudyLabels,
  projectHref,
  type CaseStudy,
  type ProjectScreen,
} from '@/content/case-studies';
import { ResponsiveNavigation } from './ui/responsive-navigation';
import { LanguageSwitcher } from './ui/language-switcher';
import { ScrollReveal } from './ui/scroll-reveal';
import { BidiText } from './ui/bidi-text';
import { Arrow } from './ui/arrow';
import { SiteFooter } from './site-footer';
import { ScreenshotViewer } from './ui/screenshot-viewer';
import { TopNavigationLink } from './ui/top-navigation-link';
import { sectionHref } from '@/lib/section-routes';

export function ScreenshotFrame({
  screen,
  locale,
  hero = false,
}: {
  screen: ProjectScreen;
  locale: Locale;
  hero?: boolean;
}) {
  const labels = caseStudyLabels[locale];
  return (
    <div className={`case-frame ${hero ? 'case-frame--hero' : ''}`}>
      {screen.src ? (
        <ScreenshotViewer screen={screen} locale={locale} hero={hero} />
      ) : (
        <>
          <div className="case-window-bar" aria-hidden="true" dir="ltr">
            <span className="case-window-dots">
              <i />
              <i />
              <i />
            </span>
            <span>{screen.title}</span>
          </div>
          <div
            className="case-frame-canvas"
            style={{ aspectRatio: `${screen.width} / ${screen.height}` }}
          >
            <div
              className="case-placeholder"
              role="img"
              aria-label={`${labels.placeholder}: ${screen.alt}`}
            >
              <span className="case-placeholder-mark" aria-hidden="true">
                +
              </span>
              <span className="technical">{labels.placeholder}</span>
              <p>{screen.title}</p>
              <span className="case-placeholder-note">
                {labels.placeholderNote}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function CaseStudyPage({
  project,
  locale,
}: {
  project: CaseStudy;
  locale: Locale;
}) {
  const t = dictionaries[locale];
  const labels = caseStudyLabels[locale];
  const copy = project.content[locale];
  const sectionIds = [
    'project',
    'overview',
    ...(copy.challenge ? ['challenge'] : []),
    ...(copy.solution ? ['solution'] : []),
    ...(copy.screens.length ? ['screens'] : []),
    ...(copy.technical ? ['technical'] : []),
  ];
  const home = locale === 'ar' ? '/ar' : '/';
  const navigation = (
    ['work', 'services', 'process', 'about', 'faq', 'contact'] as const
  ).map((id) => ({ href: sectionHref(locale, id), label: t.nav[id] }));
  const hero =
    copy.screens.find((screen) => screen.id === project.heroScreenId) ??
    copy.screens[0];
  const supportingScreens = copy.screens.filter((screen) => screen !== hero);
  const screenNumbers = new Intl.NumberFormat(locale, {
    minimumIntegerDigits: 2,
    useGrouping: false,
  });
  const brand = (
    <TopNavigationLink
      key="brand"
      href={home}
      className="brand"
      label={t.a11y.home}
    >
      <Image
        src={wordmark}
        alt="KAIROS | Interface Tech"
        unoptimized
        sizes="(max-width: 1023px) 144px, 160px"
        className="brand-wordmark"
      />
    </TopNavigationLink>
  );
  return (
    <>
      <a className="skip-link" href="#main">
        {t.a11y.skip}
      </a>
      <ResponsiveNavigation
        brand={brand}
        items={navigation}
        sectionIds={sectionIds}
        action={{ label: t.talk, href: sectionHref(locale, 'contact') }}
        labels={t.a11y}
        languageSwitcher={
          <LanguageSwitcher
            locale={locale}
            label={t.a11y.language}
            sectionIds={sectionIds}
            languages={[
              {
                locale: 'en',
                label: 'EN',
                href: projectHref('en', project.slug),
              },
              {
                locale: 'ar',
                label: 'عربي',
                href: projectHref('ar', project.slug),
              },
            ]}
          />
        }
      />
      <main id="main" className="case-study" tabIndex={-1}>
        <header id="project" className="container case-hero">
          <Link
            className="case-back"
            href={sectionHref(locale, 'work')}
            scroll={false}
          >
            <Arrow />
            {labels.back}
          </Link>
          <div
            className="case-hero-copy"
            data-reveal
            data-reveal-kind="prominent"
          >
            <p className="eyebrow">
              <span className="small-line" />
              {copy.eyebrow}
            </p>
            <h1>
              <bdi dir="ltr">{copy.title}</bdi>
            </h1>
            <p className="case-lead">
              <BidiText>{copy.description}</BidiText>
            </p>
            <ul
              className="case-technologies"
              aria-label={
                locale === 'ar' ? 'التقنيات المستخدمة' : 'Technologies'
              }
            >
              {project.technologies.map((technology) => (
                <li key={technology}>
                  <bdi dir="ltr">{technology}</bdi>
                </li>
              ))}
            </ul>
          </div>
          {hero && (
            <figure className="case-hero-visual" data-reveal>
              <ScreenshotFrame screen={hero} locale={locale} hero />
              <figcaption>
                <span className="technical" aria-hidden="true">
                  {labels.screen} <bdi>{screenNumbers.format(1)}</bdi>
                </span>
                <div>
                  <h3>{hero.title}</h3>
                  <p>{hero.description}</p>
                </div>
              </figcaption>
            </figure>
          )}
        </header>
        <div className="container">
          <section
            id="overview"
            className="case-section case-overview"
            aria-labelledby="overview-title"
          >
            <div data-reveal>
              <p className="eyebrow">
                <span dir="ltr">{labels.overviewIndex}</span>
                {copy.challenge ? labels.overview : labels.overviewOnly}
              </p>
              <h2 id="overview-title">{copy.overview.title}</h2>
              {copy.overview.text.split('\n\n').map((paragraph) => (
                <p className="case-body" key={paragraph}>
                  <BidiText>{paragraph}</BidiText>
                </p>
              ))}
              {copy.screenshotNote && (
                <p className="case-data-note">{copy.screenshotNote}</p>
              )}
            </div>
            <div className="case-context" data-reveal>
              {copy.challenge && (
                <div id="challenge" aria-labelledby="challenge-title">
                  <h3 id="challenge-title">{copy.challenge.title}</h3>
                  {copy.challenge.text.split('\n\n').map((paragraph) => (
                    <p className="case-body" key={paragraph}>
                      <BidiText>{paragraph}</BidiText>
                    </p>
                  ))}
                </div>
              )}
              <dl className="case-facts">
                {[
                  ...copy.facts,
                  {
                    label: locale === 'ar' ? 'التقنيات' : 'Technologies',
                    value: project.technologies.join(' · '),
                  },
                ].map((fact) => (
                  <div key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>
                      <bdi>{fact.value}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
          {copy.solution && (
            <section
              id="solution"
              className="case-section case-solution-section"
              aria-labelledby="solution-title"
            >
              <div className="case-solution" data-reveal>
                <p className="eyebrow">
                  <span dir="ltr">{labels.solutionIndex}</span>
                  {labels.solution}
                </p>
                <h2 id="solution-title">{copy.solution.title}</h2>
                <div className="case-solution-body">
                  {copy.solution.text.split('\n\n').map((paragraph) => (
                    <p className="case-body" key={paragraph}>
                      <BidiText>{paragraph}</BidiText>
                    </p>
                  ))}
                </div>
              </div>
            </section>
          )}
          {copy.screens.length > 0 && (
            <section
              id="screens"
              className="case-section case-screens"
              aria-labelledby="screens-title"
            >
              <div className="case-screen-heading" data-reveal>
                <p className="eyebrow">
                  <span dir="ltr">{labels.screensIndex}</span>
                  {labels.screens}
                </p>
                <h2 id="screens-title">{labels.screenIntro}</h2>
              </div>
              <div className="case-screen-grid">
                {supportingScreens.map((screen, index) => (
                  <figure
                    key={screen.id}
                    className={`case-screen ${index === supportingScreens.length - 1 && supportingScreens.length % 2 !== 0 ? 'case-screen--closing' : ''}`}
                    data-reveal
                  >
                    <ScreenshotFrame screen={screen} locale={locale} />
                    <figcaption>
                      <span className="technical" aria-hidden="true">
                        {labels.screen}{' '}
                        <bdi>{screenNumbers.format(index + 2)}</bdi>
                      </span>
                      <div>
                        <h3>{screen.title}</h3>
                        <p>{screen.description}</p>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}
          {copy.technical && (
            <section
              id="technical"
              className="case-section case-technical"
              aria-labelledby="technical-title"
            >
              <div className="case-editorial" data-reveal>
                <p className="eyebrow">
                  <span dir="ltr">{labels.technicalIndex}</span>
                  {labels.technical}
                </p>
                <h2 id="technical-title">{copy.technical.title}</h2>
                <p className="case-body">
                  <BidiText>{copy.technical.text}</BidiText>
                </p>
              </div>
              <div className="case-technical-grid">
                {copy.technical.items.map((item) => (
                  <div key={item.title} data-reveal>
                    <h3>{item.title}</h3>
                    <p>
                      <BidiText>{item.text}</BidiText>
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter
        locale={locale}
        brand={brand}
        navigation={navigation}
        backHref="#project"
      />
      <ScrollReveal contentKey={`${locale}/${project.slug}`} />
    </>
  );
}
