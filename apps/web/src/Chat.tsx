import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'

interface Message { id: number; sender: string; recipient: string; body: string; sentAt: string }
const usernamePattern = '[a-z0-9_]{3,32}'
const validUsername = (name: string) => new RegExp('^' + usernamePattern + '$').test(name)

async function getChat<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/v1/chat/' + route, init)
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new Error(problem?.detail ?? ({
      401: 'Phiên đăng nhập chưa hợp lệ.',
      403: 'Không kết nối được nhắn tin. Hãy chạy bản Docker Compose và tải lại trang.',
      429: 'Quá nhiều yêu cầu. Vui lòng chờ rồi thử lại.',
    }[response.status] ?? 'Dịch vụ nhắn tin đang bận.'))
  }
  return (response.status === 204 || response.status === 201 ? undefined : await response.json()) as T
}

async function postChat(route: string, body?: URLSearchParams | Record<string, string>) {
  const csrf = await getChat<{ token: string }>('csrf')
  return getChat<void>(route, {
    method: 'POST',
    headers: { 'X-CSRF-TOKEN': csrf.token, ...(body instanceof URLSearchParams ? {} : { 'Content-Type': 'application/json' }) },
    body: body instanceof URLSearchParams ? body : body ? JSON.stringify(body) : undefined,
  })
}

function mergeMessages(current: Message[], additions: Message[]) {
  return [...new Map([...current, ...additions].map(message => [message.id, message])).values()]
    .sort((first, second) => first.id - second.id)
}

