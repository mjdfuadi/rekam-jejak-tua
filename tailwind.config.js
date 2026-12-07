/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#F8F4EC",
        paper: "#EFE9DC",
        charcoal: "#2C2825",
        terracotta: "#C85A32",
        sage: "#4A6B5D",
      },
    },
  },
  plugins: [],
}