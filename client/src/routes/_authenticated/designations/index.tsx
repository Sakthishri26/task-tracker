import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { Designations } from '@/features/designations'

export const Route = createFileRoute('/_authenticated/designations/')({
  beforeLoad: () => {
    const user = useAuthStore.getState().auth.user
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/403' })
    }
  },
  component: Designations,
})
