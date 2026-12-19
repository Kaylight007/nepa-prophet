/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Plain hex colours only: opacity utilities emit `rgb(r g b / a)`, which some
  // older Android WebViews and Safari 12 do not parse.
  corePlugins: {
    backgroundOpacity: false,
    textOpacity: false,
    borderOpacity: false,
    divideOpacity: false,
    placeholderOpacity: false,
    ringOpacity: false,
  },
  theme: {
    screens: {
      md: '700px', // tablet: two-column board
      lg: '1024px', // desktop: left sidebar, three-column board
      xl: '1280px',
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      canvas: '#F8F8F5',
      sunk: '#F2F3F0',
      line: '#E3E5E0',
      'line-strong': '#CBCFC8',
      ink: '#111827',
      'ink-2': '#374151',
      muted: '#4B5563',
      faint: '#6B7280',
      brand: {
        DEFAULT: '#0F766E',
        dark: '#0B5E57',
        tint: '#E7F3F1',
        line: '#B9DDD7',
      },
      off: { DEFAULT: '#B91C1C', dark: '#991B1B', tint: '#FBEDEC', line: '#F0C6C2' },
      fair: { DEFAULT: '#B45309', tint: '#FDF3E3', line: '#F1D3A8' },
      none: { DEFAULT: '#6B7280', tint: '#F1F2F4', line: '#D9DCE1' },
    },
    fontFamily: {
      sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', '"Noto Sans"', 'sans-serif'],
      mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace'],
    },
    extend: {
      borderRadius: { card: '12px', ctl: '8px' },
      maxWidth: { content: '1160px' },
    },
  },
  plugins: [],
};
