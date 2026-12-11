try {
  const root = document.documentElement
  const colorTheme = localStorage.getItem('tuvi-theme')
  if (['jade-gold', 'porcelain-blue', 'ink-wash', 'black-vermilion', 'antique-paper'].includes(colorTheme)) {
    root.dataset.theme = colorTheme
  }
  root.dataset.luminance = localStorage.getItem('tuvi-luminance') === 'night' ? 'night' : 'day'
} catch {
  // The site uses its default appearance when browser storage is unavailable.
}
