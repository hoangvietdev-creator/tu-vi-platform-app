import { useText } from './language'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { NavLink } from 'react-router'
import { Icon } from './icons'
import type { Contact } from './account-api'
import { accountKey, getChat, postChat, useAccount, usePreferences, validUsername } from './account-api'

interface Message {
  id: number
  sender: string
  recipient: string
  body: string
  sentAt: string
  revoked: boolean
  clientId: string | null
  editedAt: string | null
}

interface Conversation extends Contact {
  body: string
  sentAt: string
  revoked: boolean
  outgoing: boolean
}

interface ContactDetails extends Contact {
  facebook: string | null
  zalo: string | null
  phone: string | null
  canMessage: boolean
}

function ContactAvatar({ contact }: { contact: Contact }) {
  return (
    <span className="avatar" aria-hidden="true">
      {contact.hasAvatar ? (
        <img src={`/api/v1/chat/avatar/${contact.username}`} alt="" />
      ) : (
        (contact.displayName || contact.username).slice(0, 1).toUpperCase()
      )}
    </span>
  )
}

function mergeMessages(current: Message[], additions: Message[]) {
  const byId = new Map(current.map((message) => [message.id, message]))
  for (const message of additions) {
    const previous = byId.get(message.id)
    if (
      !previous ||
      (!previous.revoked && (message.revoked || (message.editedAt ?? '') >= (previous.editedAt ?? '')))
    ) {
      byId.set(message.id, message)
    }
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
  const [filter, setFilter] = useState('')
  const preferences = usePreferences(me)
  const contactsKey = ['conversations', me]
  const contacts = useQuery({
    queryKey: contactsKey,
    enabled: Boolean(me),
    queryFn: ({ signal }) => getChat<Conversation[]>('conversations', { signal }),
  })
  const contact = useQuery({
    queryKey: ['chat-contact', me, peer],
    enabled: Boolean(me && peer && me !== peer && validUsername(peer)),
    queryFn: ({ signal }) => getChat<ContactDetails>('contact/' + encodeURIComponent(peer), { signal }),
    refetchInterval: 15_000,
  })
  const canSend = Boolean(preferences.data?.contactable && contact.data?.canMessage)
  const [messages, setMessages] = useState<Message[]>([])
  const [older, setOlder] = useState(false)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<{ id: number; text: string }>()
  const [changing, setChanging] = useState(false)
  const hidden = useRef(new Set<number>())
  const [sending, setSending] = useState(false)
  const pending = useRef<{ peer: string; text: string; clientId: string; timer: number } | null>(null)
  const retry = useRef<{ peer: string; text: string; clientId: string } | null>(null)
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
    setEditing(undefined)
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
            setMessages((items) =>
              mergeMessages(
                items,
                recent.filter(({ id }) => !hidden.current.has(id)),
              ),
            )
            setOlder(recent.length === 50)
          })
          .catch((error) => {
            if (!controller.signal.aborted) setError(error.message)
          })
      }
      void cache.invalidateQueries({ queryKey: ['conversations', me] })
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
        const message = JSON.parse(event.data) as
          | Message
          | { error: string }
          | { hiddenId: number; peer: string }
        if ('hiddenId' in message) {
          hidden.current.add(message.hiddenId)
          if (message.peer === peer) {
            setMessages((items) => items.filter(({ id }) => id !== message.hiddenId))
            setEditing((current) => (current?.id === message.hiddenId ? undefined : current))
          }
          void cache.invalidateQueries({ queryKey: ['conversations', me] })
          return
        }
        if ('error' in message) {
          clearTimeout(pending.current?.timer)
          pending.current = null
          setSending(false)
          setError(message.error)
          return
        }
        const partner = message.sender === me ? message.recipient : message.sender
        if (partner === peer && !hidden.current.has(message.id))
          setMessages((items) => mergeMessages(items, [message]))
        if (
          message.sender === me &&
          pending.current?.peer === partner &&
          pending.current.clientId === message.clientId
        ) {
          clearTimeout(pending.current.timer)
          pending.current = null
          retry.current = null
          setSending(false)
          setDraft((text) => (text.trim() === message.body ? '' : text))
        }
        void cache.invalidateQueries({ queryKey: ['conversations', me] })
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
      clearTimeout(pending.current?.timer)
      pending.current = null
      setSending(false)
      setDraft('')
      socket.current = null
      connection.close()
      setOnline(false)
    }
  }, [me, peer, cache])

  async function changeMessage(route: 'edit' | 'hide' | 'retract', message: Message, text?: string) {
    setChanging(true)
    setError('')
    try {
      if (route === 'edit') {
        const updated = await postChat<Message>(route, { id: message.id, text })
        if (new URLSearchParams(location.search).get('voi') === peer && !hidden.current.has(message.id)) {
          setMessages((items) => mergeMessages(items, [updated]))
        }
      } else {
        await postChat(route, { id: message.id })
        if (route === 'hide') hidden.current.add(message.id)
        if (new URLSearchParams(location.search).get('voi') === peer) {
          setMessages((items) =>
            route === 'hide'
              ? items.filter(({ id }) => id !== message.id)
              : mergeMessages(items, [{ ...message, revoked: true, body: '' }]),
          )
        }
      }
      setEditing((current) => (current?.id === message.id ? undefined : current))
      void cache.invalidateQueries({ queryKey: contactsKey })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa cập nhật được tin nhắn.')
    } finally {
      setChanging(false)
    }
  }

  async function loadEarlier() {
    if (!messages.length || busy) return
    setBusy(true)
    try {
      const earlier = await getChat<Message[]>(
        'messages?peer=' + encodeURIComponent(peer) + '&before=' + messages[0]!.id,
      )
      if (new URLSearchParams(location.search).get('voi') !== peer) return
      setMessages((items) =>
        mergeMessages(
          items,
          earlier.filter(({ id }) => !hidden.current.has(id)),
        ),
      )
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
      ) : !me ? null : (
        <section className="panel chat-surface">
          <div className="chat-layout">
            <aside className="chat-contacts">
              <label className="chat-list-search">
                <Icon name="search" size={15} />
                <input
                  aria-label="Tìm cuộc trò chuyện"
                  type="search"
                  placeholder="Tìm cuộc trò chuyện…"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                />
              </label>
              <div className="chat-contact-list" aria-label="Trò chuyện gần đây">
                {contacts.data
                  ?.filter((item) =>
                    (item.username + ' ' + (item.displayName ?? ''))
                      .toLocaleLowerCase()
                      .includes(filter.toLocaleLowerCase()),
                  )
                  .map((item) => (
                    <button
                      type="button"
                      key={item.username}
                      aria-pressed={item.username === peer}
                      onClick={() => {
                        setError('')
                        setParams({ voi: item.username })
                      }}
                    >
                      <ContactAvatar contact={item} />
                      <span>
                        <strong>{item.displayName || '@' + item.username}</strong>
                        <small>
                          {item.outgoing && 'Bạn: '}
                          {item.revoked ? 'Đã thu hồi tin nhắn' : item.body}
                        </small>
                      </span>
                      <time>
                        {new Date(item.sentAt).toLocaleDateString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </time>
                    </button>
                  ))}
              </div>
              {contacts.error && (
                <p className="error" role="alert">
                  {contacts.error.message}
                </p>
              )}
              <NavLink className="chat-directory-link" to="/ung-vien">
                Tìm hồ sơ cho phép liên hệ
              </NavLink>
            </aside>
            <div className="chat-conversation">
              {peer && peer !== me && validUsername(peer) ? (
                <>
                  <header className="chat-header">
                    <ContactAvatar
                      contact={contact.data ?? { username: peer, displayName: null, hasAvatar: false }}
                    />
                    <div>
                      <h2>{contact.data?.displayName || `Trò chuyện với @${peer}`}</h2>
                      <small>@{peer}</small>
                      <div className="chat-links">
                        {contact.data?.phone && (
                          <a href={'tel:' + contact.data.phone}>{contact.data.phone}</a>
                        )}
                        {contact.data?.zalo && <span>Zalo {contact.data.zalo}</span>}
                        {contact.data?.facebook && (
                          <a href={contact.data.facebook} rel="noreferrer" target="_blank">
                            Facebook
                          </a>
                        )}
                      </div>
                    </div>
                    <small role="status">{online ? t('Đã kết nối') : 'Đang kết nối…'}</small>
                  </header>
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
                        {editing?.id === message.id && !message.revoked ? (
                          <form
                            className="message-editor"
                            onSubmit={(event) => {
                              event.preventDefault()
                              void changeMessage('edit', message, editing.text)
                            }}
                          >
                            <textarea
                              aria-label="Nội dung chỉnh sửa"
                              value={editing.text}
                              maxLength={1000}
                              required
                              onChange={(event) => setEditing({ id: message.id, text: event.target.value })}
                            />
                            <div className="message-actions">
                              <button type="submit" disabled={changing || !editing.text.trim()}>
                                Lưu sửa
                              </button>
                              <button type="button" onClick={() => setEditing(undefined)}>
                                Hủy
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <span>{message.revoked ? 'Tin nhắn đã được thu hồi' : message.body}</span>
                            <small>
                              {new Date(message.sentAt).toLocaleString('vi-VN', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })}
                              {message.editedAt && !message.revoked && ' · Đã sửa'}
                            </small>
                            <div className="message-actions">
                              {!message.revoked && message.sender === me && (
                                <>
                                  <button
                                    type="button"
                                    disabled={changing}
                                    onClick={() => setEditing({ id: message.id, text: message.body })}
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    disabled={changing}
                                    onClick={() => void changeMessage('retract', message)}
                                  >
                                    {t('Thu hồi')}
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                disabled={changing}
                                onClick={() => void changeMessage('hide', message)}
                              >
                                Xóa phía tôi
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <form
                    className="chat-compose"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const text = draft.trim()
                      if (
                        !canSend ||
                        !text ||
                        pending.current ||
                        socket.current?.readyState !== WebSocket.OPEN
                      )
                        return
                      if (retry.current?.peer !== peer || retry.current.text !== text) {
                        retry.current = { peer, text, clientId: crypto.randomUUID() }
                      }
                      pending.current = {
                        ...retry.current,
                        timer: window.setTimeout(() => {
                          pending.current = null
                          setSending(false)
                          setError('Chưa nhận được xác nhận gửi. Kiểm tra cuộc trò chuyện trước khi gửi lại.')
                        }, 7000),
                      }
                      socket.current.send(
                        JSON.stringify({ to: peer, text, clientId: retry.current.clientId }),
                      )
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
                    <button
                      type="submit"
                      className="primary-button"
                      disabled={!online || sending || !canSend}
                    >
                      {sending ? 'Đang gửi…' : t('Gửi')}
                    </button>
                  </form>
                  {!canSend && (
                    <p className="chat-compose-notice">
                      {!preferences.data?.contactable
                        ? 'Bật cho phép liên hệ trong tài khoản để gửi tin nhắn.'
                        : 'Tài khoản này hiện chưa cho phép nhận tin nhắn.'}
                    </p>
                  )}
                </>
              ) : (
                <p className="chat-placeholder">Chọn một cuộc trò chuyện hoặc mở hồ sơ cho phép liên hệ.</p>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
