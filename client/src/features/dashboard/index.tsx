import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { FolderKanban, ListTodo, AlertTriangle } from 'lucide-react'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { ProjectProgressList } from './components/project-progress-list'

export function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/dashboard')).data,
  })

  const summary = data?.summary || {
    totalProjects: 0,
    pendingTasks: 0,
    overdueCount: 0,
  }
  const roleLabel =
    data?.dashboardRole === 'ADMIN'
      ? 'Admin Overview (All Projects)'
      : data?.dashboardRole === 'LEAD'
        ? 'Project Lead Overview'
        : 'My Tasks Overview'

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center space-x-4'>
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
          <Badge
            variant='outline'
            className='rounded-full border-primary/20 bg-primary/5 px-3 py-1 text-primary'
          >
            {data?.dashboardRole || 'LOADING'}
          </Badge>
        </div>

        <div className='grid gap-4 sm:grid-cols-3'>
          <Card className='overflow-hidden rounded-2xl border-0 bg-gradient-to-br from-emerald-950 via-emerald-800 to-emerald-700 text-white shadow-lg shadow-emerald-950/10 dark:from-emerald-900 dark:via-emerald-800 dark:to-teal-800'>
            <CardHeader className='flex flex-row items-center justify-between gap-2 pb-2'>
              <CardTitle className='text-sm font-medium text-white/80'>
                Projects
              </CardTitle>
              <div className='rounded-xl bg-white/10 p-2'>
                <FolderKanban className='size-4 text-white' />
              </div>
            </CardHeader>
            <CardContent className='space-y-1'>
              <div className='text-3xl font-semibold tracking-tight'>
                {summary.totalProjects}
              </div>
              <p className='text-xs text-white/65'>
                Projects in your workspace
              </p>
            </CardContent>
          </Card>

          <Card className='rounded-2xl border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md'>
            <CardHeader className='flex flex-row items-center justify-between gap-2 pb-2'>
              <CardTitle className='text-sm font-medium text-muted-foreground'>
                Pending Tasks
              </CardTitle>
              <div className='rounded-xl bg-primary/8 p-2 text-primary'>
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
        </div>

        {isLoading ? (
          <p className='text-sm text-muted-foreground'>Loading dashboard...</p>
        ) : (
          <>
            <ProjectProgressList items={data?.projectProgress || []} />

            <div
              className={
                data?.dashboardRole === 'ADMIN'
                  ? 'grid gap-4 xl:grid-cols-2'
                  : 'grid gap-4'
              }
            >
              <Card className='rounded-2xl border-border/70 bg-card shadow-sm'>
                <CardHeader>
                  <CardTitle className='text-base font-semibold'>
                    Overdue Tasks
                  </CardTitle>
                </CardHeader>
                <CardContent className='space-y-2'>
                  {(data?.overdueTasks || []).length === 0 ? (
                    <p className='text-sm text-muted-foreground'>
                      No overdue tasks!
                    </p>
                  ) : (
                    data.overdueTasks.map((t: any) => (
                      <Link
                        key={t._id}
                        to='/tasks'
                        className='flex items-center justify-between rounded-xl border border-destructive/40 bg-background/70 p-3 text-xs hover:bg-muted/50'
                      >
                        <div>
                          <span className='font-semibold'>
                            [{t.project?.code}] {t.title}
                          </span>
                          <p className='text-muted-foreground'>
                            Assigned to {t.assignee?.name}
                          </p>
                        </div>
                        <Badge variant='destructive'>
                          Due {new Date(t.dueDate).toLocaleDateString()}
                        </Badge>
                      </Link>
                    ))
                  )}
                </CardContent>
              </Card>

              {data?.dashboardRole === 'ADMIN' && (
                <Card className='rounded-2xl border-border/70 bg-card shadow-sm'>
                  <CardHeader>
                    <CardTitle className='text-base font-semibold'>
                      Recent Activity
                    </CardTitle>
                  </CardHeader>
                  <CardContent className='space-y-2'>
                    {(data?.recentActivity || []).length === 0 ? (
                      <p className='text-sm text-muted-foreground'>
                        No recent activity.
                      </p>
                    ) : (
                      data.recentActivity.map((a: any) => (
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
                      ))
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
      </Main>
    </>
  )
}
