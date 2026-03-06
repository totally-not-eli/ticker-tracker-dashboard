import type { Config } from 'tailwindcss'
import defaultTheme from 'tailwindcss/defaultTheme'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bloomberg: {
          dark: '#0a0e27',
          light: '#ffffff',
          accent: '#1e88e5',
          success: '#4caf50',
          danger: '#f44336',
          warning: '#ff9800',
        },
      },
      fontFamily: {
        mono: ['IBM Plex Mono', ...defaultTheme.fontFamily.mono],
      },
      backgroundColor: {
        'bloomberg-dark': '#0a0e27',
        'bloomberg-secondary': '#18181b',
      },
      borderColor: {
        'bloomberg': '#27272a',
      },
      keyframes: {
        scroll: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        scroll: 'scroll 30s linear infinite',
      },
    },
  },
  plugins: [],
}
export default config
