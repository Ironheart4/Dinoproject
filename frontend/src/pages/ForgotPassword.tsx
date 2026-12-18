// ForgotPassword.tsx — Page to request a password reset email
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { supabase } from '../lib/supabase'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import CaptchaChallenge from '../components/CaptchaChallenge'
import { KeyRound, Mail, Loader2, CheckCircle, ArrowLeft } from 'lucide-react'

export default function ForgotPassword() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.pageTitleForgot'), ' — DinoProject')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email) return

    setError(null)
    if (!captchaToken) {
      setError(t('auth.captchaRequired'))
      return
    }

    const token = captchaToken
    setLoading(true)

    try {
      // Security: Always show success message to prevent account enumeration
      // Supabase's resetPasswordForEmail returns { data, error }
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/update-password`,
        captchaToken: token,
      })
      
      if (resetError) {
        // We log the real error but don't show specific sensitive errors to the user
        console.error('Reset password error:', resetError.message)
        if (
          resetError.code === 'captcha_failed' ||
          resetError.message.toLowerCase().includes('captcha')
        ) {
          setError(t('auth.captchaFailed'))
        } else if (resetError.message.includes('rate limit')) {
          setError(t('auth.rateLimit'))
        } else {
          // General success message for security
          setSuccess(true)
        }
      } else {
        setSuccess(true)
      }
    } catch (err: any) {
      console.error('Unexpected error during password reset:', err)
      setError(t('auth.unexpectedError'))
    } finally {
      setLoading(false)
      setCaptchaToken(null)
      setCaptchaResetKey((key) => key + 1)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="bg-gray-800 rounded-2xl shadow-xl p-6 sm:p-8">
        <div className="flex justify-center mb-6">
          <div className="bg-green-500/10 p-3 rounded-full">
            <KeyRound className="text-green-400 w-8 h-8" />
          </div>
        </div>
        
        <h2 className="text-2xl font-bold mb-2 text-white text-center">{t('auth.forgotPasswordTitle')}</h2>
        <p className="text-gray-400 text-center mb-8 text-sm">
          {t('auth.forgotPasswordSubtitle')}
        </p>

        {success ? (
          <div className="space-y-6">
            <div className="bg-green-900/30 border border-green-500/30 rounded-xl p-4 flex items-start gap-3">
              <CheckCircle className="text-green-400 w-5 h-5 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-green-400 font-semibold text-sm">{t('auth.resetSentTitle')}</h3>
                <p className="text-green-300/80 text-xs mt-1 leading-relaxed">
                  {t('auth.resetSentPrefix')}{' '}
                  <span className="font-medium text-green-200">{email}</span>
                  {t('auth.resetSentSuffix')}
                </p>
              </div>
            </div>
            
            <p className="text-gray-400 text-xs text-center">
              {t('auth.resetNoEmail')}
            </p>
            
            <Link 
              to="/login" 
              className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
            >
              <ArrowLeft size={18} /> {t('auth.backToLogin')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2">
                <Mail size={16} className="text-gray-400" /> {t('auth.emailAddress')}
              </label>
              <input 
                type="email" 
                required
                className="w-full border border-gray-600 rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
                placeholder="you@example.com"
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                disabled={loading}
              />
            </div>

            <CaptchaChallenge
              action="password_reset"
              token={captchaToken}
              resetKey={captchaResetKey}
              onTokenChange={setCaptchaToken}
            />

            {error && (
              <div className="text-red-400 text-sm bg-red-900/30 border border-red-500/30 p-3 rounded-lg">
                {error}
              </div>
            )}

            <button 
              className="w-full px-4 py-3 bg-primary hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2 shadow-lg shadow-green-900/20" 
              type="submit"
              disabled={loading || !email || !captchaToken}
            >
              {loading ? (
                <><Loader2 size={20} className="animate-spin" /> {t('auth.sendingLink')}</>
              ) : (
                t('auth.sendResetLink')
              )}
            </button>

            <Link 
              to="/login" 
              className="block text-center text-sm text-primary hover:text-green-400 font-medium transition"
            >
              {t('auth.rememberedPassword')}
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}
