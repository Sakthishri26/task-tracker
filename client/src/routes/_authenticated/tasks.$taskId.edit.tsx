import { createFileRoute } from '@tanstack/react-router'
import { CreateTaskPage } from '@/features/tasks/create-task-page'

function RouteComponent() {
  const { taskId } = Route.useParams()
  return <CreateTaskPage taskId={taskId} />
}

export const Route = createFileRoute('/_authenticated/tasks/$taskId/edit')({
  component: RouteComponent,
})
