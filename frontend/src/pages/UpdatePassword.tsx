// UpdatePassword.tsx — Page to set a new password after recovery
import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { supabase } from '../lib/supabase'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { Lock, Eye, EyeOff, Loader2, CheckCircle, ShieldCheck, AlertCircle } from 'lucide-react'

export default function UpdatePassword() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.pageTitleUpdate'), ' — DinoProject')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isRecoverySession, setIsRecoverySession] = useState(false)
  const [initializing, setInitializing] = useState(true)
  
  const nav = useNavigate()
  const location = useLocation()

  useEffect(() => {
    // Check if we have a session. When the user clicks the reset link, 
    // Supabase Auth establishes a session.
    async function checkSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        
        // In Supabase, a password recovery link establishes a session.
        // We can also check for recovery tokens in the URL if needed, 
        // but getSession() usually handles it.
        if (session) {
          setIsRecoverySession(true)
        } else {
          // No session found. This could happen if the link is expired or invalid.
          // We can check if there's an error in the URL (Supabase appends it)
          const params = new URLSearchParams(location.hash.replace('#', '?'))
          const errorMsg = params.get('error_description')
          if (errorMsg) {
            setError(errorMsg)
          } else {
            setError(t('auth.noRecoverySession'))
          }
        }
      } catch (err) {
        console.error('Error checking recovery session:', err)
        setError(t('auth.verifyRecoveryFailed'))
      } finally {
        setInitializing(false)
      }
    }

    checkSession()
    
    // Also listen for the recovery event as a fallback
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoverySession(true)
        setInitializing(false)
      }
      if (session) {
        setIsRecoverySession(true)
        setInitializing(false)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location])

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'))
      return
    }
    if (password.length < 6) {
      setError(t('auth.passwordMin'))
      return
    }

    setError(null)
    setLoading(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password
      })

      if (updateError) {
        setError(updateError.message)
      } else {
        setSuccess(true)
        // Redirect to login after a short delay
        setTimeout(() => {
          nav('/login')
        }, 3000)
      }
    } catch (err: any) {
      console.error('Unexpected error updating password:', err)
      setError(t('auth.unexpectedError'))
    } finally {
      setLoading(false)
    }
  }

  if (initializing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
        <p className="text-gray-400">{t('auth.verifyingRecovery')}</p>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="bg-gray-800 rounded-2xl shadow-xl p-6 sm:p-8 border border-gray-700">
        <div className="flex justify-center mb-6">
          <div className="bg-green-500/10 p-3 rounded-full">
            <ShieldCheck className="text-green-400 w-8 h-8" />
          </div>
        </div>

        <h2 className="text-2xl font-bold mb-2 text-white text-center">{t('auth.setNewPasswordTitle')}</h2>
        <p className="text-gray-400 text-center mb-8 text-sm">
          {t('auth.setNewPasswordSubtitle')}
        </p>

        {success ? (
          <div className="space-y-6 text-center">
            <div className="bg-green-900/30 border border-green-500/30 rounded-xl p-6 flex flex-col items-center gap-3">
              <div className="bg-green-500 rounded-full p-2">
                <CheckCircle className="text-white w-6 h-6" />
              </div>
              <h3 className="text-green-400 font-bold text-lg">{t('auth.passwordUpdatedTitle')}</h3>
              <p className="text-green-300/80 text-sm">
                {t('auth.passwordUpdatedMessage')}
              </p>
            </div>
            <p className="text-gray-400 text-sm">
              {t('auth.redirectingToLogin')}
            </p>
            <button 
              onClick={() => nav('/login')}
              className="w-full px-4 py-3 bg-primary hover:bg-green-600 text-white font-semibold rounded-lg transition"
            >
              {t('auth.signInNow')}
            </button>
          </div>
        ) : !isRecoverySession && error ? (
          <div className="space-y-6">
            <div className="bg-red-900/30 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="text-red-400 w-5 h-5 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-red-400 font-semibold text-sm">{t('auth.invalidLinkTitle')}</h3>
                <p className="text-red-300/80 text-xs mt-1 leading-relaxed">
                  {error}
                </p>
              </div>
            </div>
            <button 
              onClick={() => nav('/forgot-password')}
              className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition"
            >
              {t('auth.requestNewLink')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2">
                <Lock size={16} className="text-gray-400" /> {t('auth.newPasswordLabel')}
              </label>
              <div className="relative">
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  required
                  autoComplete="new-password"
                  className="w-full border border-gray-600 rounded-lg p-3 pr-12 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
                  placeholder={t('auth.newPasswordPlaceholder')}
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? t('auth.hidePasswords') : t('auth.showPasswords')}
                  aria-label={showPassword ? t('auth.hidePasswords') : t('auth.showPasswords')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 transition"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <p className="text-[10px] text-gray-500 mt-1">{t('auth.newPasswordHint')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2">
                <Lock size={16} className="text-gray-400" /> {t('auth.confirmNewPasswordLabel')}
              </label>
              <input 
                type={showPassword ? 'text' : 'password'} 
                required
                autoComplete="new-password"
                className={`w-full border rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition ${
                  confirmPassword && password !== confirmPassword 
                    ? 'border-red-500' 
                    : confirmPassword && password === confirmPassword 
                    ? 'border-green-500' 
                    : 'border-gray-600'
                }`}
                placeholder={t('auth.confirmNewPasswordPlaceholder')}
                value={confirmPassword} 
                onChange={e => setConfirmPassword(e.target.value)} 
                disabled={loading}
              />
              {confirmPassword && password !== confirmPassword && (
                <p className="text-red-400 text-xs mt-1">{t('auth.passwordsDoNotMatch')}</p>
              )}
            </div>

            {error && (
              <div className="text-red-400 text-sm bg-red-900/30 border border-red-500/30 p-3 rounded-lg">
                {error}
              </div>
            )}

            <button 
              className="w-full px-4 py-3 bg-primary hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2 shadow-lg shadow-green-900/20" 
              type="submit"
              disabled={loading || !password || password !== confirmPassword}
            >
              {loading ? (
                <><Loader2 size={20} className="animate-spin" /> {t('auth.updatingPassword')}</>
              ) : (
                t('auth.updatePassword')
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
