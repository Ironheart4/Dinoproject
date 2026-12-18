// PrivacyDashboard.tsx — POPIA self-service privacy and data management
// Lets a signed-in user view and update their details, download their data,
// manage optional marketing consent, and submit/track privacy requests.
// Ownership is always derived from the signed-in token by the backend.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileText,
  Loader2,
  Lock,
  Mail,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import {
  createPrivacyRequest,
  downloadPrivacyExport,
  fetchMyAccount,
  fetchPrivacyConsents,
  fetchPrivacyRequests,
  updateMyProfile,
  updatePrivacyConsents,
  type MyAccount,
} from '../lib/api'
import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_POLICY_VERSION,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_STYLES,
  REQUEST_TYPE_LABELS,
  type ConsentState,
  type PrivacyRequestType,
  type UserPrivacyRequest,
} from '../lib/privacy'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { formatDate as formatLocaleDate } from '../lib/localeFormatting'

function errorMessage(error: unknown): string {
  if (!(error instanceof Error)) return 'Something went wrong. Please try again.'
  try {
    const parsed = JSON.parse(error.message) as { error?: string }
    if (parsed.error) return parsed.error
  } catch {
    // Not JSON: use the raw message.
  }
  return error.message || 'Something went wrong. Please try again.'
}

function formatDate(value: string | null, locale: string): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : formatLocaleDate(date, locale)
}

