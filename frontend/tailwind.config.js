/** @type {import('tailwindcss').Config} */
const channel = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Semantic tokens backed by CSS variables in index.css.
        background: channel('background'),
        foreground: channel('foreground'),
        card: {
          DEFAULT: channel('card'),
          foreground: channel('card-foreground'),
        },
        popover: {
          DEFAULT: channel('popover'),
          foreground: channel('popover-foreground'),
        },
        primary: {
          DEFAULT: channel('primary'),
          foreground: channel('primary-foreground'),
          hover: channel('primary-hover'),
          pressed: channel('primary-pressed'),
          text: channel('primary-text'),
          tint: channel('primary-tint'),
          'tint-strong': channel('primary-tint-strong'),
        },
        secondary: {
          DEFAULT: channel('secondary'),
          foreground: channel('secondary-foreground'),
        },
        muted: {
          DEFAULT: channel('muted'),
          foreground: channel('muted-foreground'),
        },
        accent: {
          DEFAULT: channel('accent'),
          foreground: channel('accent-foreground'),
        },
        destructive: {
          DEFAULT: channel('destructive'),
          foreground: channel('destructive-foreground'),
          soft: channel('destructive-soft'),
        },
        success: {
          DEFAULT: channel('success'),
          foreground: channel('success-foreground'),
        },
        warning: {
          DEFAULT: channel('warning'),
          foreground: channel('warning-foreground'),
        },
        border: channel('border'),
        input: channel('input'),
        ring: channel('ring'),

        // Stable roomie. palette names for new components.
        paper: '#FAF7F2',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#211B17',
          muted: '#6E6660',
        },
        line: {
          DEFAULT: '#E7DED4',
          strong: '#D9CBBE',
        },
        roomie: {
          bg: '#FAF7F2',
          card: '#FFFFFF',
          primary: '#DE5737',
          'primary-hover': '#C44728',
          'primary-pressed': '#AD3A20',
          'primary-text': '#A63A20',
          'primary-light': '#FCEAE4',
          'primary-soft': '#F6D5C9',
          dark: '#211B17',
          muted: '#6E6660',
          border: '#E7DED4',
          accent: '#F4EFE9',
        },
      },
      // Inset is a background-only token so it never collides with Tailwind's
      // built-in `ring-inset` utility.
      backgroundColor: {
        inset: '#F4EFE9',
      },
      borderRadius: {
        control: '0.75rem',
        inset: '0.75rem',
        card: '1rem',
        modal: '1.25rem',
        chip: '9999px',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        display: ['"Manrope"', '"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        // Shadow tokens avoid colour names like `card`/`surface` so Tailwind's
        // `shadow-<colour>` utilities cannot collide with elevation classes.
        elevation: '0 1px 2px rgba(33, 27, 23, 0.04)',
        'elevation-hover': '0 12px 28px -18px rgba(33, 27, 23, 0.28)',
        modal: '0 24px 64px -16px rgba(33, 27, 23, 0.28)',
      },
      keyframes: {
        'overlay-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'panel-in': {
          from: { opacity: '0', transform: 'translateY(8px) scale(0.985)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'overlay-in': 'overlay-in 160ms ease-out both',
        'panel-in': 'panel-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 180ms ease-out both',
      },
    },
  },
  plugins: [],
};
