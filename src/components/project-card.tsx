import Image from 'next/image';
import { TopNavigationLink } from './ui/top-navigation-link';
import { BidiText } from './ui/bidi-text';

export type Project = {
  title: string;
  number: string;
  status: string;
  placeholder: string;
  tone: 'violet' | 'blue';
  projectLabel: string;
  details: string;
  href?: string;
  caseStudySlug?: string;
  thumbnail?: { src: string; alt: string };
};
export function ProjectCard({
  title,
  number,
  status,
  placeholder,
  tone,
  projectLabel,
  details,
  href,
  thumbnail,
}: Project) {
  return (
    <article
      className={`project-card project-card--${tone}`}
      data-reveal
      data-reveal-kind="card"
    >
      <div className="project-preview">
        <div className="preview-topline">
          <span className="technical">
            {projectLabel} / <bdi>{number}</bdi>
          </span>
          <span className="status-pill">{status}</span>
        </div>
        <div
          className={`project-placeholder ${thumbnail ? 'project-placeholder--image' : ''}`}
        >
          {thumbnail && (
            <div className="project-thumbnail-stage">
              <Image
                src={thumbnail.src}
                alt={thumbnail.alt}
                fill
                unoptimized
                sizes="(max-width: 767px) calc(100vw - 74px), (max-width: 1360px) calc((100vw - 132px) / 2), 572px"
                className="project-thumbnail"
              />
            </div>
          )}
          <div
            className="project-placeholder-content"
            aria-hidden={thumbnail ? true : undefined}
          >
            <span aria-hidden="true" className="placeholder-cross">
              <svg
                viewBox="0 0 80 56"
                width="64"
                height="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              >
                <rect x="4" y="4" width="72" height="48" rx="5" />
                <path d="M4 15h72M12 10h2m4 0h2m4 0h2M13 25h24m-24 7h17m-17 7h21M48 24h17v18H48z" />
              </svg>
            </span>
            <p>
              <BidiText>{title}</BidiText>
            </p>
            <span className="technical">{placeholder}</span>
          </div>
        </div>
        <span className="preview-corner" aria-hidden="true" />
      </div>
      <div className="project-caption">
        <h3>
          {href ? (
            <TopNavigationLink
              className="project-case-link"
              href={href}
              immediate
            >
              <BidiText>{title}</BidiText>
            </TopNavigationLink>
          ) : (
            <BidiText>{title}</BidiText>
          )}
        </h3>
        <p>{details}</p>
      </div>
    </article>
  );
}
