/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './src/pages/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        display: ["Instrument Serif", "Georgia", "serif"],
      },
      colors: {
        paper: "#f4f1e8",
        gold: "#fac332",
        slate: {
          50: "#f8f5ee",
          100: "#efece3",
          200: "#e0dcd0",
          300: "#cbc6b9",
          400: "#808a9d",
          500: "#586781",
          600: "#455571",
          700: "#324563",
          800: "#233657",
          900: "#16294d",
          950: "#101f3d",
        },
        emerald: {
          50: "#edf6e9",
          100: "#dbefdb",
          200: "#bde2c4",
          300: "#87d49b",
          400: "#59bd78",
          500: "#2da84f",
          600: "#1d8a41",
          700: "#166f35",
          800: "#11572c",
          900: "#114324",
          950: "#092c19",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // PracticumOS Brand Palette
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          500: '#239d47',
          600: '#17843c',
          700: '#166f35',
          800: '#166534',
          900: '#14532d',
        },
        navy: {
          800: '#203765',
          900: '#11244b',
          950: '#0c1935',
        }
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
}
