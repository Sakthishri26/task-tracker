import { createFileRoute } from '@tanstack/react-router'
import { CreateTaskPage } from '@/features/tasks/create-task-page'

export const Route = createFileRoute('/_authenticated/tasks/$taskId/edit')({
  component: function TaskEditPage() {
    const { taskId } = Route.useParams()
    return <CreateTaskPage taskId={taskId} />
  },
})
