/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lpu: {
          orange: '#f97316',
          darkOrange: '#ea580c',
          navy: '#0f172a',
          blue: '#2563eb'
        }
      }
    },
  },
  plugins: [],
}

