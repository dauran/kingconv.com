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
  addEventListener('storage', apply);
  addEventListener('pageshow', apply);
  apply();
}
