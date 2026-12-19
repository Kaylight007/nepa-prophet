// Chrome 64–65 and Safari 11–12.0 know the grid gap only as `grid-gap`.
// This tiny plugin writes the old names next to `gap`, `row-gap` and `column-gap`
// (the app only uses gap on grids; flex rows use margins for old WebViews).
const gridGapFallback = () => ({
  postcssPlugin: 'grid-gap-fallback',
  Declaration: {
    gap(decl) { addFallback(decl, 'grid-gap'); },
    'row-gap'(decl) { addFallback(decl, 'grid-row-gap'); },
    'column-gap'(decl) { addFallback(decl, 'grid-column-gap'); },
  },
});
gridGapFallback.postcss = true;

function addFallback(decl, prop) {
  const prev = decl.prev();
  if (prev && prev.type === 'decl' && prev.prop === prop) return;
  decl.cloneBefore({ prop });
}

export default {
  plugins: [
    // tailwindcss and autoprefixer first, then the fallback over their output.
    (await import('tailwindcss')).default(),
    (await import('autoprefixer')).default(),
    gridGapFallback(),
  ],
};
