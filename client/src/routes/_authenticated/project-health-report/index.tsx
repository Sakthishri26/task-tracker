import { createFileRoute } from '@tanstack/react-router'
import { ProjectHealthReport } from '@/features/project-health-report'

export const Route = createFileRoute('/_authenticated/project-health-report/')({
  component: ProjectHealthReport,
})
