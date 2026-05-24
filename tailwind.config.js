/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0A0A0A',
        surface: 'rgba(255,255,255,0.05)',
        accent: '#00FF87',
        gold: '#C9A84C',
        border: 'rgba(255,255,255,0.08)',
      },
      fontFamily: {
        sans: ['"Space Grotesk"', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        btn: '8px',
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,0,0,0.4)',
        glow: '0 0 20px rgba(0,255,135,0.25)',
      },
      backgroundImage: {
        glass: 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
      },
    },
  },
  plugins: [],
}
