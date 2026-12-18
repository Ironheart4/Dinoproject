import { useState } from 'react'
import { Turnstile } from '@marsidev/react-turnstile'
import { useTranslation } from 'react-i18next'

export type CaptchaAction = 'login' | 'signup' | 'password_reset'

interface CaptchaChallengeProps {
  action: CaptchaAction
  token: string | null
  resetKey: number
  onTokenChange: (token: string | null) => void
}

export default function CaptchaChallenge({
  action,
  token,
  resetKey,
  onTokenChange,
}: CaptchaChallengeProps) {
  const { t } = useTranslation()
  const [failed, setFailed] = useState(false)
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY

  if (!siteKey) {
    return (
      <p className="text-sm text-red-400" role="alert">
        {t('auth.captchaNotConfigured')}
      </p>
    )
  }

  return (
    <div className="space-y-2">
      <Turnstile
        key={resetKey}
        siteKey={siteKey}
        options={{ action, theme: 'auto' }}
        onSuccess={(value) => {
          setFailed(false)
          onTokenChange(value)
        }}
        onExpire={() => onTokenChange(null)}
        onError={() => {
          setFailed(true)
          onTokenChange(null)
        }}
        onTimeout={() => onTokenChange(null)}
      />
      {failed ? (
        <p className="text-sm text-red-400" role="alert">
          {t('auth.captchaFailed')}
        </p>
      ) : !token ? (
        <p className="text-xs text-gray-400" role="status">
          {t('auth.captchaPrompt')}
        </p>
      ) : null}
    </div>
  )
}
