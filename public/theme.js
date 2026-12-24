// Runs before the first paint, so that the chosen theme never flashes.
{
  const { style } = document.documentElement;
  const apply = () => {
    style.colorScheme = localStorage.theme ?? '';
  };
  addEventListener('click', ({ target }) => {
    if (target.name !== 'theme') return;
    const dark = style.colorScheme
      ? style.colorScheme === 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches;
    style.colorScheme = dark ? 'light' : 'dark';
    localStorage.theme = style.colorScheme;
  });
  // Other tabs, and pages the browser kept in memory for the back button.
  addEventListener('storage', apply);
  addEventListener('pageshow', apply);
  apply();
}
