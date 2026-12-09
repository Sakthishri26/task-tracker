import { createFileRoute } from '@tanstack/react-router'
import { CreateTaskPage } from '@/features/tasks/create-task-page'

export const Route = createFileRoute('/_authenticated/tasks/new')({
  component: CreateTaskPage,
})
