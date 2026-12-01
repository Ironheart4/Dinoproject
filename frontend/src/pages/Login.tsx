// Login.tsx — Authentication page for signing in and registering
// Notes:
// - Uses Supabase via `useAuth()` for sign-in/register flows
// - On successful login, redirects to home and session is managed globally by AuthProvider
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { PRIVACY_POLICY_VERSION } from '../lib/privacy'
import { Dna, UserPlus, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react'

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const auth = useAuth()
  const nav = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)
    
    try {
      if (mode === 'login') {
        const result = await auth.login(form.email, form.password)
        if (result.success) {
          nav('/')
        } else {
          setError(result.error || 'Invalid email/password')
        }
      } else {
        // Validate password match for registration
        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match')
          setLoading(false)
          return
        }
        if (form.password.length < 6) {
          setError('Password must be at least 6 characters')
          setLoading(false)
          return
        }
        if (!privacyAcknowledged) {
          setError('Please confirm that you have read the Privacy Policy and Terms before creating an account.')
          setLoading(false)
          return
        }

        const result = await auth.register(form.name, form.email, form.password, {
          privacyAcknowledged: true,
          marketingConsent,
          privacyNoticeVersion: PRIVACY_POLICY_VERSION,
        })
        if (result.success) {
          setSuccess(result.message || 'Registration successful!')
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
          setError(result.error || 'Registration failed')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4">
      <div className="bg-gray-800 rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 md:p-8">
        <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-white text-center flex items-center justify-center gap-2">
          {mode === 'login' ? <><Dna className="text-green-400 w-5 h-5 sm:w-6 sm:h-6" /> Welcome Back!</> : <><UserPlus className="text-green-400 w-5 h-5 sm:w-6 sm:h-6" /> Create Account</>}
        </h2>
        <form onSubmit={submit} className="space-y-3 sm:space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
              <input 
                className="w-full border border-gray-600 rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
                placeholder="Enter your name"
                value={form.name} 
                onChange={e => setForm({ ...form, name: e.target.value })} 
                disabled={loading}
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
            <input 
              type="email" 
              className="w-full border border-gray-600 rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
              placeholder="Enter your email"
              value={form.email} 
              onChange={e => setForm({ ...form, email: e.target.value })} 
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? 'text' : 'password'} 
                className="w-full border border-gray-600 rounded-lg p-3 pr-12 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition" 
                placeholder="Enter your password"
                value={form.password} 
                onChange={e => setForm({ ...form, password: e.target.value })} 
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 transition"
                title={showPassword ? 'Hide passwords' : 'Show passwords'}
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
                  Forgot password?
                </Link>
              </div>
            )}
          </div>
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Confirm Password</label>
              <input 
                type={showPassword ? 'text' : 'password'} 
                className={`w-full border rounded-lg p-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition ${
                  form.confirmPassword && form.password !== form.confirmPassword 
                    ? 'border-red-500' 
                    : form.confirmPassword && form.password === form.confirmPassword 
                    ? 'border-green-500' 
                    : 'border-gray-600'
                }`}
                placeholder="Confirm your password"
                value={form.confirmPassword} 
                onChange={e => setForm({ ...form, confirmPassword: e.target.value })} 
                disabled={loading}
              />
              {form.confirmPassword && form.password !== form.confirmPassword && (
                <p className="text-red-400 text-xs mt-1">Passwords do not match</p>
              )}
              {form.confirmPassword && form.password === form.confirmPassword && (
                <p className="text-green-400 text-xs mt-1">Passwords match ✓</p>
              )}
            </div>
          )}
          {mode === 'register' && (
            <div className="rounded-lg border border-gray-600 bg-gray-700/40 p-3 space-y-3">
              <p className="text-xs text-gray-300">
                <strong className="text-gray-200">Required to create an account:</strong> display
                name, email address and password. If you do not provide them, we cannot create or
                authenticate your account.
              </p>
              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyAcknowledged}
                    onChange={(event) => setPrivacyAcknowledged(event.target.checked)}
                    disabled={loading}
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
                    . I understand how my information is used. <span className="text-gray-400">(required)</span>
                  </span>
                </label>
              </div>
              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(event) => setMarketingConsent(event.target.checked)}
                    disabled={loading}
                    className="mt-1 h-4 w-4 rounded border-gray-500"
                  />
                  <span className="text-sm text-gray-300">
                    Send me occasional DinoProject news and updates by email.{' '}
                    <span className="text-gray-400">(optional — unticked by default; you can withdraw at any time)</span>
                  </span>
                </label>
              </div>
              <p className="text-xs text-gray-500">
                Privacy notice version {PRIVACY_POLICY_VERSION}. Your acknowledgement and optional
                marketing choice are recorded so we can show what you agreed to. Marketing consent
                is separate from account emails and is never required.
              </p>
            </div>
          )}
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
              disabled={loading}
            >
              {loading ? (
                <><Loader2 size={20} className="animate-spin" /> {mode === 'login' ? 'Signing In...' : 'Creating Account...'}</>
              ) : (
                mode === 'login' ? 'Sign In' : 'Create Account'
              )}
            </button>
          </div>
        </form>
        <p className="mt-6 text-sm text-center text-gray-400">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button 
            className="text-primary hover:text-green-400 font-semibold underline" 
            onClick={() => { 
              setMode(mode === 'login' ? 'register' : 'login')
              setError(null)
              setSuccess(null)
              setPrivacyAcknowledged(false)
              setMarketingConsent(false)
              setForm({ name: '', email: form.email, password: '', confirmPassword: '' })
            }}
            disabled={loading}
          >
            {mode === 'login' ? 'Register' : 'Login'}
          </button>
        </p>
      </div>
    </div>
  )
}
