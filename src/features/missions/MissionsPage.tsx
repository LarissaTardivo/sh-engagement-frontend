import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navbar } from '../../shared/components/Navbar'
import { Button } from '../../shared/components/Button'
import { Input } from '../../shared/components/Input'
import { Modal } from '../../shared/components/Modal'
import {
  createMission,
  deleteMission,
  getApiErrorMessage,
  getMissions,
  updateMission,
  type Mission,
} from '../../shared/lib/api'
import { useAuth } from '../auth/authContext'

function invalidateMissions(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['missions'] })
  qc.invalidateQueries({ queryKey: ['public', 'missions'] })
}

function MissionForm({ mission, onDone }: { mission: Mission | null; onDone: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(mission?.name ?? '')
  const [code, setCode] = useState(mission?.code ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () => (mission ? updateMission(mission.id, { name, code }) : createMission({ name, code })),
    onSuccess: () => { invalidateMissions(qc); onDone() },
    onError: (err) => setError(getApiErrorMessage(err, 'Não foi possível salvar a missão.')),
  })

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); setError(null); save.mutate() }}
      className="space-y-4"
    >
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} placeholder="Guarulhos" required autoFocus />
      <Input
        label="Sigla"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="GRU"
        maxLength={10}
        required
      />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onDone}>Cancelar</Button>
        <Button type="submit" loading={save.isPending}>{mission ? 'Salvar' : 'Criar missão'}</Button>
      </div>
    </form>
  )
}

export function MissionsPage() {
  const { isSuperAdmin } = useAuth()
  const qc = useQueryClient()
  const { data: missions, isLoading, isError } = useQuery({ queryKey: ['missions'], queryFn: getMissions })
  const [editing, setEditing] = useState<Mission | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const remove = useMutation({
    mutationFn: deleteMission,
    onSuccess: () => invalidateMissions(qc),
    onError: (err) => setDeleteError(getApiErrorMessage(err, 'Não foi possível excluir a missão.')),
  })

  if (!isSuperAdmin) return <Navigate to="/admin" replace />

  const openForm = (mission: Mission | null) => { setEditing(mission); setFormOpen(true) }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Missões</h1>
            <p className="text-sm text-gray-500">Cada missão tem seus eventos, equipes, células e administradores.</p>
          </div>
          <Button onClick={() => openForm(null)}>Nova missão</Button>
        </div>

        {deleteError && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{deleteError}</div>
        )}
        {isLoading && <p className="text-sm text-gray-500">Carregando...</p>}
        {isError && <p className="text-sm text-red-600">Erro ao carregar missões.</p>}

        {missions && missions.length === 0 && (
          <p className="text-sm text-gray-500">Nenhuma missão cadastrada.</p>
        )}

        {missions && missions.length > 0 && (
          <ul className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {missions.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex shrink-0 items-center rounded-md bg-indigo-100 px-2 py-1 text-xs font-bold text-indigo-700">
                    {m.code}
                  </span>
                  <span className="text-sm font-medium text-gray-900 truncate">{m.name}</span>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button variant="secondary" size="sm" onClick={() => openForm(m)}>Editar</Button>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={remove.isPending && remove.variables === m.id}
                    onClick={() => {
                      if (!window.confirm(`Excluir a missão "${m.name}"? Só é possível se ela estiver vazia.`)) return
                      setDeleteError(null)
                      remove.mutate(m.id)
                    }}
                  >
                    Excluir
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar missão' : 'Nova missão'}>
        {formOpen && <MissionForm mission={editing} onDone={() => setFormOpen(false)} />}
      </Modal>
    </div>
  )
}
