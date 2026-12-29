/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        nexus: {
          bg: 'rgb(var(--nexus-bg) / <alpha-value>)',
          sidebar: 'rgb(var(--nexus-sidebar) / <alpha-value>)',
          card: 'rgb(var(--nexus-card) / <alpha-value>)',
          elevated: 'rgb(var(--nexus-elevated) / <alpha-value>)',
          'surface-hover': 'rgb(var(--surface-hover) / <alpha-value>)',
          primary: 'rgb(var(--nexus-primary) / <alpha-value>)',
          cyan: 'rgb(var(--nexus-cyan) / <alpha-value>)',
          purple: 'rgb(var(--nexus-purple) / <alpha-value>)',
          critical: 'rgb(var(--nexus-critical) / <alpha-value>)',
          high: 'rgb(var(--nexus-high) / <alpha-value>)',
          medium: 'rgb(var(--nexus-medium) / <alpha-value>)',
          low: 'rgb(var(--nexus-low) / <alpha-value>)',
          textPrimary: 'rgb(var(--nexus-textPrimary) / <alpha-value>)',
          textSecondary: 'rgb(var(--nexus-textSecondary) / <alpha-value>)',
          textMuted: 'rgb(var(--nexus-textMuted) / <alpha-value>)',
          border: 'rgb(var(--nexus-border) / <alpha-value>)',
          'border-hover': 'rgb(var(--nexus-border-hover) / <alpha-value>)',
        },
        border: {
          nexusBorder: 'rgb(var(--nexus-border) / <alpha-value>)',
          nexusBorderHover: 'rgb(var(--nexus-border-hover) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.15s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      boxShadow: {
        'card': '0 1px 2px rgba(0, 0, 0, 0.3)',
        'elevated': '0 2px 4px rgba(0, 0, 0, 0.35)',
        'nexus-card': '0 1px 2px rgba(0, 0, 0, 0.3)',
        'nexus-elevated': '0 2px 4px rgba(0, 0, 0, 0.35)',
      },
    },
  },
  plugins: [],
}
