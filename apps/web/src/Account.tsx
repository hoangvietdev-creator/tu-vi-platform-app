import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router'
import { accountKey, getChat, postChat, useAccount, usePreferences, usernamePattern } from './account-api'
import type { AccountPreferences, Profile } from './account-api'
import { Compass } from './icons'
import { firstDate, lastDate } from './api'
import { HourInput } from './DateFields'
import { useText } from './language'

export function AccountAuth({ registerInitial = false }: { registerInitial?: boolean }) {
  const register = registerInitial
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const cache = useQueryClient()
  const t = useText()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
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
      const profile = await getChat<Profile>('me')
      await cache.cancelQueries({ queryKey: accountKey })
      cache.clear()
      cache.setQueryData(accountKey, profile)
      const from = location.state?.from
      navigate(
        typeof from === 'string' && /^\/(?![\\/])/.test(from) && !from.startsWith('/dang-nhap') ? from : '/',
        { replace: true },
      )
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
            navigate(register ? '/dang-nhap' : '/dang-nhap?mode=register', { state: location.state })
          }}
          disabled={busy}
        >
          {t(register ? 'Đăng nhập' : 'Đăng ký')}
        </button>
      </div>
      {!register && (
        <NavLink to="/dang-nhap?mode=forgot" state={location.state}>
          Quên mật khẩu?
        </NavLink>
      )}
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

export function SignInScreen() {
  const [params] = useSearchParams()
  const mode = params.get('mode')
  return (
    <main className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <Compass size={33} /> TuVi Engine
        </div>
        <h1>
          {mode === 'register'
            ? 'Đăng ký'
            : mode === 'forgot'
              ? 'Quên mật khẩu'
              : mode === 'reset'
                ? 'Đặt lại mật khẩu'
                : mode === 'verify'
                  ? 'Xác minh email'
                  : 'Đăng nhập'}
        </h1>
        {mode === 'forgot' || mode === 'reset' || mode === 'verify' ? (
          <RecoveryForm key={mode} mode={mode} />
        ) : (
          <AccountAuth key={mode} registerInitial={mode === 'register'} />
        )}
      </div>
    </main>
  )
}

function RecoveryForm({ mode }: { mode: 'forgot' | 'reset' | 'verify' }) {
  const location = useLocation()
  const account = useAccount()
  const cache = useQueryClient()
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const availability = useQuery({
    queryKey: ['recovery-status'],
    enabled: mode === 'forgot',
    queryFn: ({ signal }) => getChat<{ enabled: boolean }>('recovery/status', { signal }),
  })
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token'))
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setError('')
    setPending(true)
    try {
      if (mode === 'forgot') {
        await postChat('recovery/request', { email: data.get('email') })
        setResult('Nếu email đã được xác minh, một liên kết đặt lại mật khẩu sẽ được gửi.')
      } else if (mode === 'reset') {
        if (data.get('password') !== data.get('confirmation')) throw new Error('Hai mật khẩu chưa khớp.')
        await postChat('recovery/reset', { token, password: data.get('password') })
        await cache.cancelQueries()
        cache.clear()
        cache.setQueryData(accountKey, null)
        setResult('Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.')
      } else {
        await postChat('recovery/verify', { token })
        setResult('Email đã được xác minh.')
      }
      if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa thực hiện được yêu cầu.')
    } finally {
      setPending(false)
    }
  }
  return (
    <form className="panel account-form" onSubmit={submit}>
      {mode === 'forgot' && !result && (
        <label>
          Email đã xác minh <input name="email" type="email" autoComplete="email" required maxLength={254} />
        </label>
      )}
      {mode === 'reset' && !result && (
        <>
          <label>
            Mật khẩu mới{' '}
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
            />
          </label>
          <label>
            Nhập lại mật khẩu{' '}
            <input
              name="confirmation"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
            />
          </label>
        </>
      )}
      {mode === 'forgot' && availability.data?.enabled === false && <p>Máy chủ chưa bật dịch vụ gửi thư.</p>}
      {mode !== 'forgot' && !token && <p role="alert">Liên kết thiếu mã xác nhận.</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {result && <p role="status">{result}</p>}
      {!result && (
        <button
          type="submit"
          className="primary-button"
          disabled={pending || (mode === 'forgot' ? !availability.data?.enabled : !token)}
        >
          {mode === 'forgot' ? 'Gửi liên kết' : mode === 'reset' ? 'Đặt lại mật khẩu' : 'Xác minh email'}
        </button>
      )}
      <NavLink to={account.data ? '/tai-khoan' : '/dang-nhap'}>
        {' '}
        {account.data ? 'Về tài khoản' : 'Về đăng nhập'}
      </NavLink>
    </form>
  )
}

