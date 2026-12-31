import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Input } from '@/components/ui/input'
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
  FixedTablePagination,
  getPageItems,
  TABLE_PAGE_SIZE,
} from '@/components/data-table'
import { StatusBadge } from './components/status-badge'
import { IssueTypeBadge } from './components/issue-type-badge'
import { TaskBoard } from './components/task-board'
import { TaskImportExport } from './components/task-import-export'
import {
  formatTaskAssignees,
  getTaskAssigneeId,
  getTaskAssignees,
  isProjectLedBy,
  isTaskAssignedTo,
} from './task-assignees'

export function Tasks() {
  const navigate = useNavigate()
  const [viewMode] = useState<'list' | 'board'>('board')
  const [selectedProjectId, setSelectedProjectId] = useState<string>('ALL')
  const queryClient = useQueryClient()
  const { auth } = useAuthStore()
  const [page, setPage] = useState(1)
  const [leadTab, setLeadTab] = useState<'MY_TASKS' | 'TEAM_TASKS'>('MY_TASKS')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [priorityFilter, setPriorityFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [assigneeFilter, setAssigneeFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [taskToDelete, setTaskToDelete] = useState<{
    _id: string
    title: string
  } | null>(null)

  const deleteMutation = useMutation({
    mutationFn: async (taskId: string) => api.delete(`/tasks/${taskId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Task deleted')
      setTaskToDelete(null)
    },
    onError: (err) =>
      toast.error(
        (err as { response?: { data?: { message?: string } } }).response?.data
          ?.message || 'Failed to delete task'
      ),
  })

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
    isProjectLedBy(task.project?.lead, auth.user?.id) &&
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
    if (typeFilter !== 'ALL' && (t.issueType || 'TASK') !== typeFilter)
      return false
    if (
      assigneeFilter !== 'ALL' &&
      !isTaskAssignedTo(t.assignee, assigneeFilter)
    )
      return false
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      const matchesKey = (t.taskKey || '').toLowerCase().includes(q)
      const matchesTitle = (t.title || '').toLowerCase().includes(q)
      if (!matchesKey && !matchesTitle) return false
    }
    return true
  })

  const projectFilteredTasks = filteredTasks.filter((t: any) => {
    if (selectedProjectId === 'ALL') return true
    return (t.project?._id || t.project) === selectedProjectId
  })

  const totalPages = Math.ceil(projectFilteredTasks.length / TABLE_PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const paginatedTasks = getPageItems(projectFilteredTasks, currentPage)

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mb-6 flex flex-wrap items-center justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Task Board</h2>
          
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <TaskImportExport
              statusFilter={statusFilter}
              priorityFilter={priorityFilter}
              assigneeFilter={assigneeFilter}
              filteredCount={projectFilteredTasks.length}
              canImport={canCreateTask}
            />
            {canCreateTask && (
              <Button onClick={() => navigate({ to: '/tasks/new' })}>
                <Plus className='mr-2 h-4 w-4' /> Create Task
              </Button>
            )}
          </div>
        </div>

        {/* Top Controls: Project Selector Dropdown */}
        <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
          <div className='w-full sm:w-64'>
            <Select
              value={selectedProjectId}
              onValueChange={(value) => {
                setSelectedProjectId(value)
                setPage(1)
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder='Filter by Project' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>All Projects</SelectItem>
                {projects.map((p: any) => (
                  <SelectItem key={p._id} value={p._id}>
                    [{p.code}] {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Lead-Only Tabs: My Tasks vs Team Tasks */}
        {isLead && (
          <Tabs
            value={leadTab}
            onValueChange={(v) => {
              setLeadTab(v as 'MY_TASKS' | 'TEAM_TASKS')
              setAssigneeFilter('ALL')
              setPage(1)
            }}
            className='mb-4'
          >
            <TabsList>
              <TabsTrigger
                value='MY_TASKS'
                className='font-medium data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:font-bold data-[state=active]:text-primary-foreground data-[state=active]:shadow-md data-[state=active]:ring-2 data-[state=active]:ring-primary/30 dark:data-[state=active]:border-primary dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground'
              >
                My Tasks ({tasks.filter(isAssignedToCurrentUser).length})
              </TabsTrigger>
              <TabsTrigger
                value='TEAM_TASKS'
                className='font-medium data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:font-bold data-[state=active]:text-primary-foreground data-[state=active]:shadow-md data-[state=active]:ring-2 data-[state=active]:ring-primary/30 dark:data-[state=active]:border-primary dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground'
              >
                Team Tasks ({tasks.filter(isAssignedToTeamMember).length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {/* Filter Bar: Search by Key/Title, Issue Type, Priority, Assignee */}
        <div className='mb-4 flex flex-wrap gap-3'>
          <div className='relative w-full sm:w-64'>
            <Search className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder='Search by key (SHOP-1) or title...'
              className='pl-8'
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(value) => {
              setTypeFilter(value)
              setPage(1)
            }}
          >
            <SelectTrigger className='w-36'>
              <SelectValue placeholder='Type' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Types</SelectItem>
              <SelectItem value='TASK'>Task</SelectItem>
              <SelectItem value='BUG'>Bug</SelectItem>
              <SelectItem value='STORY'>Story</SelectItem>
              <SelectItem value='EPIC'>Epic</SelectItem>
              <SelectItem value='SUBTASK'>Subtask</SelectItem>
            </SelectContent>
          </Select>

          {viewMode === 'list' && (
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
            >
              <SelectTrigger className='w-40'>
                <SelectValue placeholder='Status' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>All Statuses</SelectItem>
                <SelectItem value='TODO'>To Do</SelectItem>
                <SelectItem value='IN_PROGRESS'>In Progress</SelectItem>
                <SelectItem value='IN_REVIEW'>In Review</SelectItem>
                <SelectItem value='DONE'>Done</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Select
            value={priorityFilter}
            onValueChange={(value) => {
              setPriorityFilter(value)
              setPage(1)
            }}
          >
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
            <Select
              value={assigneeFilter}
              onValueChange={(value) => {
                setAssigneeFilter(value)
                setPage(1)
              }}
            >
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

        {/* View Switch: Board (Active) vs. Existing Task List (Preserved) */}
        {viewMode === 'board' ? (
          <TaskBoard
            tasks={projectFilteredTasks}
            currentUser={auth.user}
            onSelectTask={(task) =>
              navigate({
                to: '/tasks/$taskId',
                params: { taskId: task._id },
                search: { view: 'board' },
              })
            }
             onEditTask={(task) =>
              navigate({
                to: '/tasks/$taskId/edit',
                params: { taskId: task._id },
              })
            }
          />
        ) : (
          <>
            <div className='overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm dark:bg-card'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className='w-16'>S.No</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Assigner</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Create Date</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={10} className='h-24 text-center'>
                        Loading tasks...
                      </TableCell>
                    </TableRow>
                  ) : projectFilteredTasks.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className='h-24 text-center'>
                        No tasks found in this view.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedTasks.map((t, index) => (
                      <TableRow key={t._id}>
                        <TableCell className='text-muted-foreground'>
                          {(currentPage - 1) * TABLE_PAGE_SIZE + index + 1}
                        </TableCell>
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
                            <div className='flex items-center gap-2'>
                              <IssueTypeBadge
                                type={t.issueType}
                                taskKey={t.taskKey}
                              />
                              <Link
                                to='/tasks/$taskId'
                                params={{ taskId: t._id }}
                                className='font-medium hover:underline'
                              >
                                {t.title}
                              </Link>
                            </div>
                            <p className='text-sm text-muted-foreground'>
                              {t.description || 'No description.'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          {formatTaskAssignees(t.assignee, t.project?.lead)}
                        </TableCell>
                        <TableCell>{t.createdBy?.name || '-'}</TableCell>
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
                          <StatusBadge status={t.status} />
                        </TableCell>
                        <TableCell className='text-xs text-muted-foreground'>
                          {t.createdAt
                            ? new Date(t.createdAt).toLocaleDateString()
                            : '-'}
                        </TableCell>
                        <TableCell className='text-xs text-muted-foreground'>
                          {new Date(t.dueDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className='flex items-center gap-1'>
                            <Button
                              variant='ghost'
                              size='icon'
                              aria-label={`View ${t.title}`}
                              title='View task details'
                              onClick={() =>
                                navigate({
                                  to: '/tasks/$taskId',
                                  params: { taskId: t._id },
                                })
                              }
                            >
                              <Eye className='h-4 w-4' />
                            </Button>
                            {isAdmin ||
                            isProjectLedBy(t.project?.lead, auth.user?.id) ? (
                              <>
                                <Button
                                  variant='ghost'
                                  size='icon'
                                  aria-label={`Edit ${t.title}`}
                                  title='Edit task'
                                  onClick={() =>
                                    navigate({
                                      to: '/tasks/$taskId/edit',
                                      params: { taskId: t._id },
                                    })
                                  }
                                >
                                  <Pencil className='h-4 w-4' />
                                </Button>
                                <Button
                                  variant='ghost'
                                  size='icon'
                                  aria-label={`Delete ${t.title}`}
                                  title='Delete task'
                                  onClick={() => setTaskToDelete(t)}
                                >
                                  <Trash2 className='h-4 w-4 text-destructive' />
                                </Button>
                              </>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <FixedTablePagination
              page={currentPage}
              totalItems={projectFilteredTasks.length}
              onPageChange={setPage}
              disabled={isLoading}
            />
          </>
        )}

        <ConfirmDialog
          open={!!taskToDelete}
          onOpenChange={(open) => {
            if (!open && !deleteMutation.isPending) setTaskToDelete(null)
          }}
          title='Delete task?'
          desc={
            taskToDelete
              ? `Are you sure you want to delete "${taskToDelete.title}"? This action cannot be undone.`
              : ''
          }
          confirmText='Delete'
          destructive
          isLoading={deleteMutation.isPending}
          handleConfirm={() => {
            if (taskToDelete) deleteMutation.mutate(taskToDelete._id)
          }}
        />
      </Main>
    </>
  )
}
