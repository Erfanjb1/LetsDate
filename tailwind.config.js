/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/client/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: '#590907',
          50: '#FDF4F3',
          100: '#F9E4E2',
          200: '#F2C8C5',
          500: '#8C1714',
          600: '#720E0B',
          700: '#590907',
          800: '#420605',
          900: '#2B0403',
        },
        sand: {
          DEFAULT: '#E8D2B5',
          50: '#FCF9F4',
          100: '#F7EFE3',
          200: '#EFE1CC',
          300: '#E8D2B5',
          400: '#D8BA93',
          500: '#C29D70',
        },
        sage: {
          DEFAULT: '#A5A79B',
          50: '#F5F6F4',
          100: '#E8EAE4',
          200: '#D3D5CC',
          300: '#BCC0B3',
          400: '#A5A79B',
          500: '#84877A',
          600: '#64675B',
          700: '#484A41',
        },
      },
      fontFamily: {
        sans: ['Vazirmatn', 'Tahoma', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
