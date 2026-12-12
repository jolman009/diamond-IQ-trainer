/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f172a',
        surface: '#1e293b',
        primary: '#06b6d4',
        // Brand colours sampled from the Diamond IQ logo artwork
        brand: {
          navy: '#0b1626',
          deep: '#0f1f3a',
          blue: '#1e6fd9',
          electric: '#29b6f6',
          ice: '#bae6fd',
        },
      },
    },
  },
  plugins: [],
}
