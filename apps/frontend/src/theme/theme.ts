import { webDarkTheme, webLightTheme, type Theme } from '@fluentui/react-components';

// Motyw Microsoft 365 — ludzie znają ten wygląd z Power Apps, Teams i Outlooka.
// Kolor marki: wygeneruj paletę 16 odcieni w Fluent UI Theme Designer
// (https://react.fluentui.dev/?path=/docs/theme-theme-designer--docs), a potem:
//   const brand: BrandVariants = { 10: '#…', 20: '#…', …, 160: '#…' };
//   export const lightTheme = createLightTheme(brand);
// Nigdzie indziej w kodzie nie ustawiamy kolorów ręcznie — tylko przez `tokens`.

export const lightTheme: Theme = webLightTheme;
export const darkTheme: Theme = webDarkTheme;