export function AccountScreen() {
  const account = useAccount()
  const profile = account.data
  if (!profile) return null
  return (
    <div className="account-columns">
      <AccountProfile key={profile.username} profile={profile} />
      <ContactPreferences owner={profile.username} />
    </div>
  )
}

function ContactPreferences({ owner }: { owner: string }) {
  const preferences = usePreferences(owner)
  const cache = useQueryClient()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function save(action: () => Promise<unknown>, success: string) {
    setError('')
    setStatus('')
    setPending(true)
    try {
      await action()
      await cache.invalidateQueries({ queryKey: ['account-preferences', owner] })
      void cache.invalidateQueries({ queryKey: ['directory'] })
      setStatus(success)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa cập nhật được.')
    } finally {
      setPending(false)
    }
  }
  const profile = preferences.data
  if (!profile) return <p role="status">{preferences.error?.message ?? 'Đang tải thông tin liên hệ…'}</p>
  return (
    <section className="panel account-form">
      <h2>Ảnh đại diện và liên hệ</h2>
      <div className="avatar-edit">
        {profile.hasAvatar && (
          <img alt="Ảnh đại diện" src={`/api/v1/chat/avatar/${owner}?v=${preferences.dataUpdatedAt}`} />
        )}
        <label>
          Chọn ảnh PNG hoặc JPEG
          <input
            type="file"
            accept="image/png,image/jpeg"
            disabled={pending}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              if (!file) return
              if (file.size > 256 * 1024) {
                setError('Ảnh tối đa 256 KB.')
                return
              }
              void save(async () => {
                const bytes = new Uint8Array(await file.arrayBuffer())
                let binary = ''
                for (const byte of bytes) binary += String.fromCharCode(byte)
                await postChat('avatar', { image: btoa(binary) })
              }, 'Đã cập nhật ảnh đại diện.')
            }}
          />
        </label>
        {profile.hasAvatar && (
          <button
            className="secondary-button"
            disabled={pending}
            onClick={() => void save(() => postChat('avatar', { image: null }), 'Đã xóa ảnh đại diện.')}
          >
            Xóa ảnh
          </button>
        )}
      </div>
      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          void save(
            () =>
              postChat<AccountPreferences>('preferences', {
                facebook: data.get('facebook'),
                zalo: data.get('zalo'),
                phone: data.get('phone'),
                contactable: data.get('contactable') === 'on',
              }),
            'Đã cập nhật thông tin liên hệ.',
          )
        }}
      >
        <label>
          Facebook <input name="facebook" type="url" defaultValue={profile.facebook ?? ''} maxLength={240} />
        </label>
        <label>
          Zalo <input name="zalo" type="tel" defaultValue={profile.zalo ?? ''} maxLength={32} />
        </label>
        <label>
          Số liên hệ <input name="phone" type="tel" defaultValue={profile.phone ?? ''} maxLength={32} />
        </label>
        <label className="profile-consent">
          <input name="contactable" type="checkbox" defaultChecked={profile.contactable} />
          Cho phép thành viên tìm hồ sơ liên hệ, nhắn tin và xem các kênh đã nhập.
        </label>
        <button className="primary-button" disabled={pending}>
          Lưu liên hệ
        </button>
      </form>
      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const data = new FormData(form)
          void save(async () => {
            await postChat('verify-email', { email: data.get('email'), password: data.get('password') })
            form.reset()
          }, 'Hãy kiểm tra email để xác minh địa chỉ.')
        }}
      >
        <h2>Email khôi phục</h2>
        <label>
          Email{' '}
          <input
            name="email"
            type="email"
            defaultValue={profile.recoveryEmail ?? ''}
            maxLength={254}
            required
          />
        </label>
        <label>
          Mật khẩu hiện tại <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="secondary-button" disabled={pending}>
          Gửi thư xác minh
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  )
}

function AccountProfile({ profile }: { profile: Profile }) {
  const navigate = useNavigate()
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
      if (route === 'logout') {
        await cache.cancelQueries()
        cache.setQueryData(accountKey, null)
        cache.removeQueries({ predicate: (query) => query.queryKey[0] !== accountKey[0] })
        void navigate('/dang-nhap', { replace: true })
        return
      }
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
