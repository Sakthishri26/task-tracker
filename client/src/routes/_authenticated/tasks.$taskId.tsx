import { createFileRoute } from '@tanstack/react-router'
import { TaskDetailsSheet } from '@/features/tasks/components/task-details-sheet'

export const Route = createFileRoute('/_authenticated/tasks/$taskId')({
  component: function TaskDetailsRoute() {
    const { taskId } = Route.useParams()
    return <TaskDetailsSheet taskId={taskId} asPage />
  },
})
