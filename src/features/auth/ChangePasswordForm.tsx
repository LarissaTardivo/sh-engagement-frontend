import { useState } from 'react'
import { Button } from '../../shared/components/Button'
import { Input } from '../../shared/components/Input'
import { getApiErrorMessage } from '../../shared/lib/api'
import { useChangePassword } from '../users/useUsers'

const MIN_PASSWORD_LENGTH = 8

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
      {message}
    </div>
  )
}

/** Formulário para o usuário logado trocar a própria senha. */
export function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const changePassword = useChangePassword()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`A nova senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
      return
    }
    if (newPassword !== confirm) {
      setError('A confirmação não confere com a nova senha.')
      return
    }
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => setSuccess(true),
        onError: (err) => setError(getApiErrorMessage(err, 'Não foi possível alterar a senha.')),
      }
    )
  }

  if (success) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-green-700">Senha alterada com sucesso.</p>
        <div className="flex justify-end">
          <Button onClick={onDone}>Fechar</Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <ErrorBox message={error} />}
      <Input
        label="Senha atual"
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        autoComplete="current-password"
        required
        autoFocus
      />
      <Input
        label="Nova senha"
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        autoComplete="new-password"
        required
      />
      <Input
        label="Confirmar nova senha"
        type="password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        autoComplete="new-password"
        required
      />
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onDone}>Cancelar</Button>
        <Button type="submit" loading={changePassword.isPending}>Alterar senha</Button>
      </div>
    </form>
  )
}

