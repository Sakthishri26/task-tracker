import { useSearch } from '@tanstack/react-router'
import { ResetPassword } from '.'

export function ResetPasswordRoute() {
  const { token } = useSearch({ from: '/(auth)/reset-password' })

  return <ResetPassword token={token} />
}
