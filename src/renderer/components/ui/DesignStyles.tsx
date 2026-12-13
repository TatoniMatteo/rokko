import { useLayoutEffect, useMemo, type ReactNode } from 'react';
import { createTheme, StyledEngineProvider, ThemeProvider } from '@mui/material/styles';
import '@fontsource-variable/inter/index.css';
import tokens from '../../../../docs/design/ux-v2/tokens.json';
import snapshot from '../../styles/generated/figcraft.json';
import { accessibleTheme, contrast, mix } from '../../../shared/preferences/theme.mjs';

const fontFamily = tokens.font.replace('Inter,', '"Inter Variable", Inter,');
const rem = (size: number) => `${size / 16}rem`;

export function DesignStyles({ seed, dark, children }: { seed: string; dark: boolean; children: ReactNode }) {
  const scheme = dark ? tokens.dark : tokens.light;
  const palette = useMemo(() => {
    const defaultAccent = seed.toLowerCase() === '#245dc5';
    const selection = defaultAccent ? scheme.primary : seed;
    return accessibleTheme(seed, dark, {
      bg: scheme.background,
      panel: scheme.surface,
      panel2: scheme.navigation,
      text: scheme.text,
      muted: scheme.secondary,
      line: scheme.border,
      border: scheme.border,
      ...(defaultAccent && { accent: scheme.primary }),
      'accent-container': mix(selection, scheme.surface, dark ? .84 : .92),
      danger: scheme.error,
      'danger-border': scheme.error,
      success: scheme.success,
    });
  }, [seed, dark, scheme]);
  const theme = useMemo(() => {
    const action = { minHeight: tokens.target, borderRadius: tokens.radius[0] };
    return createTheme({
      palette: {
        mode: dark ? 'dark' : 'light',
        primary: { main: palette.accent, contrastText: palette['on-accent'] },
        background: { default: palette.bg, paper: palette.panel },
        text: { primary: palette.text, secondary: palette.muted },
        divider: palette.line,
        error: { main: palette.danger },
        success: { main: palette.success },
      },
      spacing: tokens.spacing[0],
      shape: { borderRadius: tokens.radius[0] },
      typography: {
        fontFamily,
        h1: { fontSize: rem(tokens.fontSize.page) },
        h2: { fontSize: rem(tokens.fontSize.section) },
        body1: { fontSize: rem(tokens.fontSize.body) },
        body2: { fontSize: rem(tokens.fontSize.body) },
        caption: { fontSize: rem(tokens.fontSize.caption) },
      },
      transitions: {
        duration: { shortest: tokens.motion.short, shorter: tokens.motion.short, short: tokens.motion.short,
          standard: tokens.motion.normal, enteringScreen: tokens.motion.normal, leavingScreen: tokens.motion.short },
      },
      components: {
        MuiButtonBase: { defaultProps: { disableRipple: true } },
        MuiButton: { styleOverrides: { root: { ...action, textTransform: 'none' } } },
        MuiMenuItem: { styleOverrides: { root: action } },
      },
    });
  }, [dark, palette]);

  useLayoutEffect(() => {
    const hover = mix(palette.accent, palette['on-accent'], .1);
    const properties = {
      ...palette,
      'accent-hover': contrast(hover, palette['on-accent']) >= 4.5 ? hover : palette.accent,
      'ui-font': fontFamily,
      'font-page': rem(tokens.fontSize.page),
      'font-section': rem(tokens.fontSize.section),
      'font-body': rem(tokens.fontSize.body),
      'font-caption': rem(tokens.fontSize.caption),
      'radius-md': rem(tokens.radius[0]),
      'radius-lg': rem(tokens.radius[1]),
      'dock-rail': rem(tokens.rail),
      'target-size': rem(tokens.target),
      'motion-short': `${tokens.motion.short}ms`,
      'motion-normal': `${tokens.motion.normal}ms`,
      ...Object.fromEntries(tokens.spacing.map(size => [`space-${size / 4}`, rem(size)])),
    };
    for (const [key, value] of Object.entries(properties))
      document.documentElement.style.setProperty('--' + key, value);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [dark, palette]);

  return <StyledEngineProvider injectFirst><ThemeProvider theme={theme}>
    <style data-figcraft-snapshot={snapshot.sourceHash}>{`@layer figcraft { ${snapshot.css} }`}</style>
    {children}
  </ThemeProvider></StyledEngineProvider>;
}
