// AuthCallback.tsx — Landing page for Supabase OAuth redirects
// Notes:
// - Supabase appends the OAuth result to the URL; the shared client consumes it.
// - New provider accounts must acknowledge the privacy notice before entering the app.
// - AuthProvider loads the application profile using the verified Auth UUID.
// - Provider cancellation/errors are shown here instead of silently redirecting.
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CheckCircle2, Dna, Loader2, ShieldCheck } from 'lucide-react'
import { fetchPrivacyConsents, updatePrivacyConsents } from '../lib/api'
import { PRIVACY_POLICY_VERSION } from '../lib/privacy'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { supabase } from '../lib/supabase'

/** Reads the error Supabase/provider may put in the query string or hash fragment. */
function readOAuthError(): string | null {
  if (typeof window === 'undefined') return null

  const search = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const hasError = (params: URLSearchParams) =>
    params.has('error') || params.has('error_code') || params.has('error_description')
  const params = hasError(search) ? search : hash
  const code = params.get('error') || params.get('error_code')
  const description = params.get('error_description')

  if (!code && !description) return null
  if (code === 'access_denied') {
    return 'Sign-in was cancelled. You can try again whenever you are ready.'
  }
  return description || 'We could not complete sign-in with that provider. Please try again.'
}

/** Error bodies from the API are JSON; fall back to a readable message. */
function errorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error) || !error.message) return fallback
  try {
    const parsed = JSON.parse(error.message) as { error?: string }
    if (parsed.error) return parsed.error
  } catch {
    // Not JSON: use the raw message.
  }
  return error.message
}

type Status = 'checking' | 'consent' | 'saving' | 'error'

export default function AuthCallback() {
  useDocumentTitle('Signing in', ' — DinoProject')
  const nav = useNavigate()
  const [oauthError] = useState<string | null>(readOAuthError)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>(oauthError ? 'error' : 'checking')
  const [token, setToken] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Resolve the provider session and check whether consent evidence already
  // exists. Existing provider users go straight through; first-time users see
  // the acknowledgement step below.
  useEffect(() => {
    if (oauthError) return
    let active = true
    setStatus('checking')
    setLoadError(null)

    const checkSession = async () => {
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active) return

      if (sessionError || !data.session) {
        setLoadError(
          sessionError?.message || 'Sign-in was cancelled or the link has expired. Please try again.',
        )
        setStatus('error')
        return
      }

      setToken(data.session.access_token)
      // The session is now stored by supabase-js; remove the one-time OAuth
      // parameters so a refresh does not replay them.
      window.history.replaceState({}, document.title, window.location.pathname)

      try {
        const consents = await fetchPrivacyConsents(data.session.access_token)
        if (!active) return
        if (consents.privacyNoticeAcknowledged.acknowledged) {
          nav('/', { replace: true })
        } else {
          setStatus('consent')
        }
      } catch (error) {
        if (!active) return
        setLoadError(
          errorMessage(
            error,
            'Sign-in succeeded, but your privacy preferences could not be loaded. Please retry.',
          ),
        )
        setStatus('error')
      }
    }

    void checkSession()
    return () => {
      active = false
    }
  }, [attempt, nav, oauthError])

  async function saveConsent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) {
      setLoadError('Your session expired before consent could be saved. Please sign in again.')
      setStatus('error')
      return
    }
    if (!privacyAcknowledged) {
      setFormError('Please confirm that you have read the Privacy Policy and Terms.')
      return
    }

    setStatus('saving')
    setFormError(null)
    try {
      await updatePrivacyConsents(token, marketingConsent, PRIVACY_POLICY_VERSION, true)
      nav('/', { replace: true })
    } catch (error) {
      setFormError(errorMessage(error, 'Your privacy preferences could not be saved. Please retry.'))
      setStatus('consent')
    }
  }

  async function useAnotherAccount() {
    try {
      await supabase.auth.signOut()
    } catch {
      // The local session may already be invalid; return to login either way.
    } finally {
      nav('/login', { replace: true })
    }
  }

  const busy = status === 'checking' || status === 'saving'
  const shownError = oauthError || loadError

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-gray-800 rounded-2xl shadow-xl p-6 sm:p-8 border border-gray-700">
        <div className="text-center">
          <div className="flex justify-center mb-5">
            <div className={`p-3 rounded-full ${shownError ? 'bg-red-500/10' : 'bg-green-500/10'}`}>
              {shownError ? (
                <AlertCircle className="text-red-400 w-8 h-8" />
              ) : status === 'consent' ? (
                <ShieldCheck className="text-green-400 w-8 h-8" />
              ) : (
                <Dna className="text-green-400 w-8 h-8" />
              )}
            </div>
          </div>

          {shownError ? (
            <>
              <h2 className="text-xl sm:text-2xl font-bold mb-2 text-white">Sign-in not completed</h2>
              <p className="text-gray-400 text-sm mb-6">{shownError}</p>
              <div className="space-y-3">
                {!oauthError && (
                  <button
                    type="button"
                    onClick={() => setAttempt((current) => current + 1)}
                    className="w-full px-4 py-3 bg-primary hover:bg-green-600 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                  >
                    <Loader2 size={18} /> Retry
                  </button>
                )}
                <Link
                  to="/login"
                  className={`w-full px-4 py-3 font-semibold rounded-lg transition flex items-center justify-center gap-2 ${
                    oauthError
                      ? 'bg-primary hover:bg-green-600 text-white'
                      : 'bg-gray-700 hover:bg-gray-600 text-gray-200'
                  }`}
                >
                  <ArrowLeft size={18} /> Back to Login
                </Link>
              </div>
            </>
          ) : status === 'consent' || status === 'saving' ? (
            <>
              <h2 className="text-xl sm:text-2xl font-bold mb-2 text-white">One last step</h2>
              <p className="text-gray-400 text-sm mb-6">
                Confirm how DinoProject may use your information, then continue to your account.
              </p>

              <form onSubmit={saveConsent} className="space-y-4 text-left">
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
                    I have read and understood the{' '}
                    <Link
                      to="/privacy"
                      target="_blank"
                      className="text-green-400 underline hover:text-green-300"
                    >
                      Privacy Policy
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="/terms"
                      target="_blank"
                      className="text-green-400 underline hover:text-green-300"
                    >
                      Terms and Conditions
                    </Link>
                    . I understand how my information is used.{' '}
                    <span className="text-gray-400">(required)</span>
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(event) => setMarketingConsent(event.target.checked)}
                    disabled={busy}
                    className="mt-1 h-4 w-4 rounded border-gray-500"
                  />
                  <span className="text-sm text-gray-300">
                    Send me optional dinosaur facts, quizzes and product updates by email. I can
                    unsubscribe at any time.{' '}
                    <span className="text-gray-400">(optional)</span>
                  </span>
                </label>

                {formError && <p className="text-sm text-red-400">{formError}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full px-4 py-3 bg-primary hover:bg-green-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                >
                  {status === 'saving' ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} /> Agree and continue
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void useAnotherAccount()}
                  disabled={busy}
                  className="w-full text-xs text-gray-400 hover:text-gray-200 transition"
                >
                  Use a different account
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-xl sm:text-2xl font-bold mb-2 text-white flex items-center justify-center gap-2">
                <Loader2 size={22} className="animate-spin text-green-400" />
                Completing sign-in
              </h2>
              <p className="text-gray-400 text-sm">
                Connecting your account and loading your DinoProject profile...
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
