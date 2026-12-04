import type { NextConfig } from 'next';
const config: NextConfig = {
  devIndicators: false,
  typescript: {
    tsconfigPath: process.env.TEDDY_PRODUCTION_CHECK ? 'tsconfig.build.json' : 'tsconfig.json',
  },
  distDir: process.env.TEDDY_PRODUCTION_CHECK && !process.env.VERCEL ? '.next-build' : '.next',
};
export default config;
