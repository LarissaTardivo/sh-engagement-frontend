import axios from 'axios'

export type CommunityType = 'OBRA' | 'COMUNIDADE_VIDA' | 'COMUNIDADE_ALIANCA'

export interface Mission {
  id: string
  name: string
  code: string
}

export interface Event {
  id: string
  name: string
  description?: string | null
  createdAt: string
}

export interface Team {
  id: string
  name: string
  coordinatorName?: string | null
  whatsappLink?: string | null
  assignments?: string | null
  eventId: string
  createdAt: string
}

export interface Participant {
  id: string
  name: string
  communityType: CommunityType
  prayerGroup?: string | null
  cell?: string | null
  subscribed: boolean
  /** Missão da pessoa (equipes reúnem membros de várias missões) */
  missionId: string
  mission?: Mission
  teamId: string
}

export interface TeamWithParticipants extends Team {
  participants: Participant[]
  event?: { name: string }
}

export interface TeamWithCount extends Team {
  _count: { participants: number }
}

export interface EventWithTeams extends Event {
  teams: TeamWithCount[]
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api',
})

export const TOKEN_KEY = 'sh_token'
/** Missão em que o painel admin está trabalhando (ver authContext). */
export const ACTIVE_MISSION_KEY = 'sh_active_mission'
/** Disparado quando a API recusa o token (expirado, inválido ou usuário excluído). */
export const AUTH_EXPIRED_EVENT = 'sh:auth-expired'

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // No painel admin, tudo (listagens e criações) é feito na missão ativa.
  // A página pública não envia o header e vê todas as missões.
  const activeMission = localStorage.getItem(ACTIVE_MISSION_KEY)
  if (activeMission && window.location.pathname.startsWith('/admin')) {
    config.headers['X-Mission-Id'] = activeMission
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    return Promise.reject(error)
  }
)

/** Extrai a mensagem de erro enviada pelo backend ({ error: '...' }). */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const msg = (error.response?.data as { error?: string } | undefined)?.error
    if (msg) return msg
  }
  return fallback
}

export interface CellParticipant {
  id: string
  name: string
  communityType: CommunityType
  team: { name: string; eventId: string } | null
}

export interface Cell {
  id: string
  name: string
  category: string | null
  missionId: string
  mission?: Mission
  createdAt: string
}

export interface CellWithParticipants extends Cell {
  participants: CellParticipant[]
}

export interface PrayerGroupParticipant {
  id: string
  name: string
  communityType: CommunityType
  team: { name: string; eventId: string } | null
}

export interface PrayerGroup {
  id: string
  name: string
  category: string | null
  missionId: string
  mission?: Mission
  createdAt: string
}

export interface PrayerGroupWithParticipants extends PrayerGroup {
  participants: PrayerGroupParticipant[]
}

// Auth
export type UserRole = 'SUPER_ADMIN' | 'MISSION_ADMIN'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  missionId: string | null
  mission: Mission | null
  createdAt?: string
}

export async function login(email: string, password: string): Promise<{ token: string; user: User }> {
  const { data } = await api.post<{ token: string; user: User }>('/auth/login', { email, password })
  return data
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>('/auth/me')
  return data
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.post('/auth/change-password', { currentPassword, newPassword })
}

// Users
export async function getUsers(): Promise<User[]> {
  const { data } = await api.get<User[]>('/users')
  return data
}

