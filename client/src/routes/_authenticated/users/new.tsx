import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { AddUserPage } from '@/features/users/add-user-page'

export const Route = createFileRoute('/_authenticated/users/new')({
  beforeLoad: () => {
    const user = useAuthStore.getState().auth.user
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/403' })
    }
  },
  component: AddUserPage,
})
