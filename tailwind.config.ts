import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        wine: {
          950: '#12060b',
          900: '#1b0910',
          800: '#2a0f1b',
          700: '#3d1627',
          600: '#5a1f38',
          500: '#7a2a4a',
        },
        blush: {
          50: '#fff5f4',
          100: '#fbe6e4',
          200: '#f4cfcd',
          300: '#e9b2b3',
          400: '#d98d95',
        },
        gold: {
          200: '#f1e1bd',
          300: '#e6cf9c',
          400: '#d7b878',
          500: '#c4a15b',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Manrope Variable"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        floatUp: {
          '0%': { transform: 'translate3d(0,0,0) rotate(0deg)', opacity: '0' },
          '10%': { opacity: '0.55' },
          '90%': { opacity: '0.35' },
          '100%': { transform: 'translate3d(var(--dx,20px),-110vh,0) rotate(40deg)', opacity: '0' },
        },
        shake: {
          '0%,100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-7px)' },
          '40%': { transform: 'translateX(6px)' },
          '60%': { transform: 'translateX(-4px)' },
          '80%': { transform: 'translateX(3px)' },
        },
        beat: {
          '0%,100%': { transform: 'scale(1)', opacity: '0.85' },
          '50%': { transform: 'scale(1.14)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both',
        'fade-in': 'fadeIn 0.9s ease both',
        float: 'floatUp var(--dur,18s) linear var(--delay,0s) infinite',
        shake: 'shake 0.45s ease',
        beat: 'beat 1.6s ease-in-out infinite',
        shimmer: 'shimmer 6s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
