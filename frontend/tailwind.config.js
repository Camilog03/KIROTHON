// Rojo institucional de Univalle. Si el manual de marca da otro código, cámbialo aquí
// y también en index.html (theme-color), public/manifest.webmanifest (theme_color) y public/icon.svg.
// Luego vuelve a verificar los contrastes (ver .kiro/specs/identidad-y-portada/design.md).
const ROJO_PRINCIPAL = '#C8102E';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        univalle: {
          50: '#FDF2F3',
          100: '#FBE3E5',
          600: ROJO_PRINCIPAL,
          700: '#A50D26',
          800: '#7F0A1D',
          900: '#5C0715',
        },
        // Rojo de ERROR: distinto del rojo de marca (fondo rosado y borde izquierdo).
        alerta: { fondo: '#FDE8EA', borde: '#B91C1C' },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
    },
  },
};
