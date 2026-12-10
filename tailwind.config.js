tailwind.config = {
  theme: {
    extend: {
      // "hero": the wide hero layout. Laptops/desktops (1024px+) AND any landscape screen
      // from 768px wide that isn't a phone on its side (min-height 500px), e.g. a laptop
      // with display scaling or DevTools docked. Below this, the layered phone hero is used.
      screens: {
        hero: { raw: '(min-width: 1024px), (min-width: 768px) and (orientation: landscape) and (min-height: 500px)' },
        // tall: screens with room for the hero intro paragraph (shorter laptops show it under the statement instead)
        tall: { raw: '(min-height: 820px)' }
      },
      fontFamily: { serif: ['"Playfair Display"', 'serif'], sans: ['Inter', 'sans-serif'] },
      colors: { ink: '#000000', zinc: { 950: '#09090b', 900: '#18181b', 800: '#27272a', 700: '#3f3f46', 400: '#a1a1aa' } }
    }
  }
}