import { useQuery } from '@tanstack/react-query'
import { Link, Outlet, useParams, useRouterState } from '@tanstack/react-router'
import { ArrowLeft, Pencil, Users, Activity, ListTodo } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { ProjectFilesCard } from './project-files-card'

export function ProjectDetails() {
  const { projectId } = useParams({
    from: '/_authenticated/projects/$projectId',
  })
  const isEditing = useRouterState({
    select: ({ location }) =>
      location.pathname === `/projects/${projectId}/edit`,
  })
  const { auth } = useAuthStore()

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
  const activities = data?.activities || []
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
  const completed = tasks.filter((t: any) => t.status === 'COMPLETED').length
  const inProgress = tasks.filter((t: any) => t.status === 'IN_PROGRESS').length
  const pending = tasks.filter((t: any) => t.status === 'PENDING').length
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  const team = [
    { ...project.lead, isLead: true },
    ...(project.members || []).map((m: any) => ({ ...m, isLead: false })),
  ]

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
              <Badge>{project.status}</Badge>
            </div>
            {project.description && (
              <p className='text-sm text-muted-foreground'>
                {project.description}
              </p>
            )}
          </div>
          {isAdmin && (
            <Button asChild>
              <Link
                to='/projects/$projectId/edit'
                params={{ projectId }}
              >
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
                Completed: {completed}
              </span>
              <span className='font-medium text-blue-600'>
                On Progress: {inProgress}
              </span>
              <span className='font-medium text-amber-600'>
                Pending: {pending}
              </span>
              <span className='text-muted-foreground'>Total: {total}</span>
            </div>
          </CardContent>
        </Card>

        <div className='grid gap-6 md:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Users className='h-4 w-4' /> Team & Pending Tasks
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
                    ) && t.status !== 'COMPLETED'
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

        <div className='grid gap-6 md:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                <ListTodo className='h-4 w-4' /> Project Tasks ({total})
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-2'>
              {tasks.length === 0 ? (
                <p className='text-sm text-muted-foreground'>
                  No tasks created yet.
                </p>
              ) : (
                tasks.map((t: any) => (
                  <div
                    key={t._id}
                    className='flex items-center justify-between border-b pb-2 text-xs last:border-0'
                  >
                    <div>
                      <p className='text-sm font-medium'>{t.title}</p>
                      <span className='text-muted-foreground'>
                        Assigned to{' '}
                        {(Array.isArray(t.assignee) ? t.assignee : [t.assignee])
                          .map((assignee: any) => assignee?.name)
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>
                    <Badge
                      variant={t.status === 'COMPLETED' ? 'default' : 'outline'}
                    >
                      {t.status === 'IN_PROGRESS'
                        ? 'On Progress'
                        : t.status === 'PENDING'
                          ? 'Pending'
                          : 'Completed'}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Activity className='h-4 w-4' /> Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-2'>
              {activities.map((a: any) => (
                <div
                  key={a._id}
                  className='flex justify-between border-b pb-2 text-xs last:border-0'
                >
                  <span>
                    <strong>{a.actor?.name}</strong>: {a.details}
                  </span>
                  <span className='text-muted-foreground'>
                    {new Date(a.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}
