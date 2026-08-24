import path from 'node:path';
import type { NextConfig } from 'next';

const stylesRoot = path.join(process.cwd(), 'src');

const nextConfig: NextConfig = {
  sassOptions: {
    // Lets .scss files resolve partials as `@use 'styles/mixins'` instead of
    // walking back up the tree with relative paths. `loadPaths` is the modern
    // Sass API name; `includePaths` covers the legacy API.
    loadPaths: [stylesRoot],
    includePaths: [stylesRoot],
  },
};

export default nextConfig;
