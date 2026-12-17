import { createFileRoute } from '@tanstack/react-router'
import { ProjectHealthDetail } from '@/features/project-health-report/detail'

function RouteComponent() {
  const { projectId } = Route.useParams()
  return <ProjectHealthDetail projectId={projectId} />
}

export const Route = createFileRoute('/_authenticated/project-health-report/$projectId')({
  component: RouteComponent,
})
