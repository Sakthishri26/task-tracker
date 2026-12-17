import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { ProjectFormPage } from '@/features/projects/project-form-page'

export const Route = createFileRoute(
  '/_authenticated/projects/$projectId/edit'
)({
  beforeLoad: () => {
    const user = useAuthStore.getState().auth.user
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/403' })
    }
  },
  component: function ProjectEditPage() {
    const { projectId } = Route.useParams()
    return <ProjectFormPage projectId={projectId} />
  },
})
