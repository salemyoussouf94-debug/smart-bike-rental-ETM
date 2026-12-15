import axios from 'axios'

export const TOKEN_KEY = 'smartbike_token'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url
    const isAuthRequest =
      url === '/auth/login' || url === '/auth/register'

    if (error.response?.status === 401 && !isAuthRequest) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event('auth-expired'))
    }

    return Promise.reject(error)
  },
)

export default api