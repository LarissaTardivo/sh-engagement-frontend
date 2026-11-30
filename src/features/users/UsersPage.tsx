import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Navbar } from '../../shared/components/Navbar'
import { Button } from '../../shared/components/Button'
import { Input } from '../../shared/components/Input'
import { Modal } from '../../shared/components/Modal'
import { getApiErrorMessage, type UserRole } from '../../shared/lib/api'
import { useAuth } from '../auth/authContext'
import { useCreateUser, useDeleteUser, useUsers } from './useUsers'

const MIN_PASSWORD_LENGTH = 8

const selectClass =
  'block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
      {message}
    </div>
  )
}

function CreateUserForm({ onDone }: { onDone: () => void }) {
  const createUser = useCreateUser()
  const { isSuperAdmin, missions, activeMission } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('MISSION_ADMIN')
  const [missionId, setMissionId] = useState(activeMission?.id ?? '')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
      return
    }
    createUser.mutate(
      isSuperAdmin
        ? { name, email, password, role, missionId: role === 'MISSION_ADMIN' ? missionId : null }
        : { name, email, password },
      {
        onSuccess: onDone,
        onError: (err) => setError(getApiErrorMessage(err, 'Não foi possível criar o usuário.')),
      }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <ErrorBox message={error} />}
      <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Input
        label="Senha"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
        autoComplete="new-password"
        required
      />
      {isSuperAdmin ? (
        <>
          <div>
            <label htmlFor="user-role" className="block text-sm font-medium text-gray-700 mb-1">Papel</label>
            <select
              id="user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className={selectClass}
            >
              <option value="MISSION_ADMIN">Admin de missão</option>
              <option value="SUPER_ADMIN">Super admin (todas as missões)</option>
            </select>
          </div>
          {role === 'MISSION_ADMIN' && (
            <div>
              <label htmlFor="user-mission" className="block text-sm font-medium text-gray-700 mb-1">Missão</label>
              <select
                id="user-mission"
                value={missionId}
                onChange={(e) => setMissionId(e.target.value)}
                className={selectClass}
                required
              >
                <option value="" disabled>Selecione...</option>
                {missions.map((m) => <option key={m.id} value={m.id}>{m.code} — {m.name}</option>)}
              </select>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-gray-500">
          O novo usuário será administrador da missão <strong>{activeMission?.name}</strong>.
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onDone}>Cancelar</Button>
        <Button type="submit" loading={createUser.isPending}>Criar usuário</Button>
      </div>
    </form>
  )
}

/** Gestão de usuários — só para o super admin. */
export function UsersPage() {
  const { user: currentUser, isSuperAdmin } = useAuth()
  const { data: users, isLoading, isError } = useUsers()
  const deleteUser = useDeleteUser()
  const [createOpen, setCreateOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (!isSuperAdmin) return <Navigate to="/admin" replace />

  const handleDelete = (id: string, name: string) => {
    if (!window.confirm(`Deseja excluir o usuário "${name}"? Ele perderá o acesso imediatamente.`)) return
    setDeleteError(null)
    deleteUser.mutate(id, {
      onError: (err) => setDeleteError(getApiErrorMessage(err, 'Não foi possível excluir o usuário.')),
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Usuários</h1>
            <p className="text-sm text-gray-500">Pessoas com acesso à área administrativa.</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>Novo usuário</Button>
        </div>

        {deleteError && <div className="mb-4"><ErrorBox message={deleteError} /></div>}

        {isLoading && <p className="text-sm text-gray-500">Carregando...</p>}
        {isError && <ErrorBox message="Erro ao carregar usuários." />}

        {users && (
          <ul className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {users.map((u) => {
              const isMe = u.id === currentUser?.id
              return (
                <li key={u.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {u.name}
                      {isMe && <span className="ml-2 text-xs font-normal text-indigo-600">(você)</span>}
                    </p>
                    <p className="text-sm text-gray-500 truncate">{u.email}</p>
                    <p className="mt-1">
                      {u.role === 'SUPER_ADMIN' ? (
                        <span className="inline-flex items-center rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                          Super admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                          Admin {u.mission?.code ?? ''}
                        </span>
                      )}
                    </p>
                  </div>
                  {!isMe && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(u.id, u.name)}
                      loading={deleteUser.isPending && deleteUser.variables === u.id}
                    >
                      Excluir
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </main>

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Novo usuário">
        {createOpen && <CreateUserForm onDone={() => setCreateOpen(false)} />}
      </Modal>
    </div>
  )
}
