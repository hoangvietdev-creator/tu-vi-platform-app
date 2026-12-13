import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getChat, postChat, useAccount, usePreferences } from './account-api'

interface ManagedAccount {
  username: string
  displayName: string | null
  enabled: boolean
  platformAdmin: boolean
  contactable: boolean
}

const modules = {
  TU_VI: 'Tử Vi',
  BAT_TU: 'Bát Tự',
  CAN_XUONG: 'Cân Xương',
  SAO_HAN: 'Sao hạn',
  DAI_TIEU_HAN: 'Đại hạn và Tiểu hạn',
}
interface Article {
  id: number
  version: number
  module: keyof typeof modules
  title: string
  source: string
  content: string
  updatedBy: string
  updatedAt: string
}

export function AdminScreen() {
  const owner = useAccount().data?.username
  const preferences = usePreferences(owner)
  const enabled = preferences.data?.admin === true
  const cache = useQueryClient()
  const [tab, setTab] = useState<'accounts' | 'knowledge'>('accounts')
  const [name, setName] = useState('')
  const [editor, setEditor] = useState<Article>()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const accounts = useQuery({
    queryKey: ['admin', owner, 'accounts', name],
    enabled: enabled && tab === 'accounts',
    queryFn: ({ signal }) =>
      getChat<ManagedAccount[]>('admin/accounts?name=' + encodeURIComponent(name), { signal }),
  })
  const articles = useQuery({
    queryKey: ['admin', owner, 'knowledge'],
    enabled: enabled && tab === 'knowledge',
    queryFn: ({ signal }) => getChat<Article[]>('admin/knowledge', { signal }),
  })

  async function update(route: string, body: object, result: string) {
    setPending(true)
    setMessage('')
    setError('')
    try {
      await postChat(route, body)
      await cache.invalidateQueries({ queryKey: ['admin', owner, tab] })
      setMessage(result)
      return true
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Chưa lưu được thay đổi.')
      return false
    } finally {
      setPending(false)
    }
  }
  if (preferences.isPending) return <p role="status">Đang kiểm tra quyền…</p>
  if (!enabled) return <p role="alert">Cần quyền quản trị.</p>

  return (
    <div className="platform-stack">
      <nav className="chart-actions" aria-label="Quản trị">
        {(
          [
            ['accounts', 'Tài khoản'],
            ['knowledge', 'Kho tri thức'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? 'primary-button' : 'secondary-button'}
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id)
              setError('')
              setMessage('')
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {(error || accounts.error || articles.error) && (
        <p className="error" role="alert">
          {error || accounts.error?.message || articles.error?.message}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {tab === 'accounts' && (
        <section className="panel search-panel">
          <form
            className="chart-actions"
            onSubmit={(event) => {
              event.preventDefault()
              setName(String(new FormData(event.currentTarget).get('name')).trim())
            }}
          >
            <label>
              Tìm tài khoản <input name="name" type="search" maxLength={80} />
            </label>
            <button className="secondary-button">Tìm</button>
          </form>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {accounts.data?.map((item) => (
                  <tr key={item.username}>
                    <th scope="row">
                      {item.displayName || item.username} · @{item.username}
                    </th>
                    <td>
                      {item.platformAdmin ? 'Quản trị viên' : item.enabled ? 'Đang hoạt động' : 'Đã khóa'}
                    </td>
                    <td>
                      {!item.platformAdmin && (
                        <button
                          className="secondary-button"
                          disabled={pending}
                          onClick={() => {
                            if (
                              item.enabled &&
                              !window.confirm(`Khóa tài khoản @${item.username} và thu hồi phiên hiện tại?`)
                            )
                              return
                            void update(
                              `admin/accounts/${item.username}`,
                              { enabled: !item.enabled },
                              'Đã cập nhật trạng thái tài khoản.',
                            )
                          }}
                        >
                          {item.enabled ? 'Khóa' : 'Mở khóa'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {tab === 'knowledge' && (
        <section className="panel search-panel knowledge-layout">
          <div>
            <h2>Tài liệu tri thức</h2>
            <p>Mỗi mục ghi nguồn và phiên bản. Dữ liệu dùng để biên soạn corpus luận giải.</p>
            <div className="chart-actions">
              <button className="secondary-button" onClick={() => setEditor(undefined)}>
                Thêm mục
              </button>
              <button
                className="secondary-button"
                disabled={!articles.data?.length}
                onClick={() => {
                  const lines =
                    articles.data?.map(({ module, title, source, content, version }) =>
                      JSON.stringify({ module, title, source, content, version }),
                    ) ?? []
                  const file = new Blob([lines.join('\n') + '\n'], { type: 'application/x-ndjson' })
                  const url = URL.createObjectURL(file)
                  const link = document.createElement('a')
                  link.href = url
                  link.download = 'tuvi-tri-thuc.jsonl'
                  link.click()
                  window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
                }}
              >
                Tải danh sách JSONL
              </button>
            </div>
            <ul>
              {articles.data?.map((entry) => (
                <li key={entry.id}>
                  <button className="secondary-button" onClick={() => setEditor(entry)}>
                    {entry.title} · v{entry.version}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <form
            className="account-form"
            key={editor?.id ?? 'new'}
            onSubmit={(event) => {
              event.preventDefault()
              const form = event.currentTarget
              const data = new FormData(form)
              void update(
                'admin/knowledge',
                {
                  id: editor?.id,
                  version: editor?.version,
                  module: data.get('module'),
                  title: data.get('title'),
                  source: data.get('source'),
                  content: data.get('content'),
                },
                'Đã lưu mục tri thức.',
              ).then((saved) => {
                if (saved) {
                  setEditor(undefined)
                  form.reset()
                }
              })
            }}
          >
            <label>
              Phân hệ{' '}
              <select name="module" defaultValue={editor?.module}>
                {Object.entries(modules).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tên mục <input name="title" defaultValue={editor?.title} required maxLength={120} />
            </label>
            <label>
              Nguồn <input name="source" defaultValue={editor?.source} required maxLength={240} />
            </label>
            <label>
              Nội dung{' '}
              <textarea name="content" defaultValue={editor?.content} required maxLength={6000} rows={7} />
            </label>
            <button className="primary-button" disabled={pending}>
              Lưu tri thức
            </button>
          </form>
        </section>
      )}
    </div>
  )
}
