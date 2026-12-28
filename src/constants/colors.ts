/** Brand palette. Screens should use theme roles (below), not these directly. */
export const palette = {
  midnight: '#17152B',
  cream: '#F8F5EF',
  lavender: '#A99BE8',
  gold: '#D6B779',
  sage: '#9EAF9A',
  darkSurface: '#222039',
  white: '#FFFFFF',
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  /** Lavender tuned to stay readable as text or an icon on this theme. */
  accent: string;
  accentSoft: string;
  goldSoft: string;
  gold: string;
  sageSoft: string;
  sage: string;
  primary: string;
  onPrimary: string;
  danger: string;
  /** The streak card stays dark in both themes. */
  hero: string;
  onHero: string;
  onHeroMuted: string;
  /** Text on solid gold, which is the same in both themes. */
  onGold: string;
}

export const lightColors: ThemeColors = {
  background: palette.cream,
  surface: palette.white,
  surfaceMuted: '#EFEAE0',
  border: '#E6E0D4',
  text: palette.midnight,
  textMuted: '#625E78',
  accent: '#6553B5',
  accentSoft: '#ECE8FA',
  gold: '#80632A',
  goldSoft: '#F6EDDB',
  sage: '#52664E',
  sageSoft: '#E8EDE6',
  primary: palette.midnight,
  onPrimary: palette.cream,
  danger: '#A33A3A',
  hero: palette.midnight,
  onHero: palette.cream,
  onHeroMuted: '#B5B0CC',
  onGold: palette.midnight,
};

export const darkColors: ThemeColors = {
  background: palette.midnight,
  surface: palette.darkSurface,
  surfaceMuted: '#2C2947',
  border: '#34314F',
  text: palette.cream,
  textMuted: '#B5B0CC',
  accent: palette.lavender,
  accentSoft: '#332E55',
  gold: palette.gold,
  goldSoft: '#3A3340',
  sage: palette.sage,
  sageSoft: '#2D3444',
  primary: palette.lavender,
  onPrimary: palette.midnight,
  danger: '#F0A3A3',
  hero: palette.darkSurface,
  onHero: palette.cream,
  onHeroMuted: '#B5B0CC',
  onGold: palette.midnight,
};
