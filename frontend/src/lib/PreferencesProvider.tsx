// PreferencesProvider.tsx — React context for working user preferences.
// Applies settings immediately, persists them in localStorage and keeps i18next
// in sync with the selected interface language.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import i18n from './i18n'
import { loadRemoteTranslations } from './remoteTranslations'
import { supabase } from './supabase'
import {
  DEFAULT_PREFERENCES,
  applyPreferencesToDocument,
  isLanguage,
  loadPreferences,
  savePreferences,
  type Preferences,
  type Language,
} from './preferences'

export type LanguageSyncStatus = 'idle' | 'saving' | 'saved' | 'error'

interface PreferencesContextValue {
  preferences: Preferences
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
  resetPreferences: () => void
  languageSyncStatus: LanguageSyncStatus
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() => loadPreferences())
  const [session, setSession] = useState<Session | null>(null)
  const [languageSyncStatus, setLanguageSyncStatus] = useState<LanguageSyncStatus>('idle')
  const languageSaveAttempt = useRef(0)
  const languageRef = useRef(preferences.language)

  useEffect(() => {
    languageRef.current = preferences.language
  }, [preferences.language])

  useEffect(() => {
    applyPreferencesToDocument(preferences)
    savePreferences(preferences)
  }, [preferences])

  useEffect(() => {
    let active = true

    if (i18n.language !== preferences.language) {
      void i18n.changeLanguage(preferences.language)
    }

    void loadRemoteTranslations(preferences.language)
      .catch((error: unknown) => {
        console.warn(
          `Using bundled ${preferences.language} translations because the remote locale could not be loaded:`,
          error,
        )
      })
      .then(() => {
        if (active) {
          void i18n.changeLanguage(preferences.language)
        }
      })

    return () => {
      active = false
    }
  }, [preferences.language])

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    return () => subscription.unsubscribe()
  }, [])

  const syncLanguageToAccount = useCallback(async (language: Language) => {
    const attempt = ++languageSaveAttempt.current
    setLanguageSyncStatus('saving')

    try {
      const {
        data: { session: currentSession },
        error: sessionError,
      } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!currentSession) {
        if (attempt === languageSaveAttempt.current) setLanguageSyncStatus('idle')
        return
      }

      const { error } = await supabase.auth.updateUser({
        data: { preferred_language: language },
      })
      if (error) throw error
      if (attempt === languageSaveAttempt.current) setLanguageSyncStatus('saved')
    } catch (error) {
      console.error('Failed to sync language preference to account:', error)
      if (attempt === languageSaveAttempt.current) setLanguageSyncStatus('error')
    }
  }, [])

  useEffect(() => {
    const userId = session?.user.id
    const accountLanguage = session?.user.user_metadata?.preferred_language

    if (!userId) {
      setLanguageSyncStatus('idle')
      return
    }

    if (isLanguage(accountLanguage)) {
      setPreferences((current) =>
        current.language === accountLanguage
          ? current
          : { ...current, language: accountLanguage },
      )
      setLanguageSyncStatus('saved')
      return
    }

    void syncLanguageToAccount(languageRef.current)
  }, [session?.user.id, session?.user.user_metadata?.preferred_language, syncLanguageToAccount])

  const setPreference = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPreferences((previous) => ({ ...previous, [key]: value }))
      if (key === 'language' && isLanguage(value)) {
        void syncLanguageToAccount(value)
      }
    },
    [syncLanguageToAccount],
  )

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES })
    void syncLanguageToAccount(DEFAULT_PREFERENCES.language)
  }, [syncLanguageToAccount])

  const value = useMemo(
    () => ({ preferences, setPreference, resetPreferences, languageSyncStatus }),
    [preferences, setPreference, resetPreferences, languageSyncStatus],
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
