import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, Outlet, useParams, useRouterState } from '@tanstack/react-router'
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Pencil,
  Users,
} from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { StatusBadge } from '@/features/tasks/components/status-badge'
import { ProjectFilesCard } from './project-files-card'
import { ProjectStatusBadge } from './project-status-badge'

const PROJECT_TASKS_STEP = 5

export function ProjectDetails() {
  const { projectId } = useParams({
    from: '/_authenticated/projects/$projectId',
  })
  const isEditing = useRouterState({
    select: ({ location }) =>
      location.pathname === `/projects/${projectId}/edit`,
  })
  const { auth } = useAuthStore()
  const [visibleTasksCount, setVisibleTasksCount] = useState(PROJECT_TASKS_STEP)

  const { data, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}`)).data,
  })

  const { data: tasks = [] } = useQuery<any[]>({
    queryKey: ['tasks', projectId],
    queryFn: async () => (await api.get(`/tasks?projectId=${projectId}`)).data,
  })

  if (isEditing) return <Outlet />
  if (isLoading) return <div className='p-8'>Loading project...</div>
  const project = data?.project
  if (!project) return <div className='p-8'>Project not found.</div>

  const isAdmin = auth.user?.role === 'ADMIN'
  const projectLeadId = project.lead?._id || project.lead
  const currentUserId = auth.user?.id
  const isLead =
    !!projectLeadId &&
    !!currentUserId &&
    String(projectLeadId) === String(currentUserId)
  const canManage = isAdmin || isLead

  const total = tasks.length
  const completed = tasks.filter(
    (t: any) => t.status === 'DONE' || t.status === 'COMPLETED'
  ).length
  const inProgress = tasks.filter(
    (t: any) => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW'
  ).length
  const pending = tasks.filter(
    (t: any) => t.status === 'TODO' || t.status === 'PENDING'
  ).length
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  const team = [
    { ...project.lead, isLead: true },
    ...(project.members || []).map((m: any) => ({ ...m, isLead: false })),
  ]

  const visibleProjectTasks = tasks.slice(0, visibleTasksCount)
  const hasMoreTasks = visibleTasksCount < total

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div className='space-y-1'>
            <Button asChild size='sm'>
              <Link to='/projects'>
                <ArrowLeft className='mr-1 h-4 w-4' /> Back to Projects
              </Link>
            </Button>
            <div className='flex items-center gap-2'>
              <Badge variant='outline'>{project.code}</Badge>
              <h2 className='text-2xl font-bold'>{project.name}</h2>
              <ProjectStatusBadge
                status={project.status}
                endDate={project.endDate}
              />
            </div>
            {project.description && (
              <p className='text-sm text-muted-foreground'>
                {project.description}
              </p>
            )}
          </div>
          {isAdmin && (
            <Button asChild>
              <Link to='/projects/$projectId/edit' params={{ projectId }}>
                <Pencil className='mr-2 h-4 w-4' />
                Edit Project
              </Link>
            </Button>
          )}
        </div>

        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-base'>
              Progress Breakdown ({progress}%)
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            <div className='h-3 w-full overflow-hidden rounded-full bg-secondary'>
              <div
                className='h-full bg-primary transition-all'
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className='flex flex-wrap gap-4 text-xs'>
              <span className='font-medium text-emerald-600'>
                Done: {completed}
              </span>
              <span className='font-medium text-blue-600'>
                In Progress: {inProgress}
              </span>
              <span className='font-medium text-amber-600'>
                To Do: {pending}
              </span>
              <span className='text-muted-foreground'>Total: {total}</span>
            </div>
          </CardContent>
        </Card>

        <div className='grid gap-6 md:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Users className='h-4 w-4' /> Team &amp; Pending Tasks
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-2.5'>
              {team.map((m: any) => {
                const count = tasks.filter((t: any) => {
                  const assignees = Array.isArray(t.assignee)
                    ? t.assignee
                    : [t.assignee]
                  return (
                    assignees.some(
                      (assignee: any) => (assignee?._id || assignee) === m._id
                    ) &&
                    t.status !== 'DONE' &&
                    t.status !== 'COMPLETED'
                  )
                }).length
                return (
                  <div
                    key={m._id}
                    className='flex items-center justify-between border-b pb-2 text-sm last:border-0'
                  >
                    <div>
                      <span className='font-medium'>{m.name}</span>
                      {m.isLead && (
                        <Badge variant='secondary' className='ml-2 text-xs'>
                          Lead
                        </Badge>
                      )}
                    </div>
                    <Badge variant='outline'>{count} pending</Badge>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <ProjectFilesCard
            projectId={projectId}
            files={project.files || []}
            canManage={canManage}
          />
        </div>

        <Card>
          <CardHeader className='flex flex-row items-center justify-between'>
            <CardTitle className='flex items-center gap-2 text-base'>
              <ListTodo className='h-4 w-4' /> Project Tasks ({total})
            </CardTitle>
            {total > 0 && (
              <span className='text-xs text-muted-foreground'>
                Showing {visibleProjectTasks.length} of {total}
              </span>
            )}
          </CardHeader>
          <CardContent className='space-y-2'>
            {total === 0 ? (
              <p className='text-sm text-muted-foreground'>
                No tasks created yet.
              </p>
            ) : (
              <>
                {visibleProjectTasks.map((t: any) => (
                  <div
                    key={t._id}
                    className='flex items-center justify-between border-b pb-2 text-xs last:border-0'
                  >
                    <div>
                      <Link
                        to='/tasks/$taskId'
                        params={{ taskId: t._id }}
                        className='text-sm font-medium hover:underline'
                      >
                        {t.taskKey ? `${t.taskKey} • ` : ''}
                        {t.title}
                      </Link>
                      <p className='text-muted-foreground'>
                        Assigned to{' '}
                        {(Array.isArray(t.assignee) ? t.assignee : [t.assignee])
                          .map((assignee: any) => assignee?.name)
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}

                {(hasMoreTasks || visibleTasksCount > PROJECT_TASKS_STEP) && (
                  <div className='flex items-center justify-center gap-2 pt-2'>
                    {hasMoreTasks && (
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() =>
                          setVisibleTasksCount(
                            (prev) => prev + PROJECT_TASKS_STEP
                          )
                        }
                      >
                        <ChevronDown className='mr-1.5 h-4 w-4' />
                        View more (
                        {Math.min(
                          PROJECT_TASKS_STEP,
                          total - visibleTasksCount
                        )}{' '}
                        more)
                      </Button>
                    )}
                    {visibleTasksCount > PROJECT_TASKS_STEP && (
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => setVisibleTasksCount(PROJECT_TASKS_STEP)}
                      >
                        <ChevronUp className='mr-1.5 h-4 w-4' />
                        Show less
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
