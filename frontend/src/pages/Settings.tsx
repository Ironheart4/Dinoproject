// Settings.tsx — Preferences, privacy, data and account settings
// Only settings with real behavior are shown here: preferences persisted by
// PreferencesProvider, privacy/data links and self-service account deletion.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../lib/auth'
import { deleteMyAccount } from '../lib/api'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { usePreferences } from '../lib/PreferencesProvider'
import {
  QUIZ_LENGTHS,
  SUPPORTED_LANGUAGES,
  type Language,
  type QuizLength,
} from '../lib/preferences'
import {
  Settings as SettingsIcon, Check, ShieldCheck, ChevronRight,
  AlertTriangle, Loader2, Trash2, X, Languages, Type, ListChecks,
  Bot, Ruler, RotateCcw
} from 'lucide-react'

function deleteErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback
  try {
    const parsed = JSON.parse(error.message) as { error?: string }
    if (parsed.error) return parsed.error
  } catch {
    // Not JSON: use the raw message.
  }
  return error.message || fallback
}

export default function Settings() {
  const { t } = useTranslation()
  useDocumentTitle(t('settings.title'), ' — DinoProject')
  const { token, user, logout } = useAuth()
  const { preferences, setPreference, resetPreferences, languageSyncStatus } = usePreferences()
  const navigate = useNavigate()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const closeDeleteDialog = () => {
    if (deleting) return
    setDeleteOpen(false)
    setDeleteConfirmText('')
    setDeleteAcknowledged(false)
    setDeleteError(null)
  }

  const openDeleteDialog = () => {
    setDeleteConfirmText('')
    setDeleteAcknowledged(false)
    setDeleteError(null)
    setDeleteOpen(true)
  }

  useEffect(() => {
    if (!deleteOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) closeDeleteDialog()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleteOpen, deleting])

  const handleDeleteAccount = async () => {
    if (!token || deleteConfirmText !== 'DELETE' || !deleteAcknowledged || deleting) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteMyAccount(token)
      setDeleteOpen(false)
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setDeleteError(deleteErrorMessage(error, t('settings.deleteErrorDefault')))
    } finally {
      setDeleting(false)
    }
  }

  const smallOptionClass = (active: boolean) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition ${
      active
        ? 'bg-green-600 text-white'
        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
    }`
  const languageSyncMessage = {
    saving: 'settings.languageSavingAccount',
    saved: 'settings.languageSavedAccount',
    error: 'settings.languageSaveFailed',
  } as const

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl lg:text-4xl font-bold font-display text-white flex items-center gap-3">
          <SettingsIcon size={32} className="text-green-400" />
          {t('settings.title')}
        </h1>
        <p className="text-gray-400">{t('settings.subtitle')}</p>
      </div>

      {/* ===== PREFERENCES ===== */}
      <section className="bg-gray-800/50 rounded-xl p-6 border border-gray-700 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xl font-bold text-white">
            <ListChecks size={24} className="text-green-400" />
            <h2>{t('settings.preferencesTitle')}</h2>
          </div>
          <p className="text-sm text-gray-400">{t('settings.preferencesIntro')}</p>
        </div>

        {/* Language */}
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,240px)] sm:items-center">
          <div>
            <label htmlFor="pref-language" className="flex items-center gap-2 text-sm font-semibold text-white">
              <Languages size={18} className="text-green-400" />
              {t('settings.language')}
            </label>
            <p id="pref-language-hint" className="mt-1 text-xs text-gray-400">
              {t('settings.languageHint')}
            </p>
            <p className="mt-1 text-xs text-amber-300">
              <span id="pref-language-coverage">{t('settings.languageCoverage')}</span>
            </p>
          </div>
          <select
            id="pref-language"
            aria-describedby="pref-language-hint pref-language-coverage"
            value={preferences.language}
            onChange={(event) => setPreference('language', event.target.value as Language)}
            className="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-sm text-white focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          >
            {SUPPORTED_LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {t(language.labelKey)}
              </option>
            ))}
          </select>
        </div>

        {/* Text size */}
        <div className="grid gap-3 border-t border-gray-700/70 pt-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,240px)] sm:items-center">
          <div>
            <span id="pref-text-size-label" className="flex items-center gap-2 text-sm font-semibold text-white">
              <Type size={18} className="text-green-400" />
              {t('settings.textSize')}
            </span>
            <p className="mt-1 text-xs text-gray-400">{t('settings.textSizeHint')}</p>
          </div>
          <div role="group" aria-labelledby="pref-text-size-label" className="flex gap-2">
            {(['default', 'large'] as const).map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={preferences.textSize === size}
                onClick={() => setPreference('textSize', size)}
                className={`${smallOptionClass(preferences.textSize === size)} flex-1`}
              >
                {size === 'default' ? t('settings.textSizeDefault') : t('settings.textSizeLarge')}
              </button>
            ))}
          </div>
        </div>

        {/* Default quiz length */}
        <div className="grid gap-3 border-t border-gray-700/70 pt-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,240px)] sm:items-center">
          <div>
            <label htmlFor="pref-quiz-length" className="text-sm font-semibold text-white">
              {t('settings.defaultQuizLength')}
            </label>
            <p id="pref-quiz-length-hint" className="mt-1 text-xs text-gray-400">
              {t('settings.defaultQuizLengthHint')}
            </p>
          </div>
          <select
            id="pref-quiz-length"
            aria-describedby="pref-quiz-length-hint"
            value={preferences.defaultQuizLength}
            onChange={(event) =>
              setPreference('defaultQuizLength', Number(event.target.value) as QuizLength)
            }
            className="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-sm text-white focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          >
            {QUIZ_LENGTHS.map((count) => (
              <option key={count} value={count}>
                {t('settings.questionsCount', { count })}
              </option>
            ))}
          </select>
        </div>

        {/* DinoBot visibility */}
        <div className="flex items-center justify-between gap-4 border-t border-gray-700/70 pt-5">
          <div>
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <Bot size={18} className="text-green-400" />
              {t('settings.showDinoBot')}
            </span>
            <p className="mt-1 text-xs text-gray-400">{t('settings.showDinoBotHint')}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs text-gray-400">
              {preferences.showDinoBot ? t('settings.on') : t('settings.off')}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.showDinoBot}
              aria-label={t('settings.showDinoBot')}
              onClick={() => setPreference('showDinoBot', !preferences.showDinoBot)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.showDinoBot ? 'bg-green-600' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  preferences.showDinoBot ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Measurement units */}
        <div className="grid gap-3 border-t border-gray-700/70 pt-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,240px)] sm:items-center">
          <div>
            <span id="pref-units-label" className="flex items-center gap-2 text-sm font-semibold text-white">
              <Ruler size={18} className="text-green-400" />
              {t('settings.units')}
            </span>
            <p className="mt-1 text-xs text-gray-400">{t('settings.unitsHint')}</p>
          </div>
          <div role="group" aria-labelledby="pref-units-label" className="flex gap-2">
            {(['metric', 'imperial'] as const).map((units) => (
              <button
                key={units}
                type="button"
                aria-pressed={preferences.units === units}
                onClick={() => setPreference('units', units)}
                className={`${smallOptionClass(preferences.units === units)} flex-1`}
              >
                {units === 'metric' ? t('settings.metric') : t('settings.imperial')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-700/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-gray-400">
            <Check size={16} className="text-green-400" />
            {t('settings.savedLocally')}
          </p>
          {user && languageSyncStatus !== 'idle' && (
            <p
              role={languageSyncStatus === 'error' ? 'alert' : 'status'}
              className={`text-xs ${
                languageSyncStatus === 'error' ? 'text-red-300' : 'text-gray-400'
              }`}
            >
              {t(languageSyncMessage[languageSyncStatus])}
            </p>
          )}
          <button
            type="button"
            onClick={resetPreferences}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-600 px-4 py-2 text-sm font-semibold text-gray-200 transition hover:border-gray-400 hover:bg-gray-700/50"
          >
            <RotateCcw size={16} /> {t('settings.reset')}
          </button>
        </div>
      </section>

      {/* ===== PRIVACY & DATA ===== */}
      <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700 space-y-3">
        <div className="flex items-center gap-2 text-xl font-bold text-white">
          <ShieldCheck size={24} className="text-green-400" />
          <h2>{t('settings.privacyDataTitle')}</h2>
        </div>
        <p className="text-sm text-gray-400">{t('settings.privacyDataDesc')}</p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/privacy-dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-semibold rounded-lg transition"
          >
            {t('settings.openPrivacyDashboard')} <ChevronRight size={16} />
          </Link>
          <Link to="/privacy" className="text-sm text-green-400 hover:underline">
            {t('nav.privacyPolicy')}
          </Link>
          <Link to="/terms" className="text-sm text-green-400 hover:underline">
            {t('nav.terms')}
          </Link>
          <Link to="/paia" className="text-sm text-green-400 hover:underline">
            {t('nav.paiaManual')}
          </Link>
        </div>
      </div>

      {/* ===== ACCOUNT DANGER ZONE ===== */}
      {token && user && (
        <div className="bg-red-950/30 rounded-xl p-6 border border-red-800/70 space-y-3">
          <div className="flex items-center gap-2 text-xl font-bold text-white">
            <AlertTriangle size={24} className="text-red-400" />
            <h2>{t('settings.deleteAccount')}</h2>
          </div>
          <p className="text-sm text-gray-300">{t('settings.deleteAccountDesc')}</p>
          <button
            type="button"
            onClick={openDeleteDialog}
            className="inline-flex items-center gap-2 rounded-lg border border-red-700 bg-red-900/40 px-4 py-2 text-sm font-semibold text-red-200 transition hover:border-red-500 hover:bg-red-800/60"
          >
            <Trash2 size={16} /> {t('settings.deleteAccount')}
          </button>

          {deleteOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-account-title"
            >
              <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-red-800/70 bg-gray-900 p-5 shadow-2xl sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <h2 id="delete-account-title" className="text-xl font-bold text-white flex items-center gap-2">
                    <AlertTriangle size={22} className="text-red-400" />
                    {t('settings.deleteDialogTitle')}
                  </h2>
                  <button
                    type="button"
                    onClick={closeDeleteDialog}
                    disabled={deleting}
                    aria-label={t('settings.closeDialog')}
                    className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-800 hover:text-white disabled:opacity-50"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="mt-4 space-y-3 text-sm text-gray-300">
                  <p>{t('settings.deleteIntro')}</p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>{t('settings.deleteItem1')}</li>
                    <li>{t('settings.deleteItem2')}</li>
                    <li>{t('settings.deleteItem3')}</li>
                    <li>{t('settings.deleteItem4')}</li>
                    <li>{t('settings.deleteItem5')}</li>
                  </ul>
                  <p>{t('settings.retentionNote')}</p>
                  <p className="rounded-lg border border-amber-700/60 bg-amber-900/20 p-3 text-amber-100">
                    {t('settings.subscriptionWarning')}
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <label htmlFor="delete-account-confirm" className="block text-sm font-medium text-gray-300 mb-1">
                      {t('settings.confirmPrefix')}{' '}
                      <strong className="text-white">DELETE</strong>{' '}
                      {t('settings.confirmSuffix')}
                    </label>
                    <input
                      id="delete-account-confirm"
                      type="text"
                      value={deleteConfirmText}
                      onChange={(event) => setDeleteConfirmText(event.target.value)}
                      disabled={deleting}
                      autoComplete="off"
                      className="w-full rounded-lg border border-gray-600 bg-gray-800 p-3 text-white focus:border-red-400 focus:outline-none disabled:opacity-60"
                    />
                  </div>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deleteAcknowledged}
                      onChange={(event) => setDeleteAcknowledged(event.target.checked)}
                      disabled={deleting}
                      className="mt-1 h-4 w-4 rounded border-gray-500"
                    />
                    <span className="text-sm text-gray-300">
                      {t('settings.acknowledge')}
                    </span>
                  </label>
                  {deleteError && (
                    <p role="alert" className="rounded-lg border border-red-700 bg-red-900/30 p-3 text-sm text-red-200">
                      {deleteError}
                    </p>
                  )}
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={closeDeleteDialog}
                      disabled={deleting}
                      className="rounded-lg border border-gray-600 px-4 py-2 text-sm font-semibold text-gray-200 transition hover:border-gray-400 disabled:opacity-60"
                    >
                      {t('settings.cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAccount()}
                      disabled={deleting || deleteConfirmText !== 'DELETE' || !deleteAcknowledged}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-400"
                    >
                      {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                      {deleting ? t('settings.deleting') : t('settings.deletePermanently')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="text-sm text-gray-400 flex items-center gap-2 px-1">
        <Check size={18} className="text-green-400" />
        {t('settings.footer')}
      </div>
    </div>
  )
}
