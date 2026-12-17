import { createFileRoute } from '@tanstack/react-router'
import { ReassignTaskPage } from '@/features/workload-planner/reassign-task-page'

function RouteComponent() {
  const { taskId } = Route.useParams()
  return <ReassignTaskPage taskId={taskId} />
}

export const Route = createFileRoute('/_authenticated/workload-planner/$taskId/reassign')({
  component: RouteComponent,
})
