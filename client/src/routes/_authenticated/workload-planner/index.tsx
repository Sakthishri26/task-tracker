import { createFileRoute } from '@tanstack/react-router'
import { WorkloadPlanner } from '@/features/workload-planner'

export const Route = createFileRoute('/_authenticated/workload-planner/')({
  component: WorkloadPlanner,
})
