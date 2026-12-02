/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#122A44',
        'ink-soft': '#3B4F66',
        'ink-mute': '#6B7C8F',
        copper: '#A46B2A',
        'copper-soft': '#C49A5F',
        cream: '#FBF7EF',
        paper: '#F6F3EC',
        line: '#E7DFD1',
        'line-soft': '#F0EADF',
        ok: '#2F6B4F',
        warn: '#A46B2A',
        bad: '#9B3B32',
      },
      fontFamily: {
        sans: ['"Helvetica Neue"', 'Arial', '"PingFang SC"', '"Microsoft YaHei"', 'sans-serif'],
        serif: ['"Times New Roman"', '"Songti SC"', 'SimSun', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18,42,68,0.05), 0 8px 24px -18px rgba(18,42,68,0.25)',
        lift: '0 2px 6px rgba(18,42,68,0.08), 0 18px 40px -24px rgba(18,42,68,0.35)',
      },
    },
  },
  plugins: [],
}
