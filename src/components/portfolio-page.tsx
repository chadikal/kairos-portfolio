import Image from 'next/image';
import type { CSSProperties } from 'react';
import heroArtwork from '../../public/brand/derived/kairos-hourglass-crisp.png';
import wordmark from '../../public/brand/derived/kairos-interface-tech-wordmark.png';
import portrait from '../../public/profile/Profile.png';
import { ResponsiveNavigation } from './ui/responsive-navigation';
import { ButtonLink } from './ui/button-link';
import { Section } from './ui/section';
import { SiteFooter } from './site-footer';
import { getCaseStudy, projectHref } from '@/content/case-studies';
import { TopNavigationLink } from './ui/top-navigation-link';
import { ScrollReveal } from './ui/scroll-reveal';
import { Faq } from './ui/faq';
import { LanguageSwitcher } from './ui/language-switcher';
import { HeroLighting } from './ui/hero-lighting';
import { HeroEntrance } from './ui/hero-entrance';
import { BidiText } from './ui/bidi-text';
import { ProjectCard } from './project-card';
import { ServiceCard } from './service-card';
import { ContactChannel } from './contact-channel';
import { projects } from '@/content/site';
import { contactDetails, contactHref } from '@/content/contact';
import { dictionaries, type Locale } from '@/content/dictionaries';
import { sectionHref } from '@/lib/section-routes';

const sectionIds = [
  'home',
  'work',
  'services',
  'process',
  'about',
  'faq',
  'contact',
];

// Coordinates match the untouched artwork's 1536 × 1024 canvas.
// Source + target determine angle; beamWidth is the full spread at the far end.
const heroLighting = {
  canvas: { width: 1536, height: 1024 },
  source: { x: 1680, y: -1120 },
  target: { x: 780, y: 430 },
  beamWidth: 760,
  beamOpacity: 0.5,
  reach: 1.3,
  diffusion: {
    softness: 1.6,
    outerWidth: 1.9,
    outerOpacity: 0.145,
    coreWidth: 1.45,
    coreOpacity: 0.81,
  },
  falloff: { startY: -180, endY: 790, peak: 0.76 },
  landing: { x: 880, y: 290, width: 400, height: 300, opacity: 0.06 },
  ambient: { x: 800, y: 460, width: 650, height: 660, opacity: 0.12 },
  floorY: 806,
  pool: { x: 755, y: 822, width: 1000, height: 150, opacity: 0.3 },
};
const heroImageSizes =
  '(max-width: 767px) min(100vw - 40px, 440px), (max-width: 1100px) 44vw, 560px';
// Reflect around the artwork's actual contact line, including transparent padding.
const reflectionBase = heroLighting.floorY / heroLighting.canvas.height;
const heroReflectionStyle = {
  '--reflection-base': `${reflectionBase * 100}%`,
  '--reflection-offset': `${(2 * reflectionBase - 1) * 100}%`,
  '--reflection-opacity': 0.22,
  '--reflection-fade-middle': '86%',
  '--reflection-fade-end': '99%',
} as CSSProperties;

