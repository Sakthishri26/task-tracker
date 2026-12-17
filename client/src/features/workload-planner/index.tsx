import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AlertTriangle, ArrowRightLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const WEEKLY_LIMIT = 10

function getWeekBounds(weekOffset: number) {
  const now = new Date()
  const day = now.getDay()
  const diffToMon = now.getDate() - day + (day === 0 ? -6 : 1) + weekOffset * 7
  const start = new Date(now.getFullYear(), now.getMonth(), diffToMon, 0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

export function WorkloadPlanner() {
  const [weekOffset, setWeekOffset] = useState(0)
  const { start, end } = getWeekBounds(weekOffset)

  const { data: tasks = [], isLoading } = useQuery<any[]>({
    queryKey: ['tasks'],
    queryFn: async () => (await api.get('/tasks')).data,
  })

  const openTasks = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'COMPLETED')
  const now = new Date()

  // Group open tasks per member for the selected week (including overdue tasks carrying into current week)
  const memberMap = new Map<string, { user: any; weekTasks: any[]; overdueTasks: any[] }>()

  openTasks.forEach((t) => {
    const assignees = Array.isArray(t.assignee) ? t.assignee : t.assignee ? [t.assignee] : []
    const due = new Date(t.dueDate)
    const isOverdue = due < now
    const isInWeek = due >= start && due <= end

    assignees.forEach((u: any) => {
      if (!u?._id) return
      if (!memberMap.has(u._id)) {
        memberMap.set(u._id, { user: u, weekTasks: [], overdueTasks: [] })
      }
      const entry = memberMap.get(u._id)!
      if (isInWeek || (weekOffset === 0 && isOverdue)) {
        entry.weekTasks.push(t)
      }
      if (isOverdue) {
        entry.overdueTasks.push(t)
      }
    })
  })

  const rows = Array.from(memberMap.values()).sort((a, b) => b.weekTasks.length - a.weekTasks.length)
  const overloadedMembers = rows.filter((r) => r.weekTasks.length > WEEKLY_LIMIT)

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-2'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Workload Planner</h2>
            <p className='text-muted-foreground text-sm'>
              Weekly open task capacity per member (max {WEEKLY_LIMIT} tasks/week) and overdue alerts.
            </p>
          </div>

          <div className='flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm'>
            <Button variant='ghost' size='icon' className='h-7 w-7' onClick={() => setWeekOffset((w) => w - 1)}>
              <ChevronLeft className='h-4 w-4' />
            </Button>
            <span className='min-w-44 text-center font-medium'>
              {start.toLocaleDateString()} – {end.toLocaleDateString()}
            </span>
            <Button variant='ghost' size='icon' className='h-7 w-7' onClick={() => setWeekOffset((w) => w + 1)}>
              <ChevronRight className='h-4 w-4' />
            </Button>
          </div>
        </div>

        {overloadedMembers.length > 0 && (
          <Alert variant='destructive'>
            <AlertTriangle className='h-4 w-4' />
            <AlertTitle>Workload Overload Alert ({overloadedMembers.length} member(s) exceed {WEEKLY_LIMIT} tasks/week)</AlertTitle>
            <AlertDescription>
              {overloadedMembers.map((m) => `${m.user.name} (${m.weekTasks.length} tasks)`).join(', ')} — reassign tasks below to balance capacity.
            </AlertDescription>
          </Alert>
        )}

        <div className='overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm dark:bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-16'>S.No</TableHead>
                <TableHead>Member</TableHead>
                <TableHead className='w-36 text-center'>Weekly Tasks</TableHead>
                <TableHead className='w-36 text-center'>Overdue</TableHead>
                <TableHead>Assigned Tasks (Reassign Overloaded / Overdue)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className='h-24 text-center'>Loading workload...</TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={5} className='h-24 text-center text-muted-foreground'>No open tasks scheduled for this week.</TableCell></TableRow>
              ) : (
                rows.map((row, idx) => {
                  const isOverloaded = row.weekTasks.length > WEEKLY_LIMIT
                  const hasOverdue = row.overdueTasks.length > 0
                  return (
                    <TableRow key={row.user._id} className={isOverloaded ? 'bg-destructive/5' : ''}>
                      <TableCell className='text-muted-foreground'>{idx + 1}</TableCell>
                      <TableCell>
                        <div className='font-medium'>{row.user.name}</div>
                        <div className='text-muted-foreground text-xs'>{row.user.email}</div>
                        {isOverloaded && (
                          <Badge variant='destructive' className='mt-1'>
                            Overloaded (&gt;{WEEKLY_LIMIT}/wk)
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className='text-center'>
                        <Badge variant={isOverloaded ? 'destructive' : 'secondary'}>
                          {row.weekTasks.length} / {WEEKLY_LIMIT}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-center'>
                        {hasOverdue ? (
                          <Badge variant='destructive'>{row.overdueTasks.length} Overdue</Badge>
                        ) : (
                          <span className='text-muted-foreground text-xs'>0</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1.5'>
                          {row.weekTasks.map((t) => {
                            const taskOverdue = new Date(t.dueDate) < now
                            const needsAction = isOverloaded || taskOverdue
                            return (
                              <div
                                key={t._id}
                                className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-xs ${
                                  taskOverdue ? 'border-destructive/50 bg-destructive/10' : 'bg-background'
                                }`}
                              >
                                <div className='truncate'>
                                  <span className='font-semibold'>[{t.project?.code}]</span> {t.title}
                                  {taskOverdue && (
                                    <span className='ml-2 font-medium text-destructive'>
                                      (Overdue: {new Date(t.dueDate).toLocaleDateString()})
                                    </span>
                                  )}
                                </div>
                                {needsAction && (
                                  <Button size='sm' variant='outline' className='h-7 shrink-0 text-xs' asChild>
                                    <Link to='/workload-planner/$taskId/reassign' params={{ taskId: t._id }}>
                                      <ArrowRightLeft className='mr-1 h-3 w-3' /> Reassign
                                    </Link>
                                  </Button>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Main>
    </>
  )
}
