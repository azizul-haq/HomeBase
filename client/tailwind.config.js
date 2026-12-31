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
        sans: ['"Plus Jakarta Sans"', '"Hind Siliguri"', 'Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Hind Siliguri"', 'Inter', 'sans-serif'],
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
          canvas: '#F7FAF8',
          surface: '#FFFFFF',
          mist: '#E4EEEA',
          sage: '#A9CDB8',
          border: '#D8E5DF',
          'input-border': '#C4D7CE',
          'table-header': '#F2F7F5',
          sidebar: '#123B36',
          'sidebar-hover': '#194D47',
          'sidebar-active': '#3E8E7E',
          'sidebar-section': '#8BB5A7',
          'sidebar-text': '#C8DFD6',
          'sidebar-user': '#184A44',
          'sidebar-user-border': '#255F57',
          hero: '#123B36',
          'hero-divider': '#245851',
          primary: '#123B36',
          'primary-hover': '#194E47',
          'brand-orange': '#DF7B22',
          teal: '#3E8E7E',
          emerald: '#2E7D6D',
          mint: '#A9CDB8',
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
        card: '0 1px 2px rgba(18, 59, 54, 0.04), 0 4px 14px -2px rgba(18, 59, 54, 0.05)',
        'card-hover': '0 6px 18px -4px rgba(18, 59, 54, 0.10), 0 2px 6px -1px rgba(18, 59, 54, 0.05)',
        elevated: '0 14px 36px -10px rgba(18, 59, 54, 0.22), 0 2px 8px -2px rgba(18, 59, 54, 0.06)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
