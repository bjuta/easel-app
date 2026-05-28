/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
      extend: {
        colors: {
          wk: {
            green: 'var(--wk-green)',
            ink: 'var(--wk-ink)',
            softBlack: 'var(--wk-soft-black)',
            charcoal: 'var(--wk-charcoal)',
            white: 'var(--wk-white)',
            paper: 'var(--wk-paper)',
            paperWarm: 'var(--wk-paper-warm)',
            softGrey: 'var(--wk-soft-grey)',
            metaGrey: 'var(--wk-meta-grey)',
            lime: 'var(--wk-lime)',
            rust: 'var(--wk-rust)',
            rustDeep: 'var(--wk-rust-deep)',
            blue: 'var(--wk-blue)',
            sky: 'var(--wk-sky)',
            lilac: 'var(--wk-lilac)',
            lilacSoft: 'var(--wk-lilac-soft)',
            sage: 'var(--wk-sage)',
            gold: 'var(--wk-gold)',
            line: 'var(--wk-line)',
            plum: 'var(--wk-plum)',
          },
          'easel-green': 'var(--easel-green)',
          'ink-black': 'var(--wk-ink)',
          'soft-black': 'var(--wk-soft-black)',
          'paper': 'var(--wk-paper)',
          'soft-grey': 'var(--wk-soft-grey)',
          'metadata-grey': 'var(--wk-meta-grey)',
          'deep-charcoal': 'var(--wk-charcoal)',
        },
        fontFamily: {
          inter: ['var(--font-inter)'],
          garamond: ['var(--font-garamond)'],
        },
        spacing: {
          wk1: 'var(--sp-1)',
          wk2: 'var(--sp-2)',
          wk3: 'var(--sp-3)',
          wk4: 'var(--sp-4)',
          wk5: 'var(--sp-5)',
          wk6: 'var(--sp-6)',
          wk7: 'var(--sp-7)',
          wk8: 'var(--sp-8)',
          wk9: 'var(--sp-9)',
          wk12: 'var(--sp-12)',
          wk15: 'var(--sp-15)',
        },
        borderRadius: {
          wkXs: 'var(--radius-xs)',
          wkSm: 'var(--radius-sm)',
          wkMd: 'var(--radius-md)',
          wkLg: 'var(--radius-lg)',
          wkXl: 'var(--radius-xl)',
          wkFull: 'var(--radius-full)',
        },
        boxShadow: {
          wkSm: 'var(--sh-sm)',
          wkMd: 'var(--sh-md)',
          wkLg: 'var(--sh-lg)',
          wkXl: 'var(--sh-xl)',
        },
      },
    },
    plugins: [],
    safelist: [
      // Dynamic color classes used in runtime string construction
      { pattern: /^(bg|text|border|ring)-(wk|easel|ink|soft|paper|metadata|deep|soft-grey|metadata-grey)/ },
      { pattern: /^(bg|text|border)-(wk-green|wk-ink|wk-softBlack|wk-charcoal|wk-paper|wk-softGrey|wk-metaGrey|wk-rust|wk-line)/ },
      // z-index values used in mobile overlays
      'z-[90]', 'z-[95]', 'z-[100]',
      // Transition classes
      'transition-[margin-left]',
      // Dynamic rotate/translate used in animations
      'rotate-180', '-rotate-90',
    ],
  }