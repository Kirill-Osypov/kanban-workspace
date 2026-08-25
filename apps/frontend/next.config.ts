import path from 'node:path';
import type { NextConfig } from 'next';

const stylesRoot = path.join(process.cwd(), 'src');

const nextConfig: NextConfig = {
  output: process.env.VERCEL ? undefined : 'standalone',
  // Trace files from the monorepo root so the Docker image includes hoisted deps.
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  sassOptions: {
    // Lets .scss files resolve partials as `@use 'styles/mixins'` instead of
    // walking back up the tree with relative paths. `loadPaths` is the modern
    // Sass API name; `includePaths` covers the legacy API.
    loadPaths: [stylesRoot],
    includePaths: [stylesRoot],
  },
};

export default nextConfig;
