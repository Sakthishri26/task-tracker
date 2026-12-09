import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { DesignationFormPage } from '@/features/designations/designation-form-page'

export const Route = createFileRoute(
  '/_authenticated/designations/$designationId/edit'
)({
  beforeLoad: () => {
    const user = useAuthStore.getState().auth.user
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/403' })
    }
  },
  component: function DesignationEditPage() {
    const { designationId } = Route.useParams()
    return <DesignationFormPage designationId={designationId} />
  },
})
