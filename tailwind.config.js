/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        churn: {
          950: '#071014',
          900: '#0d171b',
          800: '#132229',
          700: '#1a2f36',
          500: '#3f9d80',
          400: '#70cba5',
          300: '#9edcc0',
          100: '#dff5e9',
        },
      },
      boxShadow: {
        panel: '0 18px 45px rgba(7, 16, 20, 0.16)',
      },
    },
  },
  plugins: [],
};
