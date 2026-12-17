import {
  createFileRoute,
  Outlet,
  useRouterState,
} from '@tanstack/react-router'
import { TaskDetailsSheet } from '@/features/tasks/components/task-details-sheet'

export const Route = createFileRoute('/_authenticated/tasks/$taskId')({
  component: function TaskDetailsRoute() {
    const { taskId } = Route.useParams()
    const isEditing = useRouterState({
      select: ({ location }) =>
        location.pathname === `/tasks/${taskId}/edit`,
    })

    if (isEditing) return <Outlet />

    return <TaskDetailsSheet taskId={taskId} asPage />
  },
})
