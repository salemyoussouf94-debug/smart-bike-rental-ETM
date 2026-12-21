import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { jwtDecode } from 'jwt-decode'
import api, { TOKEN_KEY, clearOfflineCache } from '../api/client'

const AuthContext = createContext(null)

function readSession(token) {
  if (!token) return null

  try {
    const claims = jwtDecode(token)

    if (
      !Number.isFinite(claims.exp) ||
      claims.exp * 1000 <= Date.now() ||
      !claims.sub ||
      !['rider', 'admin'].includes(claims.role)
    ) {
      return null
    }

    return {
      userId: claims.sub,
      role: claims.role,
      expiresAt: claims.exp * 1000,
    }
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    readSession(localStorage.getItem(TOKEN_KEY)),
  )

  const logout = useCallback(() => {
    clearOfflineCache()
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', {
      email,
      password,
    })

    const session = readSession(data.token)

    if (!session) {
      throw new Error('The server returned an invalid session.')
    }

    clearOfflineCache()
    localStorage.setItem(TOKEN_KEY, data.token)
    setUser(session)
    return session
  }

  useEffect(() => {
    window.addEventListener('auth-expired', logout)

    return () => {
      window.removeEventListener('auth-expired', logout)
    }
  }, [logout])

  useEffect(() => {
    if (!user) return

    const timer = window.setTimeout(
      logout,
      Math.max(0, user.expiresAt - Date.now()),
    )

    return () => window.clearTimeout(timer)
  }, [user, logout])

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }

  return context
}