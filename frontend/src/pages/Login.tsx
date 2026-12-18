// Login.tsx — Authentication page for signing in and registering
// Notes:
// - Uses Supabase via `useAuth()` for sign-in/register flows
// - On successful login, redirects to home and session is managed globally by AuthProvider
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth, type OAuthProvider } from '../lib/auth'
import { PRIVACY_POLICY_VERSION } from '../lib/privacy'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import CaptchaChallenge from '../components/CaptchaChallenge'
import { Dna, UserPlus, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react'
import { FaFacebook } from 'react-icons/fa'
import { FcGoogle } from 'react-icons/fc'
import type { IconType } from 'react-icons'

const SOCIAL_PROVIDERS: Array<{
  id: OAuthProvider
  label: string
  Icon: IconType
  iconClassName: string
}> = [
  { id: 'google', label: 'Google', Icon: FcGoogle, iconClassName: '' },
  { id: 'facebook', label: 'Facebook', Icon: FaFacebook, iconClassName: 'text-[#1877F2]' },
]

export default function Login() {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  useDocumentTitle(t(mode === 'login' ? 'nav.login' : 'nav.register'), ' — DinoProject')
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState<OAuthProvider | null>(null)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaResetKey, setCaptchaResetKey] = useState(0)
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const auth = useAuth()
  const nav = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (mode === 'register') {
      if (form.password !== form.confirmPassword) {
        setError(t('auth.passwordsDoNotMatch'))
        return
      }
      if (form.password.length < 6) {
        setError(t('auth.passwordMin'))
        return
      }
      if (!privacyAcknowledged) {
        setError(t('auth.privacyRequired'))
        return
      }
    }

    if (!captchaToken) {
      setError(t('auth.captchaRequired'))
      return
    }

    const token = captchaToken
    setLoading(true)

    try {
      if (mode === 'login') {
        const result = await auth.login(form.email, form.password, token)
        if (result.success) {
          nav('/')
        } else {
          setError(
            result.error?.toLowerCase().includes('captcha')
              ? t('auth.captchaFailed')
              : result.error || t('auth.invalidCredentials'),
          )
        }
      } else {
        const result = await auth.register(form.name, form.email, form.password, token, {
          privacyAcknowledged: true,
          marketingConsent,
          privacyNoticeVersion: PRIVACY_POLICY_VERSION,
        })
        if (result.success) {
          setSuccess(result.message || t('auth.registrationSuccess'))
          if (result.message?.includes('verify')) {
            // Email verification required
            setForm({ name: '', email: '', password: '', confirmPassword: '' })
          } else {
            setMode('login')
            setForm({ name: '', email: form.email, password: '', confirmPassword: '' })
          }
          setPrivacyAcknowledged(false)
          setMarketingConsent(false)
        } else {
          setError(
            result.error?.toLowerCase().includes('captcha')
              ? t('auth.captchaFailed')
              : result.error || t('auth.registrationFailed'),
          )
        }
      }
    } finally {
      setLoading(false)
      setCaptchaToken(null)
      setCaptchaResetKey((key) => key + 1)
    }
  }

  async function socialLogin(provider: OAuthProvider) {
    setError(null)
    setSuccess(null)
    setSocialLoading(provider)
    try {
      const result = await auth.loginWithProvider(provider)
      if (!result.success) {
        setError(result.error || t('auth.socialStartFailed'))
        setSocialLoading(null)
      }
      // On success the browser is redirected to the provider. Keep the button
      // busy so the form cannot be submitted twice during the redirect.
    } catch {
      setError(t('auth.socialStartFailed'))
      setSocialLoading(null)
    }
  }

  const busy = loading || socialLoading !== null

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4">
      <div className="bg-gray-800 rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 md:p-8">
        <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-white text-center flex items-center justify-center gap-2">
          {mode === 'login' ? <><Dna className="text-green-400 w-5 h-5 sm:w-6 sm:h-6" /> {t('auth.loginTitle')}</> : <><UserPlus className="text-green-400 w-5 h-5 sm:w-6 sm:h-6" /> {t('auth.registerTitle')}</>}
        </h2>
        <form onSubmit={submit} className="space-y-3 sm:space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.nameLabel')}</label>
              <input 
                className="w-full border border-gray-600 rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
                placeholder={t('auth.namePlaceholder')}
                value={form.name} 
                onChange={e => setForm({ ...form, name: e.target.value })} 
                disabled={busy}
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.emailLabel')}</label>
            <input 
              type="email" 
              className="w-full border border-gray-600 rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
              placeholder={t('auth.emailPlaceholder')}
              value={form.email} 
              onChange={e => setForm({ ...form, email: e.target.value })} 
              disabled={busy}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.passwordLabel')}</label>
            <div className="relative">
              <input 
                type={showPassword ? 'text' : 'password'} 
                className="w-full border border-gray-600 rounded-lg p-3 pr-12 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
                placeholder={t('auth.passwordPlaceholder')}
                value={form.password} 
                onChange={e => setForm({ ...form, password: e.target.value })} 
                disabled={busy}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 transition"
                title={showPassword ? t('auth.hidePasswords') : t('auth.showPasswords')}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {mode === 'login' && (
              <div className="flex justify-end mt-1">
                <Link 
                  to="/forgot-password" 
                  className="text-xs text-primary hover:text-green-400 transition"
                >
                  {t('auth.forgotPassword')}
                </Link>
              </div>
            )}
          </div>
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.confirmPasswordLabel')}</label>
              <input 
                type={showPassword ? 'text' : 'password'} 
                className={`w-full border rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition ${
                  form.confirmPassword && form.password !== form.confirmPassword 
                    ? 'border-red-500' 
                    : form.confirmPassword && form.password === form.confirmPassword 
                    ? 'border-green-500' 
                    : 'border-gray-600'
                }`}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                value={form.confirmPassword} 
                onChange={e => setForm({ ...form, confirmPassword: e.target.value })} 
                disabled={busy}
              />
              {form.confirmPassword && form.password !== form.confirmPassword && (
                <p className="text-red-400 text-xs mt-1">{t('auth.passwordsDoNotMatch')}</p>
              )}
              {form.confirmPassword && form.password === form.confirmPassword && (
                <p className="text-green-400 text-xs mt-1">{t('auth.passwordsMatch')}</p>
              )}
            </div>
          )}
          {mode === 'register' && (
            <div className="rounded-lg border border-gray-600 bg-gray-700/40 p-3 space-y-3">
              <p className="text-xs text-gray-300">
                {t('auth.dataNotice')}
              </p>
              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyAcknowledged}
                    onChange={(event) => setPrivacyAcknowledged(event.target.checked)}
                    disabled={busy}
                    required
                    className="mt-1 h-4 w-4 rounded border-gray-500"
                  />
                  <span className="text-sm text-gray-300">
                    {t('auth.privacyAckPrefix')}{' '}
                    <Link
                      to="/privacy"
                      target="_blank"
                      className="text-green-400 underline hover:text-green-300"
                    >
                      {t('nav.privacyPolicy')}
                    </Link>{' '}
                    {t('auth.privacyAckAnd')}{' '}
                    <Link
                      to="/terms"
                      target="_blank"
                      className="text-green-400 underline hover:text-green-300"
                    >
                      {t('auth.termsAndConditions')}
                    </Link>
                    {t('auth.privacyAckSuffix')}{' '}
                    <span className="text-gray-400">{t('auth.required')}</span>
                  </span>
                </label>
              </div>
              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(event) => setMarketingConsent(event.target.checked)}
                    disabled={busy}
                    className="mt-1 h-4 w-4 rounded border-gray-500"
                  />
                  <span className="text-sm text-gray-300">
                    {t('auth.marketingConsent')}{' '}
                    <span className="text-gray-400">{t('auth.marketingOptional')}</span>
                  </span>
                </label>
              </div>
              <p className="text-xs text-gray-500">
                {t('auth.privacyNoticeVersion', { version: PRIVACY_POLICY_VERSION })}
              </p>
            </div>
          )}
          <CaptchaChallenge
            action={mode === 'login' ? 'login' : 'signup'}
            token={captchaToken}
            resetKey={captchaResetKey}
            onTokenChange={setCaptchaToken}
          />
          {error && <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg">{error}</div>}
          {success && (
            <div className="text-green-400 text-sm bg-green-900/30 p-3 rounded-lg flex items-center gap-2">
              <CheckCircle size={18} /> {success}
            </div>
          )}
          <div>
            <button 
              className="w-full px-4 py-3 bg-primary hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2" 
              type="submit"
              disabled={busy || !captchaToken}
            >
              {loading ? (
                <><Loader2 size={20} className="animate-spin" /> {mode === 'login' ? t('auth.signingIn') : t('auth.creatingAccount')}</>
              ) : (
                mode === 'login' ? t('auth.signIn') : t('auth.createAccount')
              )}
            </button>
          </div>
        </form>

        <div className="mt-5 sm:mt-6">
          <div className="flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-gray-700" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-gray-500">
              {t('auth.continueWithLabel')}
            </span>
            <div className="h-px flex-1 bg-gray-700" />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SOCIAL_PROVIDERS.map(({ id, label, Icon, iconClassName }) => (
              <button
                key={id}
                type="button"
                onClick={() => void socialLogin(id)}
                disabled={busy}
                aria-label={t('auth.continueWith', { provider: label })}
                title={t('auth.continueWith', { provider: label })}
                className="flex items-center justify-center gap-2 rounded-lg border border-gray-600 bg-gray-700/60 px-3 py-2.5 text-sm font-medium text-gray-200 transition hover:border-gray-500 hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {socialLoading === id ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Icon size={18} className={iconClassName} aria-hidden="true" />
                )}
                <span>{label}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-[11px] leading-relaxed text-gray-500">
            {t('auth.socialTermsPrefix')}{' '}
            <Link to="/terms" className="text-green-400 hover:underline">
              {t('nav.terms')}
            </Link>{' '}
            {t('auth.socialTermsAnd')}{' '}
            <Link to="/privacy" className="text-green-400 hover:underline">
              {t('nav.privacyPolicy')}
            </Link>
            . {t('auth.socialNote')}
          </p>
        </div>

        <p className="mt-6 text-sm text-center text-gray-400">
          {mode === 'login' ? t('auth.noAccount') : t('auth.alreadyHaveAccount')}{' '}
          <button 
            className="text-primary hover:text-green-400 font-semibold underline" 
            onClick={() => { 
              setMode(mode === 'login' ? 'register' : 'login')
              setError(null)
              setSuccess(null)
              setCaptchaToken(null)
              setCaptchaResetKey((key) => key + 1)
              setPrivacyAcknowledged(false)
              setMarketingConsent(false)
              setForm({ name: '', email: form.email, password: '', confirmPassword: '' })
            }}
            disabled={busy}
          >
            {mode === 'login' ? t('nav.register') : t('nav.login')}
          </button>
        </p>
      </div>
    </div>
  )
}