export function ChatScreen() {
  const [params, setParams] = useSearchParams()
  const peer = params.get('voi') ?? ''
  const [me, setMe] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [checking, setChecking] = useState(true)
  const [busy, setBusy] = useState(false)
  const [online, setOnline] = useState(false)
  const [contacts, setContacts] = useState<string[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [older, setOlder] = useState(false)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const pending = useRef<{ peer: string; text: string; timer: number } | null>(null)
  const [error, setError] = useState('')
  const socket = useRef<WebSocket>(null)

  useEffect(() => () => clearTimeout(pending.current?.timer), [])

  useEffect(() => {
    const controller = new AbortController()
    getChat<{ username: string }>('me', { signal: controller.signal }).then(user => setMe(user.username)).catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setChecking(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    setMessages([])
    setOlder(false)
    if (!me) return
    const controller = new AbortController()
    let timer = 0
    let delay = 1000
    let connection: WebSocket
    const load = () => {
      if (peer && peer !== me && validUsername(peer)) {
        void getChat<Message[]>('messages?peer=' + encodeURIComponent(peer), { signal: controller.signal }).then(recent => {
          setMessages(items => mergeMessages(items, recent))
          setOlder(recent.length === 50)
        }).catch(error => { if (!controller.signal.aborted) setError(error.message) })
      }
      void getChat<string[]>('contacts', { signal: controller.signal }).then(setContacts)
        .catch(error => { if (!controller.signal.aborted) setError(error.message) })
    }
    function connect() {
      const url = new URL('/api/v1/chat/socket', window.location.href)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      connection = new WebSocket(url)
      socket.current = connection
      connection.onopen = () => { setOnline(true); delay = 1000; load() }
      connection.onmessage = (event: MessageEvent<string>) => {
        const message = JSON.parse(event.data) as Message | { error: string }
        if ('error' in message) {
          clearTimeout(pending.current?.timer)
          pending.current = null
          setSending(false)
          setError(message.error)
          return
        }
        const partner = message.sender === me ? message.recipient : message.sender
        if (partner === peer) setMessages(items => mergeMessages(items, [message]))
        if (message.sender === me && pending.current?.peer === partner && pending.current.text === message.body) {
          clearTimeout(pending.current.timer)
          pending.current = null
          setSending(false)
          setDraft(text => text.trim() === message.body ? '' : text)
        }
        setContacts(items => [partner, ...items.filter(item => item !== partner)].slice(0, 40))
      }
      connection.onclose = event => {
        if (controller.signal.aborted) return
        setOnline(false)
        if (event.code === 1008) {
          setMe('')
          return
        }
        timer = window.setTimeout(connect, delay)
        delay = Math.min(delay * 2, 15_000)
      }
    }
    load()
    connect()
    return () => {
      controller.abort()
      clearTimeout(timer)
      socket.current = null
      connection.close()
      setOnline(false)
    }
  }, [me, peer])

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username')).trim().toLowerCase()
    const password = String(form.get('password'))
    setError('')
    setBusy(true)
    try {
      if (authMode === 'register') await postChat('register', { username, password })
      await postChat('login', new URLSearchParams({ username, password }))
      setMe((await getChat<{ username: string }>('me')).username)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa đăng nhập được.')
    } finally {
      setBusy(false)
    }
  }

  function openContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const target = String(new FormData(event.currentTarget).get('peer')).trim().toLowerCase()
    if (!validUsername(target) || target === me) {
      setError('Nhập tên tài khoản của ứng viên khác.')
      return
    }
    setError('')
    setParams({ voi: target })
  }

  async function loadEarlier() {
    if (!messages.length || busy) return
    setBusy(true)
    try {
      const earlier = await getChat<Message[]>('messages?peer=' + encodeURIComponent(peer) + '&before=' + messages[0]!.id)
      if (new URLSearchParams(location.search).get('voi') !== peer) return
      setMessages(items => mergeMessages(items, earlier))
      setOlder(earlier.length === 50)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không tải được tin cũ.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <div className="page-heading"><h1>Tin nhắn ứng viên</h1></div>
    {error && <p className="error" role="alert">{error}</p>}
    {checking ? <p role="status">Đang kiểm tra phiên đăng nhập…</p> : !me ?
      <form className="panel search-panel silk-panel" onSubmit={authenticate}>
        <h2>{authMode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản nhắn tin'}</h2>
        <div className="search-fields">
          <label>Tài khoản<input name="username" autoComplete="username" pattern={usernamePattern} required/></label>
          <label>Mật khẩu<input name="password" type="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
            minLength={12} maxLength={72} required/></label>
        </div>
        <div className="chart-actions">
          <button className="primary-button" type="submit" disabled={busy}>{authMode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
          <button type="button" className="secondary-button" disabled={busy}
            onClick={() => { setError(''); setAuthMode(authMode === 'login' ? 'register' : 'login') }}>
            {authMode === 'login' ? 'Đăng ký tài khoản' : 'Về đăng nhập'}</button>
        </div>
      </form> :
      <section className="panel search-panel silk-panel">
        <div className="chat-top"><strong>@{me}</strong><span role="status">{online ? 'Đã kết nối' : 'Đang kết nối…'}</span>
          <button className="secondary-button" type="button" onClick={async () => {
            setError('')
            try {
              await postChat('logout')
              clearTimeout(pending.current?.timer)
              pending.current = null
              setMe('')
              setContacts([])
              setDraft('')
              setSending(false)
            }
            catch (failure) { setError(failure instanceof Error ? failure.message : 'Chưa đăng xuất được.') }
          }}>Đăng xuất</button>
        </div>
        <form className="chat-top" onSubmit={openContact}>
          <label>Nhắn cho tài khoản<input name="peer" placeholder="ten_ung_vien" pattern={usernamePattern} required/></label>
          <button type="submit" className="primary-button">Mở cuộc trò chuyện</button>
        </form>
        {contacts.length > 0 && <div className="chart-actions" aria-label="Trò chuyện gần đây">
          {contacts.map(name => <button type="button" className="secondary-button" key={name}
            aria-pressed={name === peer} onClick={() => { setError(''); setParams({ voi: name }) }}>@{name}</button>)}
        </div>}
        {peer && peer !== me && validUsername(peer) && <>
          <h2>Trò chuyện với @{peer}</h2>
          {older && <button className="secondary-button" type="button" disabled={busy} onClick={() => void loadEarlier()}>Tải tin cũ hơn</button>}
          <div className="chat-thread" role="log" aria-label="Nội dung trò chuyện">
            {messages.map(message => <div className={message.sender === me ? 'message-out' : undefined} key={message.id}>
              <span>{message.body}</span><small>{new Date(message.sentAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</small>
            </div>)}
          </div>
          <form className="chat-top" onSubmit={event => {
            event.preventDefault()
            const text = draft.trim()
            if (!text || pending.current || socket.current?.readyState !== WebSocket.OPEN) return
            pending.current = { peer, text, timer: window.setTimeout(() => {
              pending.current = null
              setSending(false)
              setError('Chưa nhận được xác nhận gửi. Kiểm tra cuộc trò chuyện trước khi gửi lại.')
            }, 7000) }
            socket.current.send(JSON.stringify({ to: peer, text }))
            setSending(true)
            setError('')
          }}>
            <label>Tin nhắn<input value={draft} onChange={event => setDraft(event.target.value)} maxLength={1000} required/></label>
            <button type="submit" className="primary-button" disabled={!online || sending}>{sending ? 'Đang gửi…' : 'Gửi'}</button>
          </form>
        </>}
      </section>}
  </>
}
