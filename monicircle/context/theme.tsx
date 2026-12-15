import { createContext, useContext, useEffect, useState, useMemo, type PropsWithChildren } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { buildColors, LIGHT_PALETTE, DARK_PALETTE } from '@/constants/colors'

export type ThemeMode = 'dark' | 'light'

const STORAGE_KEY = 'theme_mode_v1'

type ThemeContextValue = {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  colors: ReturnType<typeof buildColors>['colors']
  tones: ReturnType<typeof buildColors>['tones']
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>')
  return value
}

export function ThemeProvider({ children }: PropsWithChildren) {
  // Ships dark by default (Chloe, 2026-12-15); the Settings toggle below can
  // switch to light, and the choice is remembered for next launch.
  const [mode, setModeState] = useState<ThemeMode>('dark')

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark') setModeState(saved)
    })
  }, [])

  function setMode(next: ThemeMode) {
    setModeState(next)
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {})
  }

  const { colors, tones } = useMemo(
    () => buildColors(mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE),
    [mode]
  )

  return (
    <ThemeContext.Provider value={{ mode, setMode, colors, tones }}>
      {children}
    </ThemeContext.Provider>
  )
}
