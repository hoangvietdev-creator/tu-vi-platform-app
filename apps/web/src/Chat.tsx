import { useText } from './language'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { AccountAuth } from './Account'
import { accountKey, getChat, postChat, useAccount, usernamePattern, validUsername } from './account-api'

interface Message {
  id: number
  sender: string
  recipient: string
  body: string
  sentAt: string
  revoked: boolean
}

function mergeMessages(current: Message[], additions: Message[]) {
  const byId = new Map(current.map((message) => [message.id, message]))
  for (const message of additions) {
    if (!byId.get(message.id)?.revoked) byId.set(message.id, message)
  }
  return [...byId.values()].sort((first, second) => first.id - second.id)
}

export function ChatScreen() {
  const t = useText()
  const [params, setParams] = useSearchParams()
  const peer = params.get('voi') ?? ''
  const account = useAccount()
  const me = account.data?.username ?? ''
  const cache = useQueryClient()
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
  const thread = useRef<HTMLDivElement>(null)

  useEffect(() => () => clearTimeout(pending.current?.timer), [])
  const lastMessage = messages.at(-1)?.id
  useEffect(() => {
    if (lastMessage && thread.current) thread.current.scrollTop = thread.current.scrollHeight
  }, [lastMessage, peer])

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
        void getChat<Message[]>('messages?peer=' + encodeURIComponent(peer), { signal: controller.signal })
          .then((recent) => {
            setMessages((items) => mergeMessages(items, recent))
            setOlder(recent.length === 50)
          })
          .catch((error) => {
            if (!controller.signal.aborted) setError(error.message)
          })
      }
      void getChat<string[]>('contacts', { signal: controller.signal })
        .then((incoming) => setContacts((current) => [...new Set([...current, ...incoming])].slice(0, 40)))
        .catch((error) => {
          if (!controller.signal.aborted) setError(error.message)
        })
    }
    function connect() {
      const url = new URL('/api/v1/chat/socket', window.location.href)
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
      connection = new WebSocket(url)
      socket.current = connection
      connection.onopen = () => {
        setOnline(true)
        delay = 1000
        load()
      }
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
        if (partner === peer) setMessages((items) => mergeMessages(items, [message]))
        if (
          message.sender === me &&
          pending.current?.peer === partner &&
          pending.current.text === message.body
        ) {
          clearTimeout(pending.current.timer)
          pending.current = null
          setSending(false)
          setDraft((text) => (text.trim() === message.body ? '' : text))
        }
        setContacts((items) => [partner, ...items.filter((item) => item !== partner)].slice(0, 40))
      }
      connection.onclose = (event) => {
        if (controller.signal.aborted) return
        setOnline(false)
        if (event.code === 1008) {
          cache.setQueryData(accountKey, null)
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
  }, [me, peer, cache])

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
      const earlier = await getChat<Message[]>(
        'messages?peer=' + encodeURIComponent(peer) + '&before=' + messages[0]!.id,
      )
      if (new URLSearchParams(location.search).get('voi') !== peer) return
      setMessages((items) => mergeMessages(items, earlier))
      setOlder(earlier.length === 50)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Không tải được tin cũ.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {account.isPending ? (
        <p role="status">Đang kiểm tra phiên đăng nhập…</p>
      ) : !me ? (
        <AccountAuth />
      ) : (
        <section className="panel search-panel silk-panel">
          <div className="chat-top">
            <strong>@{me}</strong>
            <span role="status">{online ? t('Đã kết nối') : 'Đang kết nối…'}</span>
            <button
              className="secondary-button"
              type="button"
              onClick={async () => {
                setError('')
                try {
                  await postChat('logout')
                  clearTimeout(pending.current?.timer)
                  pending.current = null
                  cache.setQueryData(accountKey, null)
                  setContacts([])
                  setDraft('')
                  setSending(false)
                } catch (failure) {
                  setError(failure instanceof Error ? failure.message : 'Chưa đăng xuất được.')
                }
              }}
            >
              {t('Đăng xuất')}
            </button>
          </div>
          <div className="chat-layout">
            <aside className="chat-contacts">
              <form onSubmit={openContact}>
                <label>
                  {t('Nhắn cho tài khoản')}
                  <input name="peer" placeholder="ten_ung_vien" pattern={usernamePattern} required />
                </label>
                <button type="submit" className="primary-button">
                  {t('Mở cuộc trò chuyện')}
                </button>
              </form>
              {contacts.length > 0 && (
                <div className="chat-contact-list" aria-label="Trò chuyện gần đây">
                  {contacts.map((name) => (
                    <button
                      type="button"
                      className="secondary-button"
                      key={name}
                      aria-pressed={name === peer}
                      onClick={() => {
                        setError('')
                        setParams({ voi: name })
                      }}
                    >
                      @{name}
                    </button>
                  ))}
                </div>
              )}
            </aside>
            <div className="chat-conversation">
              {peer && peer !== me && validUsername(peer) ? (
                <>
                  <h2>Trò chuyện với @{peer}</h2>
                  {older && (
                    <button
                      className="secondary-button"
                      type="button"
                      disabled={busy}
                      onClick={() => void loadEarlier()}
                    >
                      Tải tin cũ hơn
                    </button>
                  )}
                  <div ref={thread} className="chat-thread" role="log" aria-label="Nội dung trò chuyện">
                    {messages.map((message) => (
                      <div className={message.sender === me ? 'message-out' : undefined} key={message.id}>
                        <span>{message.revoked ? 'Tin nhắn đã được thu hồi' : message.body}</span>
                        <small>
                          {new Date(message.sentAt).toLocaleString('vi-VN', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </small>
                        {!message.revoked && message.sender === me && (
                          <button
                            type="button"
                            className="chat-retract"
                            onClick={async () => {
                              setError('')
                              try {
                                await postChat('retract', { id: message.id })
                                setMessages((items) =>
                                  mergeMessages(items, [{ ...message, revoked: true, body: '' }]),
                                )
                              } catch (failure) {
                                setError(
                                  failure instanceof Error ? failure.message : 'Không thu hồi được tin nhắn.',
                                )
                              }
                            }}
                          >
                            {t('Thu hồi')}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <form
                    className="chat-top"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const text = draft.trim()
                      if (!text || pending.current || socket.current?.readyState !== WebSocket.OPEN) return
                      pending.current = {
                        peer,
                        text,
                        timer: window.setTimeout(() => {
                          pending.current = null
                          setSending(false)
                          setError('Chưa nhận được xác nhận gửi. Kiểm tra cuộc trò chuyện trước khi gửi lại.')
                        }, 7000),
                      }
                      socket.current.send(JSON.stringify({ to: peer, text }))
                      setSending(true)
                      setError('')
                    }}
                  >
                    <label>
                      {t('Tin nhắn')}
                      <textarea
                        value={draft}
                        rows={1}
                        onChange={(event) => setDraft(event.target.value)}
                        maxLength={1000}
                        required
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                            event.preventDefault()
                            event.currentTarget.form?.requestSubmit()
                          }
                        }}
                      />
                    </label>
                    <button type="submit" className="primary-button" disabled={!online || sending}>
                      {sending ? 'Đang gửi…' : t('Gửi')}
                    </button>
                  </form>
                </>
              ) : (
                <p className="chat-placeholder">Chọn cuộc trò chuyện hoặc nhập tên tài khoản để bắt đầu.</p>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
