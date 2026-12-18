// PreferencesProvider.tsx — React context for working user preferences.
// Applies settings immediately, persists them in localStorage and keeps i18next
// in sync with the selected interface language.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import i18n from './i18n'
import {
  DEFAULT_PREFERENCES,
  applyPreferencesToDocument,
  loadPreferences,
  savePreferences,
  type Preferences,
} from './preferences'

interface PreferencesContextValue {
  preferences: Preferences
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
  resetPreferences: () => void
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() => loadPreferences())

  useEffect(() => {
    applyPreferencesToDocument(preferences)
    savePreferences(preferences)
    if (i18n.language !== preferences.language) {
      void i18n.changeLanguage(preferences.language)
    }
  }, [preferences])

  const setPreference = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPreferences((previous) => ({ ...previous, [key]: value }))
    },
    [],
  )

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES })
  }, [])

  const value = useMemo(
    () => ({ preferences, setPreference, resetPreferences }),
    [preferences, setPreference, resetPreferences],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext)
  if (!context) {
    throw new Error('usePreferences must be used within a PreferencesProvider')
  }
  return context
}
