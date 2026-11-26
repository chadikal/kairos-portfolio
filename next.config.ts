import { networkInterfaces } from 'node:os';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import { homepageSections } from './src/lib/section-routes';

function localDevOrigins() {
  return Object.values(networkInterfaces())
    .flat()
    .flatMap((address) =>
      address?.family === 'IPv4' &&
      !address.internal &&
      /^(?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/.test(address.address)
        ? [address.address]
        : [],
    );
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: '/', destination: '/en' },
      ...homepageSections
        .filter((id) => id !== 'home')
        .flatMap((id) => [
          { source: `/${id}`, destination: '/en' },
          { source: `/ar/${id}`, destination: '/ar' },
        ]),
      { source: '/work/:slug', destination: '/en/work/:slug' },
    ];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default function config(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER
    ? { ...nextConfig, allowedDevOrigins: localDevOrigins() }
    : nextConfig;
}
