import { createFileRoute } from '@tanstack/react-router'
import { ProjectFormPage } from '@/features/projects/project-form-page'

export const Route = createFileRoute('/_authenticated/projects/new')({
  component: ProjectFormPage,
})
