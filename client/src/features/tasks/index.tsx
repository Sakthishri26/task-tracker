import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  formatTaskAssignees,
  getTaskAssigneeId,
  getTaskAssignees,
  isTaskAssignedTo,
} from './task-assignees'

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'On Progress',
  COMPLETED: 'Completed',
}

export function Tasks() {
  const navigate = useNavigate()
  const { auth } = useAuthStore()
  const [leadTab, setLeadTab] = useState<'MY_TASKS' | 'TEAM_TASKS'>('MY_TASKS')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [priorityFilter, setPriorityFilter] = useState('ALL')
  const [assigneeFilter, setAssigneeFilter] = useState('ALL')

  const { data: tasks = [], isLoading } = useQuery<any[]>({
    queryKey: ['tasks'],
    queryFn: async () => (await api.get('/tasks')).data,
  })

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
  })

  const isAdmin = auth.user?.role === 'ADMIN'
  const isLead =
    !isAdmin && projects.some((p) => (p.lead?._id || p.lead) === auth.user?.id)
  const canCreateTask = isAdmin || isLead

  const isAssignedToCurrentUser = (task: any) =>
    isTaskAssignedTo(task.assignee, auth.user?.id)
  const isAssignedToTeamMember = (task: any) =>
    getTaskAssignees(task.assignee).some(
      (assignee) => getTaskAssigneeId(assignee) !== auth.user?.id
    )

  const roleScopedTasks = tasks.filter((t) => {
    if (!isLead) return true
    return leadTab === 'MY_TASKS'
      ? isAssignedToCurrentUser(t)
      : isAssignedToTeamMember(t)
  })

  const uniqueAssignees = new Map<string, (typeof tasks)[number]['assignee']>()
  roleScopedTasks.forEach((task) => {
    getTaskAssignees(task.assignee).forEach((assignee) => {
      const id = getTaskAssigneeId(assignee)
      if (id) uniqueAssignees.set(id, assignee)
    })
  })

  const filteredTasks = roleScopedTasks.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false
    if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false
    if (
      assigneeFilter !== 'ALL' &&
      !isTaskAssignedTo(t.assignee, assigneeFilter)
    )
      return false
    return true
  })

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mb-6 flex flex-wrap items-center justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Tasks</h2>
            <p className='text-muted-foreground'>
              {isAdmin
                ? 'All tasks across every project and team member.'
                : isLead
                  ? 'Switch between your personal tasks and your team’s assigned tasks.'
                  : 'Your assigned tasks across all projects.'}
            </p>
          </div>
          {canCreateTask && (
            <Button onClick={() => navigate({ to: '/tasks/new' })}>
              <Plus className='mr-2 h-4 w-4' /> Create Task
            </Button>
          )}
        </div>

        {/* Lead-Only Tabs: My Tasks vs Team Tasks */}
        {isLead && (
          <Tabs
            value={leadTab}
            onValueChange={(v) => {
              setLeadTab(v as 'MY_TASKS' | 'TEAM_TASKS')
              setAssigneeFilter('ALL')
            }}
            className='mb-4'
          >
            <TabsList>
              <TabsTrigger value='MY_TASKS'>
                My Tasks ({tasks.filter(isAssignedToCurrentUser).length})
              </TabsTrigger>
              <TabsTrigger value='TEAM_TASKS'>
                Team Tasks ({tasks.filter(isAssignedToTeamMember).length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {/* Filter Bar */}
        <div className='mb-4 flex flex-wrap gap-3'>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className='w-40'>
              <SelectValue placeholder='Status' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Statuses</SelectItem>
              <SelectItem value='PENDING'>Pending</SelectItem>
              <SelectItem value='IN_PROGRESS'>On Progress</SelectItem>
              <SelectItem value='COMPLETED'>Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className='w-40'>
              <SelectValue placeholder='Priority' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Priorities</SelectItem>
              <SelectItem value='LOW'>Low</SelectItem>
              <SelectItem value='MEDIUM'>Medium</SelectItem>
              <SelectItem value='HIGH'>High</SelectItem>
              <SelectItem value='URGENT'>Urgent</SelectItem>
            </SelectContent>
          </Select>

          {(isAdmin || (isLead && leadTab === 'TEAM_TASKS')) && (
            <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
              <SelectTrigger className='w-44'>
                <SelectValue placeholder='Assignee' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>All Team Members</SelectItem>
                {Array.from(uniqueAssignees, ([id, assignee]) => (
                  <SelectItem key={id} value={id}>
                    {typeof assignee === 'string'
                      ? assignee
                      : assignee.name || 'Unknown user'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Assigned To</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Due Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className='h-24 text-center'>
                    Loading tasks...
                  </TableCell>
                </TableRow>
              ) : filteredTasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className='h-24 text-center'>
                    No tasks found in this view.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTasks.map((t) => (
                  <TableRow key={t._id}>
                    <TableCell>
                      {t.project?._id ? (
                        <Link
                          to='/projects/$projectId'
                          params={{ projectId: t.project._id }}
                        >
                          <Badge variant='outline'>{t.project.code}</Badge>
                        </Link>
                      ) : (
                        <Badge variant='outline'>{t.project?.code}</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className='space-y-1'>
                        <Link
                          to='/tasks/$taskId'
                          params={{ taskId: t._id }}
                          className='font-medium hover:underline'
                        >
                          {t.title}
                        </Link>
                        <p className='text-sm text-muted-foreground'>
                          {t.description || 'No description.'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {formatTaskAssignees(t.assignee, t.project?.lead)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          t.priority === 'URGENT' || t.priority === 'HIGH'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {t.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          t.status === 'COMPLETED' ? 'default' : 'outline'
                        }
                      >
                        {STATUS_LABELS[t.status] || t.status}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-xs text-muted-foreground'>
                      {new Date(t.dueDate).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Main>
    </>
  )
}
