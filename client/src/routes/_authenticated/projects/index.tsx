import { createFileRoute, Navigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { Projects } from '@/features/projects'

function ProjectsGuard() {
  const { auth } = useAuthStore()
  const isAdmin = auth.user?.role === 'ADMIN'

  const { data: projects = [], isLoading } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
    enabled: !isAdmin,
  })

  if (!isAdmin && isLoading) return null

  const isLead =
    !isAdmin &&
    projects.some((p) => (p.lead?._id || p.lead) === auth.user?.id)

  if (!isAdmin && !isLead) {
    return <Navigate to='/403' replace />
  }

  return <Projects />
}

export const Route = createFileRoute('/_authenticated/projects/')({
  component: ProjectsGuard,
})
