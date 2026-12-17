import { createFileRoute, redirect } from '@tanstack/react-router'
import { ActivityPage } from '@/features/activity'
import { useAuthStore } from '@/stores/auth-store'

export const Route = createFileRoute('/_authenticated/activity/')({
  beforeLoad: () => {
    const user = useAuthStore.getState().auth.user
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/403' })
    }
  },
  component: ActivityPage,
})
