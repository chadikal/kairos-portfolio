export type ContactKind = 'instagram' | 'whatsapp' | 'email';

// Add only confirmed public contact details here. Empty values render placeholders.
export const contactDetails: Record<ContactKind, string> = {
  instagram:
    'https://www.instagram.com/kairos_leb?mdxt=aXNwbTczYTloNzE%3D&utm_source=qr',
  whatsapp: '+96176783031',
  email: 'chadikal12@gmail.com',
};

export function contactHref(
  kind: ContactKind,
  value: string,
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (kind === 'email') {
    return /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(trimmed)
      ? `mailto:${trimmed}`
      : undefined;
  }
  if (kind === 'whatsapp') {
    const number = trimmed.replace(/[\s()+-]/g, '');
    if (/^[1-9]\d{7,14}$/.test(number)) return `https://wa.me/${number}`;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' || url.username || url.password)
      return undefined;
    const allowed =
      kind === 'instagram'
        ? ['instagram.com', 'www.instagram.com', 'ig.me']
        : ['wa.me', 'api.whatsapp.com'];
    return allowed.includes(url.hostname) && url.pathname !== '/'
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
