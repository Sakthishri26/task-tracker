import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { Users } from '@/features/users'

export const Route = createFileRoute('/_authenticated/users/')({
  beforeLoad: () => {
    const user = useAuthStore.getState().auth.user
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/403' })
    }
  },
  component: Users,
})