export function PortfolioPage({ locale }: { locale: Locale }) {
  const t = dictionaries[locale];
  const navigation = (
    ['work', 'services', 'process', 'about', 'faq', 'contact'] as const
  ).map((id) => ({ href: sectionHref(locale, id), label: t.nav[id] }));
  const channels = t.contact.items.map((item) => ({
    ...item,
    href: contactHref(item.kind, contactDetails[item.kind]),
  }));
  const brand = (
    <TopNavigationLink
      key="brand"
      href={locale === 'ar' ? '/ar' : '/'}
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
      <HeroEntrance
        slogan={
          locale === 'ar'
            ? 'اللحظة المناسبة للإبداع.'
            : 'The right moment to create.'
        }
      />
      <a className="skip-link" href="#main">
        {t.a11y.skip}
      </a>
      <ResponsiveNavigation
        sectionIds={sectionIds}
        brand={brand}
        items={navigation}
        action={{ label: t.talk, href: sectionHref(locale, 'contact') }}
        labels={t.a11y}
        languageSwitcher={
          <LanguageSwitcher
            locale={locale}
            label={t.a11y.language}
            sectionIds={sectionIds}
            languages={[
              { locale: 'en', label: 'EN', href: '/' },
              { locale: 'ar', label: 'عربي', href: '/ar' },
            ]}
          />
        }
      />
      <main id="main" tabIndex={-1}>
        <section id="home" className="hero" aria-labelledby="hero-title">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">
                <span className="small-line" />
                {t.hero.eyebrow}
              </p>
              <h1 id="hero-title">
                {t.hero.title}
                <br className="desktop-break" />{' '}
                {t.hero.continuation && <>{t.hero.continuation} </>}
                <span className="gradient-text">{t.hero.accent}</span>
              </h1>
              <p className="hero-description">{t.hero.description}</p>
              <div className="hero-actions">
                <ButtonLink href={sectionHref(locale, 'work')}>
                  {t.hero.explore}
                </ButtonLink>
                <ButtonLink
                  href={sectionHref(locale, 'contact')}
                  variant="secondary"
                >
                  {t.talk}
                </ButtonLink>
              </div>
              <p className="hero-signature">
                <span aria-hidden="true">✦</span>
                {t.hero.signature}
              </p>
            </div>
            <figure className="hero-artwork">
              <div className="hero-stage" style={heroReflectionStyle}>
                <HeroLighting
                  {...heroLighting}
                  direction={locale === 'ar' ? 'rtl' : 'ltr'}
                />
                <Image
                  src={heroArtwork}
                  alt={t.a11y.artwork}
                  sizes={heroImageSizes}
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  className="hero-symbol"
                />
                <HeroLighting {...heroLighting} layer="ground" />
                <div className="hero-reflection" aria-hidden="true">
                  <Image
                    src={heroArtwork}
                    alt=""
                    aria-hidden="true"
                    sizes={heroImageSizes}
                    className="hero-reflection-image"
                  />
                </div>
              </div>
              <figcaption className="artwork-caption">
                <span className="artwork-dot" />
                {t.hero.caption}
              </figcaption>
            </figure>
          </div>
          <div className="container hero-baseline">
            <p className="technical">{t.hero.baseline}</p>
            <a href={sectionHref(locale, 'work')}>
              {t.hero.discover}
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>
        <Section id="work" index="01" {...t.work}>
          <div className="project-grid" data-reveal-group>
            {projects.map((project, index) => {
              const caseStudy = project.caseStudySlug
                ? getCaseStudy(project.caseStudySlug)
                : undefined;
              const screen = caseStudy?.content[locale].screens.find(
                (screen) => screen.id === caseStudy.heroScreenId,
              );
              return (
                <ProjectCard
                  key={project.number}
                  {...project}
                  href={
                    project.caseStudySlug
                      ? projectHref(locale, project.caseStudySlug)
                      : undefined
                  }
                  title={index === 0 ? t.work.selected : project.title}
                  thumbnail={
                    screen?.src
                      ? { src: screen.src, alt: screen.alt }
                      : undefined
                  }
                  status={screen?.src ? t.work.available : t.work.pending}
                  placeholder={t.work.imagery}
                  projectLabel={t.work.projectLabel}
                  details={screen?.src ? t.work.posDetails : t.work.details}
                />
              );
            })}
          </div>
          <div className="future-project" data-reveal data-reveal-kind="small">
            <span className="future-project-icon" aria-hidden="true">
              +
            </span>
            <div>
              <h3>{t.work.next}</h3>
              <p>{t.work.future}</p>
            </div>
            <span className="technical future-project-label">
              {t.work.more}
            </span>
          </div>
        </Section>
        <Section id="services" index="02" {...t.services}>
          <div className="services-grid" data-reveal-group>
            {t.services.items.map((service) => (
              <ServiceCard key={service.number} {...service} />
            ))}
          </div>
          <div className="services-note" data-reveal data-reveal-kind="small">
            <span className="small-line" />
            <p>{t.services.note}</p>
            <span className="technical">
              <BidiText>{t.services.technical}</BidiText>
            </span>
          </div>
        </Section>
        <Section id="process" index="03" {...t.process}>
          <ol className="process-grid" data-reveal-group>
            {t.process.items.map((step) => (
              <li key={step.number}>
                <ServiceCard {...step} />
              </li>
            ))}
          </ol>
        </Section>
        <Section id="about" index="04" {...t.about}>
          <div className="about-grid">
            <figure
              className="about-portrait"
              data-reveal
              data-reveal-kind="prominent"
            >
              <Image
                src={portrait}
                alt={t.about.portraitAlt}
                sizes="(max-width: 767px) min(280px, 100vw - 40px), (max-width: 1023px) 40vw, 380px"
                className="about-portrait-image"
              />
            </figure>
            <div className="about-copy" data-reveal data-reveal-delay="70">
              <h3>
                {t.about.intro}
                <span>
                  <BidiText>{t.about.role}</BidiText>
                </span>
              </h3>
              {t.about.paragraphs.map((paragraph) => (
                <p key={paragraph}>
                  <BidiText>{paragraph}</BidiText>
                </p>
              ))}
              <div
                className="about-profiles"
                role="group"
                aria-label={t.about.profilesLabel}
              >
                <a
                  className="button button--secondary"
                  href="https://github.com/chadikal"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`GitHub (${t.about.newTab})`}
                >
                  <span className="profile-icon" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="currentColor"
                    >
                      <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .1e1 2.63.71 3.27.54.1-.73.39-1.22.71-1.5-2.5-.29-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.31 3.09 1.15A10.7 10.7 0 0 1 12 5.77c.96 0 1.92.13 2.82.38 2.14-1.46 3.08-1.15 3.08-1.15.62 1.55.23 2.7.12 2.98.72.79 1.15 1.79 1.15 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.04.76 2.1v3.48c0 .3.2.65.77.54A11.25 11.25 0 0 0 12 .75Z" />
                    </svg>
                  </span>
                  <bdi>GitHub</bdi>
                </a>
                <a
                  className="button button--secondary"
                  href="https://www.linkedin.com/in/chadi-kalousdian-594b3a289"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`LinkedIn (${t.about.newTab})`}
                >
                  <span className="profile-icon" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <path d="M7.5 10v7M11.5 17v-7m0 3a3 3 0 0 1 6 0v4" />
                      <circle
                        cx="7.5"
                        cy="7"
                        r=".8"
                        fill="currentColor"
                        stroke="none"
                      />
                    </svg>
                  </span>
                  <bdi>LinkedIn</bdi>
                </a>
              </div>
              <div className="brand-meaning">
                <span className="technical">{t.about.why}</span>
                <p>
                  <BidiText>{t.about.meaning}</BidiText>
                </p>
              </div>
            </div>
          </div>
        </Section>
        <Section id="faq" index="05" {...t.faq}>
          <Faq items={t.faq.items} />
        </Section>
        <section
          id="contact"
          className="contact-section section"
          aria-labelledby="contact-title"
        >
          <div className="container contact-grid">
            <div data-reveal data-reveal-kind="prominent">
              <p className="eyebrow">
                <span>06 /</span>
                {t.contact.eyebrow}
              </p>
              <h2 id="contact-title">
                {t.contact.title}
                <br />
                <span className="gradient-text">{t.contact.accent}</span>
              </h2>
              <p className="contact-intro">{t.contact.intro}</p>
              {channels.some((channel) => !channel.href) && (
                <p className="contact-notice">
                  <span aria-hidden="true">↗</span>
                  {t.contact.notice}
                </p>
              )}
            </div>
            <div className="contact-channels" data-reveal-group>
              {channels.map((channel) => (
                <ContactChannel
                  key={channel.kind}
                  {...channel}
                  unavailableLabel={t.contact.unavailable}
                  actionLabel={t.contact.available}
                />
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} brand={brand} navigation={navigation} />
      <ScrollReveal contentKey={locale} />
    </>
  );
}
