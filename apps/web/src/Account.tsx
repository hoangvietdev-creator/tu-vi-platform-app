import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { accountKey, getChat, postChat, useAccount, usernamePattern } from './account-api'
import type { Profile } from './account-api'
import { firstDate, lastDate } from './api'
import { HourInput } from './DateFields'
import { useText } from './language'

export function AccountAuth({ registerInitial = false }: { registerInitial?: boolean }) {
  const [register, setRegister] = useState(registerInitial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const cache = useQueryClient()
  const t = useText()
  const [params] = useSearchParams()
  const providers = useQuery({
    queryKey: ['account-auth-providers'],
    queryFn: ({ signal }) => getChat<string[]>('providers', { signal }),
  })
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username')).trim().toLowerCase()
    const password = String(form.get('password'))
    try {
      if (register) await postChat('register', { username, password, displayName: form.get('displayName') })
      await postChat('login', new URLSearchParams({ username, password }))
      cache.setQueryData(accountKey, await getChat<Profile>('me'))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa đăng nhập được.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className="panel search-panel account-form"
      onSubmit={submit}
      aria-label={t(register ? 'Đăng ký' : 'Đăng nhập')}
    >
      {register && (
        <label>
          {t('Họ tên')}
          <input name="displayName" autoComplete="name" maxLength={80} />
        </label>
      )}
      <label>
        {t('Tài khoản')}
        <input
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          pattern={usernamePattern}
          required
        />
      </label>
      <label>
        {t('Mật khẩu')}
        <input
          name="password"
          type="password"
          autoComplete={register ? 'new-password' : 'current-password'}
          minLength={12}
          maxLength={72}
          required
        />
      </label>
      {(error || params.get('login') === 'failed') && (
        <p className="error" role="alert">
          {error || 'Đăng nhập qua nhà cung cấp thất bại.'}
        </p>
      )}
      <div className="chart-actions">
        <button className="primary-button" type="submit" disabled={busy}>
          {t(register ? 'Đăng ký' : 'Đăng nhập')}
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => {
            setRegister(!register)
            setError('')
          }}
          disabled={busy}
        >
          {t(register ? 'Đăng nhập' : 'Đăng ký')}
        </button>
      </div>
      {Boolean(providers.data?.length) && (
        <div className="chart-actions">
          {(['google', 'apple', 'facebook'] as const)
            .filter((provider) => providers.data?.includes(provider))
            .map((provider) => (
              <a
                className="secondary-button"
                key={provider}
                href={`/api/v1/chat/oauth/start/tuvi?via=${provider}`}
              >
                {t('Đăng nhập')} {{ google: 'Google', apple: 'Apple', facebook: 'Facebook' }[provider]}
              </a>
            ))}
        </div>
      )}
    </form>
  )
}

export function AccountScreen() {
  const account = useAccount()
  const [params] = useSearchParams()
  const profile = account.data
  if (account.isPending) return <p role="status">Đang tải tài khoản…</p>
  return profile ? (
    <AccountProfile key={profile.username} profile={profile} />
  ) : (
    <AccountAuth key={params.get('mode')} registerInitial={params.get('mode') === 'register'} />
  )
}

function AccountProfile({ profile }: { profile: Profile }) {
  const cache = useQueryClient()
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [consent, setConsent] = useState(Boolean(profile.consentAt))
  const t = useText()
  async function update(route: string, body?: object) {
    setError('')
    setStatus('')
    setSaving(true)
    try {
      const result = await postChat<Profile | undefined>(route, body)
      cache.setQueryData(accountKey, result ?? null)
      void cache.invalidateQueries({ queryKey: ['directory'] })
      setConsent(Boolean(result?.consentAt))
      if (result) setStatus(route === 'withdraw-consent' ? 'Đã rút đồng ý tra cứu.' : 'Đã lưu thông tin.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không lưu được.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <form
      className="panel search-panel account-form"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        void update('profile', {
          displayName: data.get('displayName'),
          birthDate: data.get('date') || null,
          birthTime: data.get('time') || null,
          birthGender: data.get('gender') || null,
          searchable: consent,
        })
      }}
    >
      <p>
        <strong>@{profile.username}</strong>
      </p>
      <label>
        {t('Họ tên')}
        <input name="displayName" maxLength={80} defaultValue={profile.displayName ?? ''} />
      </label>
      <label>
        {t('Ngày sinh')}
        <input
          type="date"
          name="date"
          min={firstDate}
          max={lastDate}
          defaultValue={profile.birthDate ?? ''}
        />
      </label>
      <label>
        {t('Giờ sinh')}
        <HourInput defaultValue={profile.birthTime ?? undefined} />
      </label>
      <label>
        {t('Giới tính')}
        <select name="gender" defaultValue={profile.birthGender ?? ''}>
          <option value="">{t('Chưa chọn')}</option>
          <option value="MALE">{t('Nam')}</option>
          <option value="FEMALE">{t('Nữ')}</option>
        </select>
      </label>
      <label className="profile-consent">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        Đồng ý cho người dùng đã đăng nhập tìm tên và xem ngày, giờ sinh, giới tính để đối chiếu lá số.
      </label>
      {profile.consentAt && (
        <small>Ghi nhận đồng ý {new Date(profile.consentAt).toLocaleString('vi-VN')}</small>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {status && <p role="status">{status}</p>}
      <div className="chart-actions">
        <button type="submit" className="primary-button" disabled={saving}>
          {t('Lưu tài khoản')}
        </button>
        {profile.consentAt && (
          <button
            type="button"
            className="secondary-button"
            disabled={saving}
            onClick={() => void update('withdraw-consent')}
          >
            {t('Rút đồng ý')}
          </button>
        )}
        <button
          type="button"
          className="secondary-button"
          disabled={saving}
          onClick={() => void update('logout')}
        >
          {t('Đăng xuất')}
        </button>
      </div>
    </form>
  )
}
