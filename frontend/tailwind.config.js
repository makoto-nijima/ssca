export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        carbon: {
          950: '#081014',
          900: '#0E1A1F',
          800: '#14242B',
          700: '#1D323B',
          600: '#27424D',
        },
        limeaccent: '#C8F904',
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'sans-serif'],
        ui: ['"Plus Jakarta Sans"', 'sans-serif'],
        chat: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
