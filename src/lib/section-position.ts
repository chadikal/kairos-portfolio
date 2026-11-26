export type SectionPosition = {
  sectionId: string;
  progress: number;
  faqIndex: number | null;
  destination: string;
  createdAt: number;
};

export function relativeProgress(
  sectionTop: number,
  height: number,
  scrollY: number,
  clearance: number,
): number {
  return height > 0
    ? Math.max(0, Math.min(1, (scrollY + clearance - sectionTop) / height))
    : 0;
}

export function restoredScroll(
  sectionTop: number,
  height: number,
  progress: number,
  clearance: number,
  maximum: number,
): number {
  return Math.max(
    0,
    Math.min(
      maximum,
      sectionTop + Math.max(0, Math.min(1, progress)) * height - clearance,
    ),
  );
}

export function parsePosition(
  raw: string | null,
  destination: string,
  now: number,
): SectionPosition | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const state = value as Partial<SectionPosition>;
    if (
      state.destination !== destination ||
      typeof state.sectionId !== 'string' ||
      !/^[a-z][a-z0-9-]*$/.test(state.sectionId) ||
      typeof state.progress !== 'number' ||
      !Number.isFinite(state.progress) ||
      state.progress < 0 ||
      state.progress > 1 ||
      typeof state.createdAt !== 'number' ||
      now - state.createdAt < 0 ||
      now - state.createdAt > 30000 ||
      (state.faqIndex !== null &&
        (!Number.isInteger(state.faqIndex) ||
          Number(state.faqIndex) < 0 ||
          Number(state.faqIndex) > 99))
    )
      return null;
    return state as SectionPosition;
  } catch {
    return null;
  }
}
