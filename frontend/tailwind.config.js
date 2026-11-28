/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--c-canvas) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--c-surface) / <alpha-value>)',
          elevated: 'rgb(var(--c-surface-elevated) / <alpha-value>)',
          hover: 'rgb(var(--c-surface-hover) / <alpha-value>)',
          subtle: 'rgb(var(--c-surface-subtle) / <alpha-value>)',
          placeholder: '#F7EEF3',
        },
        brand: {
          DEFAULT: 'rgb(var(--c-brand) / <alpha-value>)',
          hover: 'rgb(var(--c-brand-deep) / <alpha-value>)',
          deep: 'rgb(var(--c-brand-deep) / <alpha-value>)',
          muted: 'rgb(var(--c-mauve) / <alpha-value>)',
          border: 'rgb(var(--c-line) / <alpha-value>)',
        },
        mauve: {
          DEFAULT: 'rgb(var(--c-mauve) / <alpha-value>)',
          light: 'rgb(var(--c-surface-elevated) / <alpha-value>)',
          dark: 'rgb(var(--c-brand-deep) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--c-line) / <alpha-value>)',
          subtle: 'rgb(var(--c-line) / 0.65)',
          strong: '#D8C7D1',
          accent: 'rgb(var(--c-brand) / <alpha-value>)',
        },
        content: {
          DEFAULT: 'rgb(var(--c-content) / <alpha-value>)',
          main: 'rgb(var(--c-content) / <alpha-value>)',
          secondary: 'rgb(var(--c-content-secondary) / <alpha-value>)',
          muted: 'rgb(var(--c-content-muted) / <alpha-value>)',
          subtle: 'rgb(var(--c-content-subtle) / <alpha-value>)',
        },
        status: {
          success: '#15803D',
          'success-bg': '#DCFCE7',
          'success-border': '#86EFAC',
          warning: '#B45309',
          'warning-bg': '#FEF3C7',
          'warning-border': '#FCD34D',
          error: '#BE123C',
          'error-bg': '#FFE4E6',
          'error-border': '#FDA4AF',
        },
      },
      borderColor: {
        DEFAULT: 'rgb(var(--c-line) / <alpha-value>)',
      },
      fontFamily: {
        display: ['Poppins', '"Poppins Fallback"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        sans: ['Poppins', '"Poppins Fallback"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        script: ['Pacifico', '"Pacifico Fallback"', 'cursive'],
      },
      boxShadow: {
        'soft': '0 4px 16px -4px rgba(20, 16, 20, 0.08)',
        'lifted': '0 12px 32px -8px rgba(20, 16, 20, 0.12)',
        'overlay': '0 20px 48px -12px rgba(20, 16, 20, 0.20)',
        'brand': '0 6px 18px -4px rgba(230, 0, 126, 0.24)',
      },
      borderRadius: {
        'sm': '6px',
        'DEFAULT': '8px',
        'md': '10px',
        'lg': '10px',
        'xl': '12px',
        '2xl': '16px',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
};
