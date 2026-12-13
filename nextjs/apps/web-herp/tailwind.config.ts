import type { Config } from 'tailwindcss';
import { tailwindPreset } from '@his-next/design-tokens';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui-web/src/**/*.{ts,tsx}'],
  presets: [tailwindPreset as unknown as Config],
  theme: { extend: {} },
  plugins: [],
};
export default config;
