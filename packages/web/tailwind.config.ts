import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Mobile-first breakpoints (Tailwind defaults, explicitly documented)
    screens: {
      sm: '640px',   // small devices (landscape phones)
      md: '768px',   // medium devices (tablets)
      lg: '1024px',  // large devices (desktops)
      xl: '1280px',  // extra-large devices (wide desktops)
    },
    extend: {},
  },
  plugins: [],
};

export default config;
