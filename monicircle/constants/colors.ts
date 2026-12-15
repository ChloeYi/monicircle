import { palettes, type PaletteName } from './palettes'

/** Palette used in light mode. */
export const LIGHT_PALETTE: PaletteName = 'light'
/** Palette used in dark mode. */
export const DARK_PALETTE: PaletteName = 'night'

export type Tone = { fg: string; bg: string; text: string }
export type Tones = Record<'green' | 'orange' | 'coral' | 'teal' | 'blue' | 'violet', Tone>

/**
 * Secondary accent colors. fg = icon/fill/line, bg = soft background, text = readable text on bg.
 * On the dark (charcoal) palette they are low-saturation so they sit next to the mustard primary
 * without shouting. On the light palettes they are the original pastels.
 */
const darkTones: Tones = {
  green:  { fg: '#7DAA5A', bg: '#2F3A28', text: '#B7D69A' },
  orange: { fg: '#D18A3C', bg: '#3F3425', text: '#E8B980' },
  coral:  { fg: '#CC6A55', bg: '#3F2B27', text: '#E8A394' },
  teal:   { fg: '#5BA39B', bg: '#263836', text: '#9ACFC8' },
  blue:   { fg: '#6F92BF', bg: '#2A3442', text: '#A9C3E3' },
  violet: { fg: '#9C8BC9', bg: '#332E42', text: '#C5B9E6' },
}

const lightTones: Tones = {
  green:  { fg: '#2E7D32', bg: '#E8F5E9', text: '#1B5E20' },
  orange: { fg: '#FF9800', bg: '#FFF3E0', text: '#E65100' },
  coral:  { fg: '#E17055', bg: '#FDECEA', text: '#721c24' },
  teal:   { fg: '#00CEC9', bg: '#E1F5EE', text: '#085041' },
  blue:   { fg: '#378ADD', bg: '#E3F2FD', text: '#0D47A1' },
  violet: { fg: '#7E57C2', bg: '#EDE7F6', text: '#4527A0' },
}

/**
 * 2026-12-15: builds the semantic color set for a given palette, so it can be
 * recomputed live when the user flips the Settings dark/light toggle
 * (context/theme.tsx), instead of being fixed once at module load.
 */
export function buildColors(paletteName: PaletteName) {
  const isDark = paletteName === 'charcoal' || paletteName === 'sky' || paletteName === 'skyVivid' || paletteName === 'night'
  const isSky = paletteName === 'sky' || paletteName === 'skyVivid'

  // On the sky palettes the primary is blue, so the secondary blue tone moves to periwinkle to stay distinct.
  const skyTones: Tones = { ...darkTones, blue: { fg: '#8E94D6', bg: '#2E3043', text: '#BFC3EE' } }
  const lightBlueBrandTones: Tones = { ...lightTones, blue: { fg: '#5B63C8', bg: '#ECEDFA', text: '#363C94' } }
  const nightTones: Tones = { ...darkTones, blue: { fg: '#8E94D6', bg: '#2E3043', text: '#BFC3EE' } }

  const tones: Tones =
    isSky ? skyTones
    : paletteName === 'night' ? nightTones
    : isDark ? darkTones
    : paletteName === 'light' ? lightBlueBrandTones
    : lightTones

  const colors = {
    ...palettes[paletteName],
    success: tones.teal.fg,
    successBg: tones.teal.bg,
    successText: tones.teal.text,
    warning: isDark ? tones.orange.fg : '#FDCB6E',
    warningBg: isDark ? tones.orange.bg : '#FFF3CD',
    warningText: isDark ? tones.orange.text : '#856404',
    danger: tones.coral.fg,
    dangerBg: tones.coral.bg,
    dangerText: tones.coral.text,
    // Status chips, sampled from the mockup.
    chipBlueBg: isDark ? '#2E475B' : '#CFE5F3',
    chipBlueText: isDark ? '#CFE5F3' : '#1E4D73',
    chipGreenBg: isDark ? '#2A3523' : '#DBF4DF',
    chipGreenText: isDark ? '#C6E6CB' : '#1E5128',
    chipAmberBg: isDark ? '#343021' : '#F6EDCC',
    chipAmberText: isDark ? '#E6D9A8' : '#6B5418',
    info: tones.blue.fg,
    infoBg: tones.blue.bg,
    infoText: tones.blue.text,
  }

  return { colors, tones }
}

/**
 * Static default (night), used only as the ACTIVE_PALETTE fallback and by
 * code running outside the React tree. Everything inside the app reads the
 * live values from context/theme.tsx's useTheme() instead, so it updates
 * when the Settings toggle changes.
 */
export const ACTIVE_PALETTE: PaletteName = DARK_PALETTE
const defaultBuilt = buildColors(ACTIVE_PALETTE)
export const colors = defaultBuilt.colors
export const tones = defaultBuilt.tones
