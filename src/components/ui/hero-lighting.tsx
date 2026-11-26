import { useId } from 'react';

type Point = { x: number; y: number };
export type HeroLightingProps = {
  direction?: 'ltr' | 'rtl';
  canvas: { width: number; height: number };
  source: Point;
  target: Point;
  beamWidth: number;
  beamOpacity: number;
  reach: number;
  diffusion: {
    softness: number;
    outerWidth: number;
    outerOpacity: number;
    coreWidth: number;
    coreOpacity: number;
  };
  falloff: { startY: number; endY: number; peak: number };
  landing: Point & { width: number; height: number; opacity: number };
  ambient: Point & { width: number; height: number; opacity: number };
  pool: Point & { width: number; height: number; opacity: number };
  floorY: number;
  layer?: 'beam' | 'ground';
};

// Pure SVG: no client boundary, listeners, animation frames, filters or motion.
export function HeroLighting({
  direction = 'ltr',
  canvas,
  source,
  target,
  beamWidth,
  beamOpacity,
  reach,
  diffusion,
  falloff,
  landing,
  ambient,
  pool,
  floorY,
  layer = 'beam',
}: HeroLightingProps) {
  const id = useId().replace(/:/g, '');
  const angle =
    (Math.atan2(source.x - target.x, target.y - source.y) * 180) / Math.PI;
  const length = Math.hypot(target.x - source.x, target.y - source.y) * reach;

  if (layer === 'ground') {
    return (
      <svg
        className="hero-lighting hero-lighting--ground"
        viewBox={`0 0 ${canvas.width} ${canvas.height}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={`${id}-pool`}>
            <stop offset="0" stopColor="#bcbafa" stopOpacity="0.6" />
            <stop offset="0.3" stopColor="#8c94e8" stopOpacity="0.3" />
            <stop offset="0.65" stopColor="#6878c4" stopOpacity="0.1" />
            <stop offset="1" stopColor="#6878c4" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${id}-floor`}>
            <rect
              x="0"
              y={floorY}
              width={canvas.width}
              height={canvas.height - floorY}
            />
          </clipPath>
        </defs>
        <ellipse
          className="hero-lighting-pool"
          cx={pool.x}
          cy={pool.y}
          rx={pool.width / 2}
          ry={pool.height / 2}
          opacity={pool.opacity}
          fill={`url(#${id}-pool)`}
          clipPath={`url(#${id}-floor)`}
        />
      </svg>
    );
  }
  const halfWidth = beamWidth / 2;
  const sourceWidth = beamWidth * 0.06;
  const contours = 32;
  return (
    <svg
      className="hero-lighting hero-lighting--beam"
      viewBox={`0 0 ${canvas.width} ${canvas.height}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={`${id}-beam`}
          x1="0"
          y1="0"
          x2="0"
          y2={length}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#f0edff" stopOpacity="0" />
          <stop offset="0.35" stopColor="#f0edff" stopOpacity="0.12" />
          <stop offset="0.6" stopColor="#ebe7ff" stopOpacity="0.5" />
          <stop offset={falloff.peak} stopColor="#e6e1ff" />
          <stop offset="0.9" stopColor="#d7d1f6" stopOpacity="0.5" />
          <stop offset="1" stopColor="#cac3ef" stopOpacity="0" />
        </linearGradient>
        <mask
          id={`${id}-diffusion`}
          maskUnits="userSpaceOnUse"
          x={-halfWidth}
          y="0"
          width={beamWidth}
          height={length}
        >
          {Array.from({ length: contours }, (_, index) => {
            const spread = (index + 1) / contours;
            const start = sourceWidth * spread,
              end = halfWidth * spread;
            return (
              <path
                key={index}
                fill="white"
                opacity={(3.2 / contours) * (1 - spread) ** diffusion.softness}
                d={`M ${-start} 0 Q ${-end * 0.45} ${length * 0.55} ${-end} ${length} L ${end} ${length} Q ${end * 0.45} ${length * 0.55} ${start} 0 Z`}
              />
            );
          })}
        </mask>
        <linearGradient
          id={`${id}-falloff`}
          x1="0"
          y1={falloff.startY}
          x2="0"
          y2={falloff.endY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="white" stopOpacity="0" />
          <stop offset="0.22" stopColor="white" />
          <stop offset="0.67" stopColor="white" stopOpacity="0.9" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask
          id={`${id}-scene`}
          maskUnits="userSpaceOnUse"
          x="0"
          y={falloff.startY}
          width={canvas.width}
          height={falloff.endY - falloff.startY}
        >
          <rect
            x="0"
            y={falloff.startY}
            width={canvas.width}
            height={falloff.endY - falloff.startY}
            fill={`url(#${id}-falloff)`}
          />
        </mask>
        <radialGradient id={`${id}-landing`}>
          <stop offset="0" stopColor="#eef0ff" stopOpacity={landing.opacity} />
          <stop
            offset="0.4"
            stopColor="#d4dcff"
            stopOpacity={landing.opacity * 0.35}
          />
          <stop offset="1" stopColor="#bdc7f2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-ambient`}>
          <stop offset="0" stopColor="#bdbaf4" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="#9699db" stopOpacity="0.15" />
          <stop offset="1" stopColor="#9699db" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Mirror only directional light, including its gradient/mask coordinate spaces.
          The ambient field, ground branch and sibling artwork retain their geometry. */}
      <g
        className="hero-lighting-direction"
        transform={
          direction === 'rtl'
            ? `translate(${canvas.width} 0) scale(-1 1)`
            : undefined
        }
        mask={`url(#${id}-scene)`}
      >
        <g
          className="hero-lighting-beam"
          transform={`translate(${source.x} ${source.y}) rotate(${angle})`}
          opacity={beamOpacity}
        >
          <g
            transform={`scale(${diffusion.outerWidth} 1)`}
            opacity={diffusion.outerOpacity}
          >
            <rect
              x={-halfWidth}
              y="0"
              width={beamWidth}
              height={length}
              fill={`url(#${id}-beam)`}
              mask={`url(#${id}-diffusion)`}
            />
          </g>
          <g
            transform={`scale(${diffusion.coreWidth} 1)`}
            opacity={diffusion.coreOpacity}
          >
            <rect
              x={-halfWidth}
              y="0"
              width={beamWidth}
              height={length}
              fill={`url(#${id}-beam)`}
              mask={`url(#${id}-diffusion)`}
            />
          </g>
        </g>
        <ellipse
          cx={landing.x}
          cy={landing.y}
          rx={landing.width / 2}
          ry={landing.height / 2}
          transform={`rotate(${angle} ${landing.x} ${landing.y})`}
          fill={`url(#${id}-landing)`}
        />
      </g>
      <ellipse
        className="hero-lighting-ambient"
        cx={ambient.x}
        cy={ambient.y}
        rx={ambient.width / 2}
        ry={ambient.height / 2}
        opacity={ambient.opacity}
        fill={`url(#${id}-ambient)`}
      />
    </svg>
  );
}
