import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ACTIVE_MISSION_KEY,
  AUTH_EXPIRED_EVENT,
  TOKEN_KEY,
  getMe,
  getMissions,
  type Mission,
  type User,
} from '../../shared/lib/api'

interface AuthContextValue {
  isAuthenticated: boolean
  /** true enquanto valida o token salvo ao abrir o app */
  isLoading: boolean
  user: User | null
  isSuperAdmin: boolean
  /** Missão em que o painel está trabalhando (fixa para admin de missão; escolhida pelo super admin) */
  activeMission: Mission | null
  /** Missões que o usuário pode selecionar (todas para o super admin) */
  missions: Mission[]
  setActiveMissionId: (id: string) => void
  login: (token: string, user: User) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readStorage(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readStorage(TOKEN_KEY))
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() => !!readStorage(TOKEN_KEY))
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(() => readStorage(ACTIVE_MISSION_KEY))
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'

  const { data: allMissions = [], isLoading: missionsLoading } = useQuery({
    queryKey: ['missions'],
    queryFn: getMissions,
    enabled: isSuperAdmin,
  })

  const missions = useMemo<Mission[]>(() => {
    if (!user) return []
    if (isSuperAdmin) return allMissions
    return user.mission ? [user.mission] : []
  }, [user, isSuperAdmin, allMissions])

  const activeMission = useMemo<Mission | null>(() => {
    if (!user) return null
    const mission = isSuperAdmin
      ? missions.find((m) => m.id === selectedMissionId) ?? missions[0] ?? null
      : user.mission
    // O interceptor do axios lê a missão ativa do localStorage. Gravado aqui (e não
    // num useEffect) para já valer nas consultas que as telas filhas disparam.
    try {
      if (mission) localStorage.setItem(ACTIVE_MISSION_KEY, mission.id)
      else localStorage.removeItem(ACTIVE_MISSION_KEY)
    } catch { /* storage indisponível */ }
    return mission
  }, [user, isSuperAdmin, missions, selectedMissionId])

  const setActiveMissionId = useCallback((id: string) => {
    try { localStorage.setItem(ACTIVE_MISSION_KEY, id) } catch { /* ignore */ }
    setSelectedMissionId(id)
    // Dados do painel são da missão ativa. resetQueries (e não removeQueries) para que as
    // telas já abertas busquem de novo na hora, com a nova missão no header.
    queryClient.resetQueries({ predicate: (q) => q.queryKey[0] !== 'public' && q.queryKey[0] !== 'missions' })
  }, [queryClient])

  const clearSession = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(ACTIVE_MISSION_KEY)
    } catch { /* ignore */ }
    setToken(null)
    setUser(null)
    setSelectedMissionId(null)
    setIsLoading(false)
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'public' })
  }, [queryClient])

  const login = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem(TOKEN_KEY, newToken)
    if (newUser.missionId) localStorage.setItem(ACTIVE_MISSION_KEY, newUser.missionId)
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'public' })
    setSelectedMissionId(newUser.missionId)
    setToken(newToken)
    setUser(newUser)
    setIsLoading(false)
  }, [queryClient])

  const logout = useCallback(() => {
    clearSession()
    navigate('/admin/login', { replace: true })
  }, [clearSession, navigate])

  // Valida o token salvo ao abrir o app
  useEffect(() => {
    if (!token || user) return
    let cancelled = false
    getMe()
      .then((me) => { if (!cancelled) setUser(me) })
      .catch(() => { if (!cancelled) clearSession() })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [token, user, clearSession])

  // Token expirado/inválido em qualquer chamada → volta para o login
  useEffect(() => {
    const onExpired = () => {
      clearSession()
      navigate('/admin/login', { replace: true })
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [clearSession, navigate])

  const value = useMemo(
    () => ({
      isAuthenticated: !!token,
      // Super admin: espera a lista de missões para saber a missão ativa
      isLoading: isLoading || (isSuperAdmin && missionsLoading),
      user,
      isSuperAdmin,
      activeMission,
      missions,
      setActiveMissionId,
      login,
      logout,
    }),
    [token, isLoading, missionsLoading, user, isSuperAdmin, activeMission, missions, setActiveMissionId, login, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
