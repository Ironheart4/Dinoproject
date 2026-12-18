// ============================================================================
// auth.tsx — Authentication Context & Hook for DinoProject
// ============================================================================
// PURPOSE: Manages user authentication state across the entire app.
// Uses React Context to provide auth data to any component that needs it.
//
// KEY CONCEPTS:
// 1. Supabase handles the actual login/register (email/password auth)
// 2. Our backend stores extended user data (name, role, subscription)
// 3. This context combines both to give components full user info
//
// HOW IT WORKS:
// 1. On app load, checks if user has existing Supabase session
// 2. If yes, fetches extended profile from our backend (/api/auth/me)
// 3. Stores combined user data in React state
// 4. Provides login/register/logout functions
//
// USAGE EXAMPLE:
//   function MyComponent() {
//     const { user, isAdmin, login, logout } = useAuth()
//     
//     if (!user) return <p>Please log in</p>
//     return <p>Hello {user.name}! {isAdmin && '(Admin)'}</p>
//   }
//
// IMPORTANT:
// - Admin users can log in to BOTH the main site AND admin panel
// - The role is stored in our database (users.role column)
// - Premium status comes from subscription table
// ============================================================================
import React, { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from './supabase'
import type { Session } from '@supabase/supabase-js'

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/** User data stored in our database (not Supabase auth.users) */
type UserData = {
  id: string       // UUID matching Supabase auth.users.id
  name: string     // Display name
  email: string    // Email address
  role: string     // "user" or "admin" - determines permissions
}

/** Privacy evidence captured at registration. Marketing is optional. */
type RegistrationPrivacy = {
  privacyAcknowledged: boolean
  marketingConsent: boolean
  privacyNoticeVersion: string
}

/** Social providers configured in Supabase Auth. */
export type OAuthProvider = 'google' | 'facebook'

/** Display-name fallback that never assumes a provider supplied a name or email. */
function sessionDisplayName(session: Session): string {
  const metadata = session.user.user_metadata as Record<string, unknown> | undefined
  for (const key of ['name', 'full_name', 'user_name', 'preferred_username']) {
    const value = metadata?.[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return session.user.email?.split('@')[0] || 'User'
}

/** Shape of the auth context - what components can access */
type AuthContextType = {
  isAdmin: boolean    // Quick check: is user an admin?
  isPremium: boolean  // Quick check: does user have premium/subscription?
  token: string | null      // JWT token for API calls
  user: UserData | null     // User profile data
  loading: boolean          // True while checking auth state
  login: (email: string, password: string, captchaToken: string) => Promise<{ success: boolean; error?: string }>
  loginWithProvider: (provider: OAuthProvider) => Promise<{ success: boolean; error?: string }>
  register: (
    name: string,
    email: string,
    password: string,
    captchaToken: string,
    privacy?: RegistrationPrivacy,
  ) => Promise<{ success: boolean; error?: string; message?: string }>
  logout: () => Promise<void>
}

// Create the context with null default (must be used inside AuthProvider)
const AuthContext = createContext<AuthContextType | null>(null)

// ============================================================================
// AUTH PROVIDER COMPONENT
// Wrap your app with this to enable auth throughout
// ============================================================================
export function AuthProvider({ children }: { children: React.ReactNode }) {
  // State for auth data
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<UserData | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isPremium, setIsPremium] = useState(false)
  const [loading, setLoading] = useState(true)  // Start loading until we check session

  // ============================================================================
  // INITIALIZE AUTH ON APP LOAD
  // Check for existing Supabase session when app starts
  // ============================================================================
  useEffect(() => {
    let active = true

    // Get initial session (from localStorage/cookies)
    // React Strict Mode intentionally mounts effects twice in development. The
    // first call can still hold Supabase's Navigator Lock when the second starts,
    // so handle that transient failure instead of leaving an unhandled rejection.
    const initializeSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (active) await handleSession(session)
      } catch {
        // A concurrent tab (or Strict Mode's first effect) may briefly own the
        // auth lock. The auth-state listener remains subscribed and will supply
        // the session once that lock is released.
      } finally {
        if (active) setLoading(false)
      }
    }
    void initializeSession()

    // Listen for auth changes (login, logout, token refresh)
    // This fires when user logs in/out in any tab
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session)
    })

    // Cleanup subscription on unmount
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  // ============================================================================
  // HANDLE SESSION CHANGES
  // Called when user logs in, logs out, or session refreshes
  // ============================================================================
  async function handleSession(session: Session | null) {
    if (session?.access_token && session?.user) {
      // User is logged in - store token
      setToken(session.access_token)
      localStorage.setItem('token', session.access_token)
      
      // Fetch extended profile from our backend (roles, subscription status)
      // This gives us info not stored in Supabase auth.users
      const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
      try {
        const res = await fetch(`${API}/api/auth/me`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        })
        if (res.ok) {
          const userData = await res.json()
          const role = typeof userData.role === 'string' ? userData.role : 'user'
          // Store combined user data. The Auth UUID is authoritative; a blank
          // profile name (possible for provider-first registrations) falls back
          // to safe metadata without changing the stored profile.
          setUser({
            id: session.user.id,
            name: (typeof userData.name === 'string' && userData.name.trim()) || sessionDisplayName(session),
            email: (typeof userData.email === 'string' && userData.email) || session.user.email || '',
            role,
          })
          // Set permission flags
          const isAdminUser = role === 'admin'
          setIsAdmin(isAdminUser)
          // Admins automatically get premium features
          setIsPremium(isAdminUser || userData.subscription?.status === 'active')
        } else {
          // User exists in Supabase but the profile is not available yet.
          // Keep the session usable with safe display defaults until the
          // backend profile lookup succeeds on a later request.
          setUser({
            id: session.user.id,
            name: sessionDisplayName(session),
            email: session.user.email || '',
            role: 'user',
          })
          setIsAdmin(false)
          setIsPremium(false)
        }
      } catch (err) {
        console.error('Failed to fetch user data:', err)
        // Fallback to Auth data on network error. Never overwrite the profile.
        setUser({
          id: session.user.id,
          name: sessionDisplayName(session),
          email: session.user.email || '',
          role: 'user',
        })
        setIsAdmin(false)
        setIsPremium(false)
      }
    } else {
      // No session - user is logged out
      setToken(null)
      localStorage.removeItem('token')
      setUser(null)
      setIsAdmin(false)
      setIsPremium(false)
    }
  }

  // ============================================================================
  // LOGIN FUNCTION
  // Authenticates user with Supabase and triggers session handling
  // ============================================================================
  async function login(
    email: string,
    password: string,
    captchaToken: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Use Supabase auth - they handle password verification
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
        options: { captchaToken },
      })

      if (error) {
        return { success: false, error: error.message }
      }

      if (!data.session) {
        return { success: false, error: 'Login failed' }
      }

      // Session will be handled by onAuthStateChange listener automatically
      return { success: true }
    } catch (err: any) {
      console.error('Login error', err)
      return { success: false, error: err.message || 'Login failed' }
    }
  }

  // ============================================================================
  // SOCIAL LOGIN FUNCTION
  // Starts Supabase's OAuth redirect. The provider returns to /auth/callback,
  // where the shared AuthProvider listener loads the profile by Auth UUID.
  // ============================================================================
  async function loginWithProvider(provider: OAuthProvider): Promise<{ success: boolean; error?: string }> {
    try {
      const redirectTo = `${window.location.origin}/auth/callback`
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          // Facebook requires an explicit email request; the other providers
          // use the scopes configured in Supabase/provider dashboards.
          ...(provider === 'facebook' ? { scopes: 'email public_profile' } : {}),
        },
      })

      if (error) return { success: false, error: error.message }

      // The browser is redirected to the provider now. The callback page
      // handles success, cancellation and provider errors.
      return { success: true }
    } catch (err: any) {
      console.error('Social login error', err)
      return { success: false, error: err.message || 'Social login failed' }
    }
  }

  // ============================================================================
  // REGISTER FUNCTION
  // Creates new user in Supabase auth + our database
  // ============================================================================
  async function register(
    name: string,
    email: string,
    password: string,
    captchaToken: string,
    privacy?: RegistrationPrivacy,
  ): Promise<{ success: boolean; error?: string; message?: string }> {
    try {
      // Create user in Supabase Auth. Privacy evidence is stored in metadata as
      // a fallback; the backend writes the authoritative consent rows.
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          captchaToken,
          data: {
            name,
            ...(privacy
              ? {
                  privacy_notice_version: privacy.privacyNoticeVersion,
                  privacy_acknowledged: privacy.privacyAcknowledged,
                  marketing_consent: privacy.marketingConsent,
                }
              : {}),
          },
        },
      })

      if (error) {
        return { success: false, error: error.message }
      }

      if (!data.user) {
        return { success: false, error: 'Registration failed' }
      }

      // When Supabase returned a session, ask the backend to record consent and
      // confirm the profile row. The bearer token makes the backend use the
      // verified Auth UUID instead of signing the user up a second time. If email
      // confirmation is pending there is no token: the database trigger creates
      // the profile and the metadata consent is copied on the first authenticated
      // request.
      const accessToken = data.session?.access_token
      if (accessToken) {
        const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
        try {
          await fetch(`${API}/api/auth/register`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              name,
              email,
              password,
              ...(privacy
                ? {
                    privacyAcknowledged: privacy.privacyAcknowledged,
                    marketingConsent: privacy.marketingConsent,
                    privacyNoticeVersion: privacy.privacyNoticeVersion,
                  }
                : {}),
            }),
          })
        } catch (e) {
          // The trigger already created the profile; retry happens on a later request.
          console.log('Backend profile sync deferred to first authenticated request')
        }
      }

      // Check if email confirmation is required (Supabase setting)
      if (data.user && !data.session) {
        return { 
          success: true, 
          message: 'Registration successful! Please check your email to verify your account.' 
        }
      }

      return { success: true, message: 'Registration successful!' }
    } catch (err: any) {
      console.error('Register error', err)
      return { success: false, error: err.message || 'Registration failed' }
    }
  }

  // ============================================================================
  // LOGOUT FUNCTION
  // Signs out user from Supabase and clears local state
  // ============================================================================
  async function logout(): Promise<void> {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      // Even if the refresh token has already expired, clear local state so the
      // app returns to a signed-out state.
      console.error('Logout error', err)
    } finally {
      localStorage.removeItem('token')
      setToken(null)
      setUser(null)
      setIsAdmin(false)
      setIsPremium(false)
    }
  }

  // Provide auth state and functions to all children
  return (
    <AuthContext.Provider value={{ isAdmin, isPremium, token, user, loading, login, loginWithProvider, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// ============================================================================
// useAuth HOOK
// Use this in any component to access auth state and functions
// ============================================================================
/**
 * Hook to access authentication context
 * @throws Error if used outside AuthProvider
 * @example
 *   const { user, isAdmin, login, logout } = useAuth()
 */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
