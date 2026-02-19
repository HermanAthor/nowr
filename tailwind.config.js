/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Dark mode first - nightlife theme
        primary: {
          DEFAULT: '#8B5CF6', // Vibrant purple
          dark: '#6D28D9',
          light: '#A78BFA',
        },
        accent: {
          DEFAULT: '#F472B6', // Pink accent
          dark: '#DB2777',
          light: '#F9A8D4',
        },
        background: {
          DEFAULT: '#0F0F0F',
          card: '#1A1A1A',
          elevated: '#262626',
        },
        surface: {
          DEFAULT: '#1F1F1F',
          light: '#2A2A2A',
        },
        text: {
          DEFAULT: '#FFFFFF',
          secondary: '#A3A3A3',
          muted: '#737373',
        },
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
      },
    },
  },
  plugins: [],
};
