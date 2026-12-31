import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  ListTodo,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { ProjectProgressList } from './components/project-progress-list'

const OVERDUE_STEP = 5

export function Dashboard() {
  const [visibleOverdueCount, setVisibleOverdueCount] = useState(OVERDUE_STEP)

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/dashboard')).data,
  })

  const summary = data?.summary || {
    totalProjects: 0,
    pendingTasks: 0,
    overdueCount: 0,
    completedProjects: 0,
    completedTasks: 0,
  }
  const roleLabel =
    data?.dashboardRole === 'ADMIN'
      ? 'Admin Overview (All Projects)'
      : data?.dashboardRole === 'LEAD'
        ? 'Project Lead Overview'
        : 'My Tasks Overview'

  const overdueTasks = data?.overdueTasks || []
  const visibleOverdueTasks = overdueTasks.slice(0, visibleOverdueCount)
  const hasMoreOverdue = visibleOverdueCount < overdueTasks.length

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='space-y-7'>
        <div className='flex flex-wrap items-center justify-between gap-4 pt-1'>
          <div>
            <h1 className='text-2xl font-semibold tracking-tight sm:text-3xl'>
              Dashboard
            </h1>
            <p className='mt-1 text-sm text-muted-foreground'>{roleLabel}</p>
          </div>
        </div>

        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          <Card
            style={{
              background:
                'linear-gradient(135deg, var(--primary) 0%, var(--ring) 100%)',
              color: 'var(--primary-foreground)',
            }}
            className='overflow-hidden rounded-2xl border-0 shadow-lg'
          >
            <CardHeader className='flex flex-row items-center justify-between gap-2 pb-2'>
              <CardTitle className='text-sm font-medium text-primary-foreground/85'>
                Projects
              </CardTitle>
              <div className='rounded-xl bg-white/15 p-2'>
                <FolderKanban className='size-4 text-primary-foreground' />
              </div>
            </CardHeader>
            <CardContent className='space-y-1'>
              <div className='text-3xl font-semibold tracking-tight'>
                {summary.totalProjects}
              </div>
              <p className='text-xs text-primary-foreground/75'>
                Projects in your workspace
              </p>
            </CardContent>
          </Card>

          <Card className='rounded-2xl border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md'>
            <CardHeader className='flex flex-row items-center justify-between gap-2 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                Pending Tasks
              </CardTitle>
              <div className='rounded-xl bg-primary/10 p-2 text-primary'>
                <ListTodo className='size-4' />
              </div>
            </CardHeader>
            <CardContent className='space-y-1'>
              <div className='text-3xl font-semibold tracking-tight'>
                {summary.pendingTasks}
              </div>
              <p className='text-xs text-muted-foreground'>
                Awaiting completion
              </p>
            </CardContent>
          </Card>

          <Card className='rounded-2xl border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md'>
            <CardHeader className='flex flex-row items-center justify-between gap-2 pb-2'>
              <CardTitle className='text-sm font-medium text-destructive'>
                Overdue
              </CardTitle>
              <div className='rounded-xl bg-destructive/10 p-2 text-destructive'>
                <AlertTriangle className='size-4' />
              </div>
            </CardHeader>
            <CardContent className='space-y-1'>
              <div className='text-3xl font-semibold tracking-tight text-destructive'>
                {summary.overdueCount}
              </div>
              <p className='text-xs text-muted-foreground'>Past due date</p>
            </CardContent>
          </Card>

          <Card className='rounded-2xl border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md'>
            <CardHeader className='flex flex-row items-center justify-between gap-2 pb-2'>
              <CardTitle className='text-sm font-medium text-emerald-700 dark:text-emerald-400'>
                Completed
              </CardTitle>
              <div className='rounded-xl bg-emerald-500/10 p-2 text-emerald-700 dark:text-emerald-400'>
                <CheckCircle2 className='size-4' />
              </div>
            </CardHeader>
            <CardContent className='grid grid-cols-2 gap-3'>
              <div>
                <div className='text-2xl font-semibold tracking-tight'>
                  {summary.completedProjects}
                </div>
                <p className='text-xs text-muted-foreground'>Projects</p>
              </div>
              <div>
                <div className='text-2xl font-semibold tracking-tight'>
                  {summary.completedTasks}
                </div>
                <p className='text-xs text-muted-foreground'>Tasks</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <p className='text-sm text-muted-foreground'>Loading dashboard...</p>
        ) : (
          <>
            <ProjectProgressList items={data?.projectProgress || []} />

            <div className='grid gap-4'>
              <Card className='rounded-2xl border-border/70 bg-card shadow-sm'>
                <CardHeader className='flex flex-row items-center justify-between'>
                  <CardTitle className='text-base font-semibold'>
                    Overdue Tasks ({overdueTasks.length})
                  </CardTitle>
                  {overdueTasks.length > 0 && (
                    <span className='text-xs text-muted-foreground'>
                      Showing {visibleOverdueTasks.length} of{' '}
                      {overdueTasks.length}
                    </span>
                  )}
                </CardHeader>
                <CardContent className='space-y-2'>
                  {overdueTasks.length === 0 ? (
                    <p className='text-sm text-muted-foreground'>
                      No overdue tasks!
                    </p>
                  ) : (
                    <>
                      {visibleOverdueTasks.map((t: any) => (
                        <Link
                          key={t._id}
                          to='/tasks/$taskId'
                          params={{ taskId: t._id }}
                          className='flex items-center justify-between rounded-xl border border-destructive/40 bg-background/70 p-3 text-xs hover:bg-muted/50'
                        >
                          <div>
                            <span className='font-semibold'>
                              {t.taskKey
                                ? `${t.taskKey} · `
                                : `[${t.project?.code}] `}
                              {t.title}
                            </span>
                            <p className='text-muted-foreground'>
                              Assigned to{' '}
                              {Array.isArray(t.assignee)
                                ? t.assignee
                                    .map((a: any) => a?.name)
                                    .filter(Boolean)
                                    .join(', ')
                                : t.assignee?.name}
                            </p>
                          </div>
                          <Badge variant='destructive'>
                            Due {new Date(t.dueDate).toLocaleDateString()}
                          </Badge>
                        </Link>
                      ))}

                      {(hasMoreOverdue ||
                        visibleOverdueCount > OVERDUE_STEP) && (
                        <div className='flex items-center justify-center gap-2 pt-2'>
                          {hasMoreOverdue && (
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              onClick={() =>
                                setVisibleOverdueCount(
                                  (prev) => prev + OVERDUE_STEP
                                )
                              }
                            >
                              <ChevronDown className='mr-1.5 h-4 w-4' />
                              View more (
                              {Math.min(
                                OVERDUE_STEP,
                                overdueTasks.length - visibleOverdueCount
                              )}{' '}
                              more)
                            </Button>
                          )}
                          {visibleOverdueCount > OVERDUE_STEP && (
                            <Button
                              type='button'
                              variant='ghost'
                              size='sm'
                              onClick={() =>
                                setVisibleOverdueCount(OVERDUE_STEP)
                              }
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
            </div>
          </>
        )}
      </Main>
    </>
  )
}
