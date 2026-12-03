import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B0F19',
        foreground: '#F1F5F9',
        card: {
          DEFAULT: '#111827',
          foreground: '#F9FAFB',
        },
        popover: {
          DEFAULT: '#111827',
          foreground: '#F9FAFB',
        },
        primary: {
          DEFAULT: '#3B82F6',
          foreground: '#FFFFFF',
          hover: '#2563EB',
        },
        secondary: {
          DEFAULT: '#1F2937',
          foreground: '#E5E7EB',
        },
        muted: {
          DEFAULT: '#1F2937',
          foreground: '#9CA3AF',
        },
        accent: {
          DEFAULT: '#374151',
          foreground: '#F3F4F6',
        },
        destructive: {
          DEFAULT: '#EF4444',
          foreground: '#FFFFFF',
        },
        border: '#1F2937',
        input: '#1F2937',
        ring: '#3B82F6',
      },
      borderRadius: {
        lg: '0.5rem',
        md: '0.375rem',
        sm: '0.25rem',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
