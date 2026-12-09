import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { DesignationFormPage } from '@/features/designations/designation-form-page'

export const Route = createFileRoute('/_authenticated/designations/new')({
  beforeLoad: () => {
    const user = useAuthStore.getState().auth.user
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/403' })
    }
  },
  component: () => <DesignationFormPage />,
})
