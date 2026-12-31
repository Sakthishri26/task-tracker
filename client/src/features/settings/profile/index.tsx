import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Briefcase, Mail, Settings2, ShieldCheck } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { IssueTypeBadge } from '@/features/tasks/components/issue-type-badge'

function timeAgo(dateString?: string) {
  if (!dateString) return ''
  const diffMs = Date.now() - new Date(dateString).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export function SettingsProfile() {
  const { auth } = useAuthStore()
  const user = auth.user

  const { data: tasks = [] } = useQuery<any[]>({
    queryKey: ['tasks'],
    queryFn: async () => (await api.get('/tasks')).data,
  })

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
  })

  const myTasks = tasks
    .filter((t: any) => {
      const assignees = Array.isArray(t.assignee)
        ? t.assignee
        : t.assignee
          ? [t.assignee]
          : []
      return assignees.some((a: any) => (a?._id || a) === user?.id)
    })
    .slice(0, 6)

  const myProjects = projects.filter((p: any) => {
    const leadId = p.lead?._id || p.lead
    if (leadId === user?.id) return true
    return (p.members || []).some((m: any) => (m?._id || m) === user?.id)
  })

  const initials = (user?.name || 'U')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className='flex h-full min-h-0 w-full flex-col overflow-hidden bg-background'>
      {/* STATIC TOP SECTION */}
      <div className='shrink-0 bg-card'>
        {/* Cover Banner (Dynamic Theme Gradient + SVG) */}
        <div
          style={{
            background:
              'linear-gradient(90deg, var(--secondary) 0%, var(--accent) 55%, var(--muted) 100%)',
          }}
          className='relative z-0 h-36 w-full'
        >
          <svg
            className='h-full w-full opacity-45'
            viewBox='0 0 1200 180'
            fill='none'
            preserveAspectRatio='none'
          >
            <path
              d='M180 180 C320 20, 480 200, 640 40 C780 -80, 960 160, 1180 25'
              stroke='var(--primary)'
              strokeWidth='22'
              strokeLinecap='round'
            />
            <circle
              cx='960'
              cy='65'
              r='44'
              stroke='var(--ring)'
              strokeWidth='14'
            />
          </svg>
        </div>

        {/* Avatar + Name + Role + Account Settings */}
        <div className='relative z-20 px-8 pb-4'>
          <div className='flex items-end justify-between gap-4'>
            <div
              style={{
                marginTop: '-56px',
                backgroundColor: 'var(--primary)',
                color: 'var(--primary-foreground)',
              }}
              className='flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-card text-3xl font-bold shadow-md'
            >
              {initials}
            </div>

            <div className='pt-3'>
              <Button
                variant='outline'
                size='sm'
                className='border-border bg-muted text-foreground hover:bg-secondary'
                asChild
              >
                <Link to='/settings/appearance'>
                  <Settings2 className='mr-1.5 h-4 w-4' />
                  Account settings
                </Link>
              </Button>
            </div>
          </div>

          <div className='mt-3 space-y-0.5'>
            <h1 className='text-2xl font-bold tracking-tight text-foreground'>
              {user?.name || 'User Profile'}
            </h1>
            <p className='text-sm text-muted-foreground'>
              {user?.designation || user?.role || 'Team Member'}
            </p>
          </div>
        </div>

        <div className='border-b border-border' />
      </div>

      {/* SCROLLABLE LOWER SECTION */}
      <div className='min-h-0 flex-1 overflow-y-auto bg-card px-8 pt-4 pb-8'>
        <div className='mb-6 border-b border-border'>
          <span className='inline-block border-b-2 border-primary pb-2 text-sm font-semibold text-primary'>
            Overview
          </span>
        </div>

        <div className='grid gap-10 lg:grid-cols-[1fr_320px]'>
          <div className='space-y-8'>
            <section className='space-y-2'>
              <h2 className='text-base font-semibold text-foreground'>
                Working with me
              </h2>
              <p className='text-sm text-muted-foreground'>
                Reach out via task comments using{' '}
                <span className='rounded bg-secondary px-1.5 py-0.5 font-medium text-secondary-foreground'>
                  @{user?.name || 'me'}
                </span>{' '}
                for quick updates and task handoffs.
              </p>
            </section>

            <section className='space-y-3'>
              <h2 className='text-base font-semibold text-foreground'>
                Recent work
              </h2>
              {myTasks.length === 0 ? (
                <p className='text-sm text-muted-foreground'>
                  No recent tasks assigned yet.
                </p>
              ) : (
                <div className='divide-y divide-border'>
                  {myTasks.map((t: any) => (
                    <Link
                      key={t._id}
                      to='/tasks/$taskId'
                      params={{ taskId: t._id }}
                      className='flex items-start justify-between gap-4 py-3 transition hover:bg-muted/60'
                    >
                      <div className='flex min-w-0 items-start gap-3'>
                        <div className='mt-0.5 shrink-0'>
                          <IssueTypeBadge type={t.issueType} />
                        </div>
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-medium text-foreground'>
                            {t.title}
                          </p>
                          <p className='mt-0.5 text-xs text-muted-foreground'>
                            {t.taskKey ? `${t.taskKey} · ` : ''}
                            {t.project?.name || 'Project'}
                          </p>
                        </div>
                      </div>
                      <span className='shrink-0 text-xs text-muted-foreground'>
                        {timeAgo(t.updatedAt || t.createdAt)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className='space-y-4'>
            <h2 className='text-base font-semibold text-foreground'>Details</h2>
            <div className='space-y-4 rounded-lg border border-border bg-card p-4 text-sm'>
              <div className='flex items-start gap-2.5'>
                <Mail className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground' />
                <div className='min-w-0'>
                  <span className='block text-xs text-muted-foreground'>
                    Email
                  </span>
                  <span className='block truncate font-medium text-foreground'>
                    {user?.email || '-'}
                  </span>
                </div>
              </div>

              <div className='flex items-start gap-2.5'>
                <ShieldCheck className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground' />
                <div>
                  <span className='block text-xs text-muted-foreground'>
                    Role
                  </span>
                  <Badge
                    variant='secondary'
                    className='mt-0.5 bg-secondary text-secondary-foreground'
                  >
                    {user?.role || 'MEMBER'}
                  </Badge>
                </div>
              </div>

              {user?.designation && (
                <div className='flex items-start gap-2.5'>
                  <Briefcase className='mt-0.5 h-4 w-4 shrink-0 text-muted-foreground' />
                  <div>
                    <span className='block text-xs text-muted-foreground'>
                      Designation
                    </span>
                    <span className='font-medium text-foreground'>
                      {user.designation}
                    </span>
                  </div>
                </div>
              )}

              <div className='border-t border-border pt-3'>
                <span className='mb-2 block text-xs font-medium text-muted-foreground'>
                  Projects ({myProjects.length})
                </span>
                <div className='flex flex-wrap gap-1.5'>
                  {myProjects.length === 0 ? (
                    <span className='text-xs text-muted-foreground'>
                      No projects assigned
                    </span>
                  ) : (
                    myProjects.map((p: any) => (
                      <Link
                        key={p._id}
                        to='/projects/$projectId'
                        params={{ projectId: p._id }}
                      >
                        <Badge
                          variant='outline'
                          className='border-border hover:bg-secondary hover:text-secondary-foreground'
                        >
                          {p.code}
                        </Badge>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