export default function PrivacyDashboard() {
  const { i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? i18n.language
  useDocumentTitle('Privacy & Data Management', ' — DinoProject')
  const { token, user } = useAuth()

  const [account, setAccount] = useState<MyAccount | null>(null)
  const [consents, setConsents] = useState<ConsentState | null>(null)
  const [requests, setRequests] = useState<UserPrivacyRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [editing, setEditing] = useState(false)
  const [profileForm, setProfileForm] = useState({ name: '', bio: '' })
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [marketing, setMarketing] = useState(false)
  const [preferencesSaving, setPreferencesSaving] = useState(false)
  const [preferencesMessage, setPreferencesMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [exporting, setExporting] = useState<'json' | 'csv' | null>(null)
  const [exportMessage, setExportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [requestType, setRequestType] = useState<PrivacyRequestType>('access')
  const [requestDetails, setRequestDetails] = useState('')
  const [requestSaving, setRequestSaving] = useState(false)
  const [requestMessage, setRequestMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const requestFormRef = useRef<HTMLDivElement | null>(null)

  const load = async () => {
    if (!token) return
    setLoading(true)
    setLoadError(null)
    try {
      const [accountData, consentData, requestData] = await Promise.all([
        fetchMyAccount(token),
        fetchPrivacyConsents(token),
        fetchPrivacyRequests(token),
      ])
      setAccount(accountData)
      setProfileForm({ name: accountData.name, bio: accountData.bio ?? '' })
      setConsents(consentData)
      setMarketing(consentData.marketingEmail.granted)
      setRequests(requestData)
    } catch (error) {
      setLoadError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const saveProfile = async () => {
    if (!token) return
    if (!profileForm.name.trim()) {
      setProfileMessage({ type: 'error', text: 'Display name cannot be empty.' })
      return
    }
    setProfileSaving(true)
    setProfileMessage(null)
    try {
      const updated = await updateMyProfile(token, {
        name: profileForm.name.trim(),
        bio: profileForm.bio,
      })
      setAccount((current) => (current ? { ...current, name: updated.name, bio: updated.bio } : current))
      setProfileForm({ name: updated.name, bio: updated.bio ?? '' })
      setEditing(false)
      setProfileMessage({ type: 'success', text: 'Your details were updated.' })
    } catch (error) {
      setProfileMessage({ type: 'error', text: errorMessage(error) })
    } finally {
      setProfileSaving(false)
    }
  }

  const savePreferences = async () => {
    if (!token) return
    setPreferencesSaving(true)
    setPreferencesMessage(null)
    try {
      const updated = await updatePrivacyConsents(token, marketing, PRIVACY_POLICY_VERSION)
      setConsents(updated)
      setMarketing(updated.marketingEmail.granted)
      setPreferencesMessage({
        type: 'success',
        text: marketing
          ? 'Marketing email consent saved. You can withdraw it at any time.'
          : 'Marketing email consent withdrawn. You will not receive marketing emails.',
      })
    } catch (error) {
      setPreferencesMessage({ type: 'error', text: errorMessage(error) })
    } finally {
      setPreferencesSaving(false)
    }
  }

  const download = async (format: 'json' | 'csv') => {
    if (!token) return
    setExporting(format)
    setExportMessage(null)
    try {
      const { blob, filename } = await downloadPrivacyExport(token, format)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setExportMessage({ type: 'success', text: `Your ${format.toUpperCase()} export was downloaded.` })
    } catch (error) {
      setExportMessage({ type: 'error', text: errorMessage(error) })
    } finally {
      setExporting(null)
    }
  }

  const startDeletionRequest = () => {
    setRequestType('deletion')
    setRequestMessage(null)
    requestFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const submitRequest = async () => {
    if (!token) return
    if (requestDetails.trim().length < 10) {
      setRequestMessage({ type: 'error', text: 'Please describe your request in at least 10 characters.' })
      return
    }
    setRequestSaving(true)
    setRequestMessage(null)
    try {
      const created = await createPrivacyRequest(token, requestType, requestDetails.trim())
      setRequests((current) => [created, ...current])
      setRequestDetails('')
      setRequestMessage({
        type: 'success',
        text: 'Your request was submitted. Track its status in the list below.',
      })
    } catch (error) {
      setRequestMessage({ type: 'error', text: errorMessage(error) })
    } finally {
      setRequestSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4" aria-busy="true">
        <div className="h-28 rounded-2xl bg-gray-800/60 animate-pulse" />
        <div className="h-48 rounded-2xl bg-gray-800/60 animate-pulse" />
        <div className="h-48 rounded-2xl bg-gray-800/60 animate-pulse" />
        <p className="flex items-center justify-center gap-2 text-gray-400">
          <Loader2 size={18} className="animate-spin" /> Loading your privacy information…
        </p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto rounded-xl border border-red-700/60 bg-red-900/20 p-6">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <AlertTriangle className="text-red-400" size={22} /> Could not load your privacy information
        </h1>
        <p className="mt-2 text-sm text-red-200">{loadError}</p>
        <p className="mt-3 text-sm text-gray-300">
          If this keeps happening, contact{' '}
          <a className="text-green-400 underline" href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
            {PRIVACY_CONTACT_EMAIL}
          </a>
          .
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-500"
        >
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="rounded-2xl border border-gray-700 bg-gradient-to-br from-gray-800 to-gray-900 p-5 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-green-400 mb-2">
          Your privacy controls
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-white flex items-center gap-3">
          <ShieldCheck className="text-green-400" size={30} aria-hidden="true" />
          Privacy &amp; Data Management
        </h1>
        <p className="mt-2 text-sm sm:text-base text-gray-300">
          View and update your details, download a copy of your data, manage optional marketing
          consent, and submit or track an access, correction or deletion request.
        </p>
        <p className="mt-3 text-xs text-gray-400">
          Read the <Link className="text-green-400 underline" to="/privacy">Privacy Policy</Link>,{' '}
          <Link className="text-green-400 underline" to="/terms">Terms</Link> and{' '}
          <Link className="text-green-400 underline" to="/paia">PAIA Manual</Link>.
        </p>
      </header>

      {/* Account summary and update */}
      <section className="rounded-xl border border-gray-700 bg-gray-800/50 p-5 sm:p-6" aria-labelledby="account-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 id="account-heading" className="text-lg font-bold text-white flex items-center gap-2">
            <User size={20} className="text-blue-400" aria-hidden="true" /> Your account information
          </h2>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(true)
                setProfileMessage(null)
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-600 px-3 py-2 text-sm text-gray-200 hover:border-green-500 hover:text-green-400"
            >
              <Pencil size={15} /> Update details
            </button>
          )}
        </div>

        {profileMessage && (
          <div
            role="status"
            className={`mt-3 rounded-lg border p-3 text-sm ${
              profileMessage.type === 'success'
                ? 'border-green-700 bg-green-900/30 text-green-200'
                : 'border-red-700 bg-red-900/30 text-red-200'
            }`}
          >
            {profileMessage.text}
          </div>
        )}

        {editing ? (
          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="privacy-name" className="block text-sm font-medium text-gray-300 mb-1">
                Display name (required)
              </label>
              <input
                id="privacy-name"
                value={profileForm.name}
                onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })}
                maxLength={100}
                className="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-white focus:border-green-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="privacy-bio" className="block text-sm font-medium text-gray-300 mb-1">
                Bio (optional)
              </label>
              <textarea
                id="privacy-bio"
                value={profileForm.bio}
                onChange={(event) => setProfileForm({ ...profileForm, bio: event.target.value })}
                rows={3}
                className="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-white focus:border-green-400 focus:outline-none"
              />
            </div>
            <p className="text-xs text-gray-400">
              Your email address is managed by Supabase Auth. To change it, or to change your
              password, contact{' '}
              <a className="text-green-400 underline" href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
                {PRIVACY_CONTACT_EMAIL}
              </a>
              . Profile pictures can be changed in your <Link className="text-green-400 underline" to="/dashboard">dashboard</Link>.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void saveProfile()}
                disabled={profileSaving}
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:bg-gray-600"
              >
                {profileSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save details
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false)
                  setProfileForm({ name: account?.name ?? '', bio: account?.bio ?? '' })
                  setProfileMessage(null)
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-600 px-4 py-2 text-sm text-gray-300 hover:text-white"
              >
                <X size={16} /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-gray-700 bg-gray-900/40 p-3">
              <dt className="text-gray-400">Display name</dt>
              <dd className="text-white font-medium">{account?.name || '—'}</dd>
            </div>
            <div className="rounded-lg border border-gray-700 bg-gray-900/40 p-3">
              <dt className="text-gray-400">Email</dt>
              <dd className="break-all text-white font-medium">{account?.email || user?.email || '—'}</dd>
            </div>
            <div className="rounded-lg border border-gray-700 bg-gray-900/40 p-3">
              <dt className="text-gray-400">Plan</dt>
              <dd className="text-white font-medium capitalize">
                {account?.subscription.plan || 'free'} ({account?.subscription.status || 'active'})
              </dd>
            </div>
            <div className="rounded-lg border border-gray-700 bg-gray-900/40 p-3">
              <dt className="text-gray-400">Member since</dt>
              <dd className="text-white font-medium">{formatDate(account?.createdAt ?? null, locale)}</dd>
            </div>
            <div className="rounded-lg border border-gray-700 bg-gray-900/40 p-3 sm:col-span-2">
              <dt className="text-gray-400">Bio</dt>
              <dd className="whitespace-pre-wrap text-white">{account?.bio || 'Not provided'}</dd>
            </div>
          </dl>
        )}
      </section>

      {/* Export */}
      <section className="rounded-xl border border-gray-700 bg-gray-800/50 p-5 sm:p-6" aria-labelledby="export-heading">
        <h2 id="export-heading" className="text-lg font-bold text-white flex items-center gap-2">
          <Download size={20} className="text-green-400" aria-hidden="true" /> Download your data
        </h2>
        <p className="mt-2 text-sm text-gray-300">
          The export contains your account details, profile, quiz scores, favourites, your own forum
          posts and replies, subscription and payment metadata, consent history and privacy
          requests. It excludes passwords, tokens, API keys, payment credentials, PayPal reference
          numbers, internal admin notes and other users&rsquo; data.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void download('json')}
            disabled={exporting !== null}
            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:bg-gray-600"
          >
            {exporting === 'json' ? <Loader2 size={16} className="animate-spin" /> : <Database size={16} />}
            Download JSON
          </button>
          <button
            type="button"
            onClick={() => void download('csv')}
            disabled={exporting !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-600 px-4 py-2 text-sm font-semibold text-gray-200 hover:border-green-500 hover:text-green-400 disabled:opacity-60"
          >
            {exporting === 'csv' ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
            Download CSV
          </button>
        </div>
        {exportMessage && (
          <p
            role="status"
            className={`mt-3 rounded-lg border p-3 text-sm ${
              exportMessage.type === 'success'
                ? 'border-green-700 bg-green-900/30 text-green-200'
                : 'border-red-700 bg-red-900/30 text-red-200'
            }`}
          >
            {exportMessage.text}
          </p>
        )}
        <p className="mt-3 flex items-start gap-2 text-xs text-gray-400">
          <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          The file is generated for your signed-in session and is never stored on a public server.
        </p>
      </section>

      {/* Marketing preferences */}
      <section className="rounded-xl border border-gray-700 bg-gray-800/50 p-5 sm:p-6" aria-labelledby="preferences-heading">
        <h2 id="preferences-heading" className="text-lg font-bold text-white flex items-center gap-2">
          <Mail size={20} className="text-amber-400" aria-hidden="true" /> Communication preferences
        </h2>
        <div className="mt-3 rounded-lg border border-gray-700 bg-gray-900/40 p-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(event) => setMarketing(event.target.checked)}
              className="mt-1 h-5 w-5 rounded border-gray-500"
            />
            <span>
              <span className="block font-medium text-white">
                Send me occasional DinoProject news and updates by email (optional)
              </span>
              <span className="mt-1 block text-sm text-gray-400">
                This is separate from account and security emails. It is unticked by default and you
                can withdraw it at any time. Withdrawing does not affect your access to the service.
              </span>
            </span>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void savePreferences()}
            disabled={preferencesSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:bg-gray-600"
          >
            {preferencesSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save preferences
          </button>
          <p className="text-xs text-gray-400">
            Current marketing consent:{' '}
            <strong className="text-gray-200">{consents?.marketingEmail.granted ? 'Granted' : 'Not granted'}</strong>
            {consents?.marketingEmail.updatedAt && ` (updated ${formatDate(consents.marketingEmail.updatedAt, locale)})`}
          </p>
        </div>
        {preferencesMessage && (
          <p
            role="status"
            className={`mt-3 rounded-lg border p-3 text-sm ${
              preferencesMessage.type === 'success'
                ? 'border-green-700 bg-green-900/30 text-green-200'
                : 'border-red-700 bg-red-900/30 text-red-200'
            }`}
          >
            {preferencesMessage.text}
          </p>
        )}
        <div className="mt-4 rounded-lg border border-gray-700 bg-gray-900/40 p-3 text-xs text-gray-400">
          <p>
            Privacy notice acknowledgement:{' '}
            <strong className="text-gray-200">
              {consents?.privacyNoticeAcknowledged.acknowledged
                ? `Recorded (version ${consents.privacyNoticeAcknowledged.policyVersion ?? 'unknown'})`
                : 'Not recorded on this account'}
            </strong>
          </p>
          <p className="mt-1">
            Notice version at registration or last update: {PRIVACY_POLICY_VERSION}. The
            acknowledgement is evidence that the notice was shown; it is not marketing consent.
          </p>
        </div>
      </section>

      {/* Requests */}
      <section
        ref={requestFormRef}
        className="scroll-mt-24 rounded-xl border border-gray-700 bg-gray-800/50 p-5 sm:p-6"
        aria-labelledby="requests-heading"
      >
        <h2 id="requests-heading" className="text-lg font-bold text-white flex items-center gap-2">
          <FileText size={20} className="text-purple-400" aria-hidden="true" /> Privacy requests
        </h2>
        <p className="mt-2 text-sm text-gray-300">
          Submit an access, correction or deletion request. You can close your account immediately
          from the <Link className="text-green-400 underline" to="/settings">Settings</Link> page.
          We may need to verify your identity before acting on a request submitted here. A deletion
          request is reviewed before anything is erased: financial records and public forum content
          may need to be retained, restricted or anonymised.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3">
          <div>
            <label htmlFor="request-type" className="block text-sm font-medium text-gray-300 mb-1">
              Request type
            </label>
            <select
              id="request-type"
              value={requestType}
              onChange={(event) => setRequestType(event.target.value as PrivacyRequestType)}
              className="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-white focus:border-green-400 focus:outline-none"
            >
              <option value="access">Access — send me a copy of my information</option>
              <option value="correction">Correction — fix inaccurate information</option>
              <option value="deletion">Deletion — delete or anonymise my information</option>
            </select>
          </div>
          {requestType === 'deletion' && (
            <div className="rounded-lg border border-amber-700/60 bg-amber-900/20 p-3 text-sm text-amber-100">
              <p className="flex items-center gap-2 font-semibold">
                <AlertTriangle size={16} aria-hidden="true" /> Account deletion request
              </p>
              <p className="mt-1">
                Submitting this request does not delete your account immediately. We review linked
                records first. Records required for financial, tax, fraud-prevention, security or
                accountability purposes may be retained, and public forum content may be deleted,
                anonymised or retained under the policy in the Privacy Policy. For immediate
                self-service closure, use Delete account in{' '}
                <Link className="text-green-300 underline" to="/settings">Settings</Link>.
              </p>
            </div>
          )}
          <div>
            <label htmlFor="request-details" className="block text-sm font-medium text-gray-300 mb-1">
              Details (required)
            </label>
            <textarea
              id="request-details"
              value={requestDetails}
              onChange={(event) => setRequestDetails(event.target.value)}
              rows={4}
              minLength={10}
              maxLength={5000}
              placeholder="Tell us what you need. For a correction, include what is wrong and what it should say."
              className="w-full rounded-lg border border-gray-600 bg-gray-700 p-3 text-white placeholder-gray-400 focus:border-green-400 focus:outline-none"
            />
            <p className="mt-1 text-xs text-gray-500">{requestDetails.trim().length}/5000 characters (minimum 10)</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void submitRequest()}
              disabled={requestSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:bg-gray-600"
            >
              {requestSaving ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              Submit request
            </button>
            <button
              type="button"
              onClick={startDeletionRequest}
              className="inline-flex items-center gap-2 rounded-lg border border-red-700/60 px-4 py-2 text-sm font-semibold text-red-300 hover:border-red-500 hover:text-red-200"
            >
              <Trash2 size={16} /> Request account deletion
            </button>
          </div>
          {requestMessage && (
            <p
              role="status"
              className={`rounded-lg border p-3 text-sm ${
                requestMessage.type === 'success'
                  ? 'border-green-700 bg-green-900/30 text-green-200'
                  : 'border-red-700 bg-red-900/30 text-red-200'
              }`}
            >
              {requestMessage.text}
            </p>
          )}
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-white">Your requests</h3>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-gray-400 hover:text-green-400"
            >
              <RefreshCw size={13} /> Refresh
            </button>
          </div>

          {requests.length === 0 ? (
            <p className="mt-3 rounded-lg border border-gray-700 bg-gray-900/40 p-4 text-sm text-gray-400">
              You have not submitted any privacy requests.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {requests.map((request) => (
                <li key={request.id} className="rounded-lg border border-gray-700 bg-gray-900/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-white">
                      #{request.id} · {REQUEST_TYPE_LABELS[request.type]}
                    </p>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        REQUEST_STATUS_STYLES[request.status]
                      }`}
                    >
                      {REQUEST_STATUS_LABELS[request.status]}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">{request.details}</p>
                  <p className="mt-2 text-xs text-gray-500">
                    Submitted {formatDate(request.createdAt, locale)} · Updated {formatDate(request.updatedAt, locale)}
                    {request.completedAt ? ` · Completed ${formatDate(request.completedAt, locale)}` : ''}
                  </p>
                  {request.userNote && (
                    <div className="mt-3 rounded-lg border border-green-700/50 bg-green-900/20 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-green-300">
                        Response from DinoProject
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-green-100">{request.userNote}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-gray-700 bg-gray-800/50 p-5 text-sm text-gray-300">
        <h2 className="font-bold text-white flex items-center gap-2">
          <CheckCircle2 size={18} className="text-green-400" aria-hidden="true" /> Need help?
        </h2>
        <p className="mt-2">
          If a request is urgent or you cannot use this page, email{' '}
          <a className="text-green-400 underline" href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
            {PRIVACY_CONTACT_EMAIL}
          </a>
          . You can also complain to the Information Regulator; details are in the{' '}
          <Link className="text-green-400 underline" to="/privacy">Privacy Policy</Link>.
        </p>
      </section>
    </div>
  )
}
