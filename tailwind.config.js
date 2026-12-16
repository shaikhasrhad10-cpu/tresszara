/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#fdfbf7',
          100: '#faf5ec',
          200: '#f3ead8',
          300: '#e9dabd',
        },
        clay: {
          400: '#c9a27a',
          500: '#b08656',
          600: '#946a43',
          700: '#7a5535',
        },
        ink: {
          700: '#3a3530',
          800: '#2a2622',
          900: '#1c1916',
        },
        sage: {
          400: '#a8b59c',
          500: '#8a9b7d',
        },
        success: '#5b7c5b',
        error: '#b45454',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        widest2: '0.25em',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.6s ease-out both',
        fadeIn: 'fadeIn 0.5s ease-out both',
        slideIn: 'slideIn 0.35s ease-out both',
        scaleIn: 'scaleIn 0.25s ease-out both',
      },
    },
  },
  plugins: [],
};
