import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0B1120',
          900: '#111827',
          800: '#1E293B',
          700: '#334155',
        },
        canvas: '#F5F7FA',
        surface: '#FFFFFF',
        mutedSurface: '#F8FAFC',
        brand: {
          DEFAULT: '#3867E8',
          hover: '#2B54C9',
          tint: '#EFF4FF',
          border: '#C7D7FE',
        },
        sync: {
          emerald: '#16A36A',
          emeraldBg: '#ECFDF5',
          emeraldBorder: '#A7F3D0',
          amber: '#D99A28',
          amberBg: '#FFFBEB',
          amberBorder: '#FDE68A',
          crimson: '#DC4545',
          crimsonBg: '#FEF2F2',
          crimsonBorder: '#FECACA',
        },
        ink: {
          primary: '#172033',
          secondary: '#788397',
          muted: '#94A3B8',
        },
        hairline: '#E6EAF0',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(17, 24, 39, 0.04)',
        overlay: '0 20px 45px -12px rgba(17, 24, 39, 0.22)',
      },
    },
  },
  plugins: [],
};

export default config;
