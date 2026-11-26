import { Arrow } from './ui/arrow';
import type { ContactKind } from '@/content/contact';
export type ContactChannelProps = {
  kind: ContactKind;
  label: string;
  description: string;
  href?: string;
  actionLabel: string;
  unavailableLabel: string;
};
function ChannelIcon({ kind }: { kind: ContactKind }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === 'instagram' ? (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <path d="M17.5 6.5h.01" />
        </>
      ) : kind === 'email' ? (
        <>
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="m3 6 9 7 9-7" />
        </>
      ) : (
        <>
          <path d="M21 11.5a9 9 0 0 1-13.4 7.9L3 21l1.6-4.6A9 9 0 1 1 21 11.5Z" />
          <path d="M8 7.5c0 4.5 4 8.5 8.5 8.5l1-2.5-3-1-1 1a8 8 0 0 1-3-3l1-1-1-3Z" />
        </>
      )}
    </svg>
  );
}
export function ContactChannel({
  kind,
  label,
  description,
  href,
  actionLabel,
  unavailableLabel,
}: ContactChannelProps) {
  const content = (
    <>
      <span className="channel-icon">
        <ChannelIcon kind={kind} />
      </span>
      <span className="channel-copy">
        <span className="channel-name">{label}</span>
        <span className="channel-description">{description}</span>
        <span className="channel-value">
          {href ? actionLabel : unavailableLabel}
        </span>
      </span>
      {href && <Arrow diagonal />}
    </>
  );
  return href ? (
    <a
      className="contact-channel surface-feedback"
      href={href}
      target={kind === 'email' ? undefined : '_blank'}
      rel={kind === 'email' ? undefined : 'noopener noreferrer'}
      data-reveal
      data-reveal-kind="card"
    >
      {content}
    </a>
  ) : (
    <div
      className="contact-channel is-unavailable"
      data-reveal
      data-reveal-kind="card"
    >
      {content}
    </div>
  );
}
