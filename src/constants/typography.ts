import type { TextStyle } from 'react-native';

/** Fraunces carries headings and scripture; DM Sans carries everything else. */
export const fonts = {
  display: 'Fraunces_500Medium',
  body: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  bold: 'DMSans_700Bold',
} as const;

export const typography = {
  hero: { fontFamily: fonts.display, fontSize: 42, lineHeight: 48, letterSpacing: -0.8 },
  numeral: { fontFamily: fonts.display, fontSize: 64, lineHeight: 72, letterSpacing: -1.5 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 37, letterSpacing: -0.4 },
  heading: { fontFamily: fonts.display, fontSize: 21, lineHeight: 28 },
  scripture: { fontFamily: fonts.display, fontSize: 19, lineHeight: 30 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof typography;