export async function createUser(payload: {
  name: string
  email: string
  password: string
  role?: UserRole
  missionId?: string | null
}): Promise<User> {
  const { data } = await api.post<User>('/users', payload)
  return data
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/users/${id}`)
}

// Missions
export async function getMissions(): Promise<Mission[]> {
  const { data } = await api.get<Mission[]>('/missions')
  return data
}

export async function createMission(payload: { name: string; code: string }): Promise<Mission> {
  const { data } = await api.post<Mission>('/missions', payload)
  return data
}

export async function updateMission(id: string, payload: { name?: string; code?: string }): Promise<Mission> {
  const { data } = await api.patch<Mission>(`/missions/${id}`, payload)
  return data
}

export async function deleteMission(id: string): Promise<void> {
  await api.delete(`/missions/${id}`)
}

/** `missionId` explícito filtra por missão; sem ele, o painel usa a missão ativa e a página pública vê todas. */
function missionParams(missionId?: string) {
  return missionId ? { params: { missionId } } : undefined
}

// Events
export async function getEvents(): Promise<Event[]> {
  const { data } = await api.get<Event[]>('/events')
  return data
}

export async function createEvent(payload: { name: string; description?: string }): Promise<Event> {
  const { data } = await api.post<Event>('/events', payload)
  return data
}

export async function getEvent(id: string): Promise<EventWithTeams> {
  const { data } = await api.get<EventWithTeams>(`/events/${id}`)
  return data
}

export async function updateEvent(id: string, payload: { name?: string; description?: string }): Promise<Event> {
  const { data } = await api.patch<Event>(`/events/${id}`, payload)
  return data
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(`/events/${id}`)
}

// Teams
export async function getTeamsByEvent(eventId: string): Promise<Team[]> {
  const { data } = await api.get<Team[]>(`/events/${eventId}/teams`)
  return data
}

export async function createTeam(
  eventId: string,
  payload: { name: string; coordinatorName?: string; whatsappLink?: string; assignments?: string }
): Promise<Team> {
  const { data } = await api.post<Team>(`/events/${eventId}/teams`, payload)
  return data
}

export async function updateTeam(
  id: string,
  payload: { name?: string; coordinatorName?: string; whatsappLink?: string; assignments?: string }
): Promise<Team> {
  const { data } = await api.patch<Team>(`/teams/${id}`, payload)
  return data
}

export interface TeamWithEvent extends Team {
  event: { name: string }
}

export async function getAllTeams(): Promise<TeamWithEvent[]> {
  const { data } = await api.get<TeamWithEvent[]>('/teams')
  return data
}

export async function getTeam(id: string): Promise<Team & { participants: Participant[] }> {
  const { data } = await api.get<Team & { participants: Participant[] }>(`/teams/${id}`)
  return data
}

export async function deleteTeam(id: string): Promise<void> {
  await api.delete(`/teams/${id}`)
}

// Participants
export async function getParticipantsByTeam(teamId: string): Promise<Participant[]> {
  const { data } = await api.get<Participant[]>(`/teams/${teamId}/participants`)
  return data
}

export async function createParticipant(
  teamId: string,
  payload: {
    name: string
    communityType: CommunityType
    prayerGroup?: string
    cell?: string
  }
): Promise<Participant> {
  const { data } = await api.post<Participant>(`/teams/${teamId}/participants`, payload)
  return data
}

export async function createStandaloneParticipant(payload: {
  name: string
  communityType: CommunityType
  prayerGroup?: string
  cell?: string
}): Promise<Participant> {
  const { data } = await api.post<Participant>('/participants', payload)
  return data
}

export async function updateParticipant(
  id: string,
  payload: { name?: string; communityType?: CommunityType; prayerGroup?: string | null; cell?: string | null; subscribed?: boolean }
): Promise<Participant> {
  const { data } = await api.patch<Participant>(`/participants/${id}`, payload)
  return data
}

export async function removeParticipantFromGroup(id: string): Promise<void> {
  await api.delete(`/participants/${id}/group`)
}

export async function deleteParticipant(id: string): Promise<void> {
  await api.delete(`/participants/${id}`)
}

// Cells
export async function getCells(): Promise<Cell[]> {
  const { data } = await api.get<Cell[]>('/cells')
  return data
}
export async function getCellsWithParticipants(missionId?: string): Promise<CellWithParticipants[]> {
  const { data } = await api.get<CellWithParticipants[]>('/cells/with-participants', missionParams(missionId))
  return data
}
export async function createCell(name: string, category: string): Promise<Cell> {
  const { data } = await api.post<Cell>('/cells', { name, category })
  return data
}
export async function updateCell(id: string, payload: { name?: string; category?: string }): Promise<Cell> {
  const { data } = await api.patch<Cell>(`/cells/${id}`, payload)
  return data
}
export async function deleteCell(id: string): Promise<void> {
  await api.delete(`/cells/${id}`)
}

// Prayer Groups
export async function getPrayerGroups(): Promise<PrayerGroup[]> {
  const { data } = await api.get<PrayerGroup[]>('/prayer-groups')
  return data
}
export async function getPrayerGroupsWithParticipants(missionId?: string): Promise<PrayerGroupWithParticipants[]> {
  const { data } = await api.get<PrayerGroupWithParticipants[]>('/prayer-groups/with-participants', missionParams(missionId))
  return data
}
export async function createPrayerGroup(name: string, category: string): Promise<PrayerGroup> {
  const { data } = await api.post<PrayerGroup>('/prayer-groups', { name, category })
  return data
}
export async function updatePrayerGroup(id: string, payload: { name?: string; category?: string }): Promise<PrayerGroup> {
  const { data } = await api.patch<PrayerGroup>(`/prayer-groups/${id}`, payload)
  return data
}
export async function deletePrayerGroup(id: string): Promise<void> {
  await api.delete(`/prayer-groups/${id}`)
}

// Public search
export async function searchPublic(
  q: string,
  eventId?: string,
  missionId?: string
): Promise<{ teams: TeamWithParticipants[] }> {
  const params: Record<string, string> = { q }
  if (eventId) params.eventId = eventId
  if (missionId) params.missionId = missionId
  const { data } = await api.get<{ teams: TeamWithParticipants[] }>('/public/search', { params })
  return data
}

export default api
