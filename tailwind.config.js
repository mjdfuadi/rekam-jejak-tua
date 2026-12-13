/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Palet "jurnal tulisan tangan" TUTUR
        cream: "#F7F1E4",      // latar halaman (kertas)
        paper: "#EFE6D3",      // kertas lebih tua, permukaan sekunder
        card: "#FFFDF8",       // halaman jurnal / kartu
        charcoal: "#2C2825",   // tinta
        mist: "#6A6158",       // tinta pudar (teks sekunder)
        line: "#E2D7C2",       // garis & batas
        terracotta: "#C2562F", // aksen rekam
        sage: "#4A6B5D",       // aksen keluarga
        pine: {
          DEFAULT: "#1F5C55",  // tombol utama
          dark: "#174943",
        },
      },
      fontFamily: {
        hand: ['"Caveat"', "cursive"],
        body: ['"Figtree"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        page: "0 1px 0 #E2D7C2, 0 10px 24px -16px rgba(44, 40, 37, 0.35)",
      },
    },
  },
  plugins: [],
}
