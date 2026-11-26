import { startHeroEntrance } from '@/lib/hero-entrance';
import { DocumentScript } from './document-script';

export function HeroEntrance({ slogan }: { slogan: string }) {
  return (
    <div className="hero-entrance" aria-hidden="true">
      <div className="hero-entrance-backdrop" />
      <p className="hero-entrance-slogan">{slogan}</p>
    </div>
  );
}

/** The head bootstrap owns initial visibility; this module only initializes
 * the parsed scene. Do not rely on async module evaluation to block rendering.
 */
export function HeroEntranceStart() {
  return (
    <DocumentScript
      id="hero-entrance-start"
      type="module"
      source={`void (${startHeroEntrance.toString()})();`}
    />
  );
}
