/**
 * Two brand palettes to compare on a device.
 * Switch by changing ACTIVE_PALETTE in constants/colors.ts, then reload the app.
 * Semantic colors (success / warning / danger / info) are shared and live in colors.ts.
 */
export type BrandPalette = {
  primary: string
  primaryLight: string
  primaryLighter: string
  primaryBg: string
  accent: string
  accentLight: string
  background: string
  surface: string
  text: string
  textSecondary: string
  textLight: string
  border: string
  borderLight: string
  dark: string
  gray: string
  grayLight: string
  grayBg: string
  /** text/icon color to use on top of `primary` */
  onPrimary: string
}

// Option 1 — cobalt blue + warm cream
const cobalt: BrandPalette = {
  primary: '#1E40AF',
  primaryLight: '#3B82F6',
  primaryLighter: '#BFD3F7',
  primaryBg: '#EAF0FC',
  accent: '#3B82F6',
  accentLight: '#93B4F5',
  background: '#F7F4EE',
  surface: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  textLight: '#B4B8C0',
  border: '#E5E7EB',
  borderLight: '#F0EEE9',
  dark: '#111827',
  gray: '#6B7280',
  grayLight: '#B4B8C0',
  grayBg: '#EFECE6',
  onPrimary: '#FFFFFF',
}

// Option 2 — midnight purple + amber gold
const purple: BrandPalette = {
  primary: '#2E1065',
  primaryLight: '#7C5CBF',
  primaryLighter: '#D9CFF2',
  primaryBg: '#F1EDFA',
  accent: '#F59E0B',
  accentLight: '#FBBF24',
  background: '#FDFBF7',
  surface: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  textLight: '#B0B8C4',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  dark: '#0F172A',
  gray: '#64748B',
  grayLight: '#B0B8C4',
  grayBg: '#F1F5F9',
  onPrimary: '#FFFFFF',
}

// Option 3 — charcoal + mustard (dark theme, "Home D" design)
const charcoal: BrandPalette = {
  primary: '#C9C63C',
  primaryLight: '#D6D355',
  primaryLighter: '#5C5B2C',
  primaryBg: '#3A3A2A',
  accent: '#C9C63C',
  accentLight: '#E0DC6A',
  background: '#222220',
  surface: '#333331',
  text: '#FFFFFF',
  textSecondary: '#D4D4CC',
  textLight: '#9C9C94',
  border: '#4A4A47',
  borderLight: '#3F3F3C',
  dark: '#1A1A19',
  gray: '#D4D4CC',
  grayLight: '#9C9C94',
  grayBg: '#3B3B38',
  onPrimary: '#1C1C1A',
}


// Option 4/5 — charcoal + sky blue (dark theme). sky = slightly muted, skyVivid = the exact reference cyan.
const sky: BrandPalette = {
  ...charcoal,
  primary: '#2FB1D8',
  primaryLight: '#52C2E3',
  primaryLighter: '#1F5566',
  primaryBg: '#243B44',
  accent: '#2FB1D8',
  accentLight: '#7CD3EC',
}
const skyVivid: BrandPalette = {
  ...sky,
  primary: '#00B5E2',
  primaryLight: '#33C5E9',
  primaryLighter: '#175A6B',
  primaryBg: '#213E48',
  accent: '#00B5E2',
  accentLight: '#66D3F0',
}


// Option 6 — light: measured directly off the approved mockup
// (banner/tile #5791CD, card #F2F2F5, page #FFFFFF, text #121212).
const light: BrandPalette = {
  primary: '#5791CD',
  primaryLight: '#7AABDB',
  primaryLighter: '#CFE5F3',
  primaryBg: '#E8F1FA',
  accent: '#5791CD',
  accentLight: '#9CC5E8',
  // Pale sky blue instead of flat white -- brighter and more "on brand" than
  // plain white while keeping dark text comfortably legible on top of it.
  background: '#F3FAFE',
  surface: '#FFFFFF',
  text: '#121212',
  textSecondary: '#4A4A4F',
  textLight: '#8A8A91',
  border: '#E3E3E8',
  borderLight: '#EDEDF1',
  dark: '#121212',
  gray: '#4A4A4F',
  grayLight: '#8A8A91',
  grayBg: '#F2F2F5',
  onPrimary: '#FFFFFF',
}


// Option 7 — night: measured off the mockup's dark card
// (banner/tile #5E9CD3, card #2D2D2B, page #1F1F1D).
const night: BrandPalette = {
  primary: '#5E9CD3',
  primaryLight: '#7FB4DE',
  primaryLighter: '#2E475B',
  primaryBg: '#243542',
  accent: '#5E9CD3',
  accentLight: '#A5CCE9',
  background: '#1F1F1D',
  surface: '#2D2D2B',
  text: '#F8F9FA',
  textSecondary: '#B5B7B2',
  textLight: '#8A8C87',
  border: '#3A3A37',
  borderLight: '#2A2A28',
  dark: '#000000',
  gray: '#B5B7B2',
  grayLight: '#8A8C87',
  grayBg: '#2D2D2B',
  onPrimary: '#FFFFFF',
}

export const palettes = { cobalt, purple, charcoal, sky, skyVivid, light, night }
export type PaletteName = keyof typeof palettes
