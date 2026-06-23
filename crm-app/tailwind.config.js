/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        hebrew: ['Rubik', 'Assistant', 'sans-serif'],
      },
      colors: {
        /* Luxury slate surface ramp */
        surface: {
          1: '#111118',
          2: '#18181f',
          3: '#1e1e28',
          4: '#252535',
        },
        /* Burgundy accent — strict usage only */
        burgundy: {
          DEFAULT: '#8B1A1A',
          light:   '#b02020',
          dim:     '#5e1111',
          50:  '#fdf2f2',
          100: '#fce4e4',
          200: '#f9c8c8',
          300: '#f49a9a',
          400: '#ec6060',
          500: '#de3131',
          600: '#c01e1e',
          700: '#8B1A1A',
          800: '#721515',
          900: '#5e1111',
        },
        gold: {
          50:  '#fdf8ec',
          100: '#f9edcb',
          200: '#f1d98a',
          300: '#e8c04a',
          400: '#C9A84C',
          500: '#B8962E',
          600: '#9A7A22',
          700: '#7A6220',
          800: '#5a4718',
          900: '#3a2e0f',
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        '4xl': '32px',
      },
      boxShadow: {
        /* Burgundy glow tokens */
        'burgundy-sm':  '0 0 0 1px rgba(139,26,26,0.3), 0 2px 8px rgba(139,26,26,0.2)',
        'burgundy-md':  '0 0 0 1px rgba(139,26,26,0.45), 0 4px 20px rgba(139,26,26,0.3)',
        'burgundy-glow':'0 0 0 1px rgba(139,26,26,0.3), 0 0 28px rgba(139,26,26,0.4)',
        /* Depth tokens */
        'card':         '0 1px 3px rgba(0,0,0,0.5), 0 8px 24px rgba(0,0,0,0.3)',
        'card-hover':   '0 2px 8px rgba(0,0,0,0.6), 0 16px 48px rgba(0,0,0,0.4)',
        'luxury':       '0 4px 6px rgba(0,0,0,0.4), 0 24px 64px rgba(0,0,0,0.5)',
        'luxury-xl':    '0 8px 16px rgba(0,0,0,0.5), 0 32px 80px rgba(0,0,0,0.6)',
        /* Inner highlight */
        'inner-top':    'inset 0 1px 0 rgba(255,255,255,0.06)',
      },
      keyframes: {
        'pulse-dot': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%':       { opacity: '0.3', transform: 'scale(0.6)' },
        },
        'fade-in': {
          '0%':   { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          '0%':   { opacity: '0', transform: 'translateX(12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'shimmer': {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 12px rgba(139,26,26,0.35)' },
          '50%':       { boxShadow: '0 0 28px rgba(139,26,26,0.55)' },
        },
      },
      animation: {
        'pulse-dot':       'pulse-dot 2s cubic-bezier(0.4,0,0.6,1) infinite',
        'pulse-slow':      'pulse-dot 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'fade-in':         'fade-in 0.3s ease-out both',
        'slide-in-right':  'slide-in-right 0.3s ease-out both',
        'shimmer':         'shimmer 2s linear infinite',
        'glow-pulse':      'glow-pulse 2.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
