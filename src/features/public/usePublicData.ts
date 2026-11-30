import { useQuery } from '@tanstack/react-query'
import {
  getCellsWithParticipants,
  getEvents,
  getMissions,
  getPrayerGroupsWithParticipants,
  searchPublic,
} from '../../shared/lib/api'

// Chaves próprias ('public', ...) para não misturar com o cache do painel admin,
// que é filtrado pela missão ativa.

export function usePublicMissions() {
  return useQuery({ queryKey: ['public', 'missions'], queryFn: getMissions })
}

/** Eventos são gerais (não pertencem a uma missão). */
export function usePublicEvents() {
  return useQuery({
    queryKey: ['public', 'events'],
    queryFn: () => getEvents(),
  })
}

export function usePublicSearch(q: string, eventId?: string, missionId?: string) {
  return useQuery({
    queryKey: ['public', 'search', q, eventId, missionId],
    queryFn: () => searchPublic(q, eventId, missionId),
  })
}

export function usePublicCells(missionId?: string) {
  return useQuery({
    queryKey: ['public', 'cells', missionId],
    queryFn: () => getCellsWithParticipants(missionId),
  })
}

export function usePublicPrayerGroups(missionId?: string) {
  return useQuery({
    queryKey: ['public', 'prayerGroups', missionId],
    queryFn: () => getPrayerGroupsWithParticipants(missionId),
  })
}
