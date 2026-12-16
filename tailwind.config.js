/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Be Vietnam Pro"', 'sans-serif'],
        script: ['"Dancing Script"', 'cursive'],
        cinzel: ['"Cinzel"', '"Playfair Display"', 'serif'],
      },
    },
  },
  plugins: [],
};
