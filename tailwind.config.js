/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'jbr-teal': '#1b3a4b',
        'jbr-teal-light': '#2b5468',
        'jbr-amber': '#e0a92d',
        'jbr-bg': '#f5f6f7',
        'jbr-border': '#d5dade',
        'jbr-text': '#24313a',
        'jbr-mute': '#6b7a84',
        'jbr-ok': '#2f8f5b',
        'jbr-ok-bg': '#e4f4ea',
        'jbr-pending': '#b5842a',
        'jbr-pending-bg': '#fdf1de',
        'jbr-rejected': '#b64d4d',
        'jbr-rejected-bg': '#fbe8e8',
        'jbr-transit': '#2f6f8f',
        'jbr-transit-bg': '#e5eef3',
        'jbr-customs': '#8a5c2b',
        'jbr-customs-bg': '#f7ecd9',
      },
      fontFamily: {
        sans: ['Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
