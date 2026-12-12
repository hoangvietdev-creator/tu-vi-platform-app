import { useQuery } from '@tanstack/react-query'

export interface Profile {
  username: string
  displayName: string | null
  birthDate: string | null
  birthTime: string | null
  birthGender: 'MALE' | 'FEMALE' | null
  consentAt: string | null
}
export const accountKey = ['account-session']
export const usernamePattern = '[a-z0-9_]{3,32}'
export const validUsername = (name: string) => new RegExp('^' + usernamePattern + '$').test(name)

export async function getChat<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/v1/chat/' + route, init)
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new Error(
      problem?.detail ??
        {
          401: 'Phiên đăng nhập chưa hợp lệ.',
          403: 'Phiên làm việc chưa hợp lệ. Hãy tải lại trang.',
          429: 'Quá nhiều yêu cầu. Vui lòng chờ rồi thử lại.',
        }[response.status] ??
        'Dịch vụ tài khoản đang bận.',
    )
  }
  return (response.status === 204 || response.status === 201 ? undefined : await response.json()) as T
}
export function useAccount() {
  return useQuery({
    queryKey: accountKey,
    queryFn: async ({ signal }) => (await getChat<Profile | undefined>('session', { signal })) ?? null,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    refetchInterval: 45_000,
  })
}
export async function postChat<T = void>(route: string, body?: URLSearchParams | object) {
  const csrf = await getChat<{ token: string }>('csrf')
  return getChat<T>(route, {
    method: 'POST',
    headers: {
      'X-CSRF-TOKEN': csrf.token,
      ...(body instanceof URLSearchParams ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body instanceof URLSearchParams ? body : body ? JSON.stringify(body) : undefined,
  })
}

export interface AccountPreferences {
  recoveryEmail: string | null
  facebook: string | null
  zalo: string | null
  phone: string | null
  contactable: boolean
  hasAvatar: boolean
  admin: boolean
}

export function usePreferences(owner?: string) {
  return useQuery({
    queryKey: ['account-preferences', owner],
    enabled: Boolean(owner),
    queryFn: ({ signal }) => getChat<AccountPreferences>('preferences', { signal }),
  })
}

export interface Contact {
  username: string
  displayName: string | null
  hasAvatar: boolean
}
