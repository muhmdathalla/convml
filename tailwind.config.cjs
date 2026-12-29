/** Static utilities used by the HTML and its dynamically rendered result cards. */
module.exports = {
  content: ['./public/index.html', './public/workspace.js'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Consolas', 'Menlo', 'monospace'],
      },
      colors: {
        zinc: {
          950: '#f1f0ee', 900: '#fbfaf8', 850: '#efeeeb', 800: '#e8e7e4',
          700: '#cecdca', 600: '#777672', 500: '#666561', 400: '#5d5c58',
          300: '#44433f', 200: '#282824', 100: '#171714',
        },
      },
    },
  },
};
