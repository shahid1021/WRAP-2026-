/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', '"Segoe UI Variable Display"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        sans: ['Inter', '"Segoe UI Variable Text"', '"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      colors: {
        obsidian: '#08090D',
        midnight: '#10152B',
        winblue: '#0078FF',
        winpurple: '#8B5CF6',
        wincyan: '#00E5FF',
        winlime: '#C6FF00',
      },
    },
  },
  plugins: [],
};
