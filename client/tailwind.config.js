/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        aura: {
          50: '#fdf8f6',
          100: '#f9ece6',
          200: '#f3d5c8',
          500: '#c86d51',
          600: '#b2553a',
          700: '#92422d',
          900: '#4a241b'
        }
      }
    }
  },
  plugins: []
};
