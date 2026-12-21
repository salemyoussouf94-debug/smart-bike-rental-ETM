
import axios from 'axios'

export const TOKEN_KEY = 'smartbike_token'

const CACHE_PREFIX = 'smartbike_offline_'
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
})

export function clearOfflineCache() {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(CACHE_PREFIX))
      .forEach((key) => sessionStorage.removeItem(key))
  } catch {
    // Storage may be unavailable.
  }
}

function isCacheable(config) {
  if (config?.method?.toLowerCase() !== 'get') {
    return false
  }

  const url = config.url?.split('?')[0] || ''

  return (
    /^\/stations(?:\/\d+)?(?:\/bikes)?$/.test(url) ||
    /^\/bikes(?:\/\d+)?$/.test(url) ||
    url === '/rentals/me' ||
    url === '/rentals/history' ||
    url === '/users/me' ||
    url === '/users/me/stats'
  )
}

async function getCacheKey(config, token) {
  if (!token) return null

  const buffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token),
  )

  const sessionId = Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

  return (
    CACHE_PREFIX +
    sessionId +
    '_' +
    api.getUri(config)
  )
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  async (response) => {
    const token = localStorage.getItem(TOKEN_KEY)

    if (token && isCacheable(response.config)) {
      try {
        const requestToken =
          response.config.headers.Authorization

        if (requestToken === `Bearer ${token}`) {
          const key = await getCacheKey(
            response.config,
            token,
          )

          if (localStorage.getItem(TOKEN_KEY) === token) {
            sessionStorage.setItem(
              key,
              JSON.stringify({
                data: response.data,
                savedAt: Date.now(),
              }),
            )
          }
        }
      } catch {
        // Cache failure must not interrupt online requests.
      }
    }

    return response
  },

  async (error) => {
    const url = error.config?.url

    const isAuthRequest =
      url === '/auth/login' ||
      url === '/auth/register'

    if (
      error.response?.status === 401 &&
      !isAuthRequest
    ) {
      clearOfflineCache()
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event('auth-expired'))

      return Promise.reject(error)
    }

    const networkFailure =
      !error.response &&
      (
        error.code === 'ERR_NETWORK' ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT'
      )

    if (
      networkFailure &&
      isCacheable(error.config)
    ) {
      const token = localStorage.getItem(TOKEN_KEY)

      try {
        if (
          token &&
          error.config.headers.Authorization ===
            `Bearer ${token}`
        ) {
          const key = await getCacheKey(
            error.config,
            token,
          )

          const cached = sessionStorage.getItem(key)

          if (
            cached &&
            localStorage.getItem(TOKEN_KEY) === token
          ) {
            const entry = JSON.parse(cached)

            if (
              Date.now() - entry.savedAt <= CACHE_MAX_AGE
            ) {
              window.dispatchEvent(
                new Event('offline-data-used'),
              )

              return {
                data: entry.data,
                status: 200,
                statusText: 'Cached offline data',
                headers: {},
                config: error.config,
                fromCache: true,
                cachedAt: entry.savedAt,
              }
            }

            sessionStorage.removeItem(key)
          }
        }
      } catch {
        // No usable offline cache.
      }
    }

    return Promise.reject(error)
  },
)

export default api
