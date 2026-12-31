/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['Inter', 'Hind Siliguri', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'Hind Siliguri', 'sans-serif'],
      },
      colors: {
        border: 'hsl(var(--border) / <alpha-value>)',
        input: 'hsl(var(--input) / <alpha-value>)',
        ring: 'hsl(var(--ring) / <alpha-value>)',
        background: 'hsl(var(--background) / <alpha-value>)',
        foreground: 'hsl(var(--foreground) / <alpha-value>)',
        primary: {
          DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
          foreground: 'hsl(var(--primary-foreground) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary) / <alpha-value>)',
          foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
          foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted) / <alpha-value>)',
          foreground: 'hsl(var(--muted-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent) / <alpha-value>)',
          foreground: 'hsl(var(--accent-foreground) / <alpha-value>)',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover) / <alpha-value>)',
          foreground: 'hsl(var(--popover-foreground) / <alpha-value>)',
        },
        card: {
          DEFAULT: 'hsl(var(--card) / <alpha-value>)',
          foreground: 'hsl(var(--card-foreground) / <alpha-value>)',
        },
        hb: {
          canvas: '#F8FAFC',
          surface: '#FFFFFF',
          border: '#E2E8F0',
          'input-border': '#CBD5E1',
          'table-header': '#F8FAFC',
          sidebar: '#0B221C',
          'sidebar-hover': '#13332A',
          'sidebar-active': '#17CF97',
          'sidebar-section': '#7CA196',
          'sidebar-text': '#B7D0C7',
          'sidebar-user': '#112E26',
          'sidebar-user-border': '#1D463B',
          hero: '#0B221C',
          'hero-divider': '#1C4238',
          primary: '#0B221C',
          'primary-hover': '#13382E',
          'brand-orange': '#DF7B22',
          teal: '#0F766E',
          emerald: '#059669',
          mint: '#17CF97',
          blue: '#2563EB',
          sky: '#0284C7',
          indigo: '#4F46E5',
          amber: '#D97706',
          orange: '#EA580C',
          red: '#DC2626',
          purple: '#7C3AED',
          cyan: '#0284C7',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px -2px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 4px 12px -2px rgba(15, 23, 42, 0.07), 0 12px 24px -6px rgba(15, 23, 42, 0.06)',
        elevated: '0 10px 30px -8px rgba(11, 34, 28, 0.14), 0 2px 6px -1px rgba(11, 34, 28, 0.05)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
