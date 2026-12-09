import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  SearchableTaskMultiSelect,
  SearchableTaskSelect,
} from './components/searchable-task-select'

export function CreateTaskPage({ taskId }: { taskId?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { auth } = useAuthStore()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [projectId, setProjectId] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<string[]>([])
  const [priority, setPriority] = useState('MEDIUM')
  const [dueDate, setDueDate] = useState('')

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
  })

  const { data: taskData } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: async () => (await api.get(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  })

  useEffect(() => {
    const task = taskData?.task
    if (!task) return
    setTitle(task.title || '')
    setDescription(task.description || '')
    setProjectId(task.project?._id || task.project || '')
    const assignees = Array.isArray(task.assignee)
      ? task.assignee
      : [task.assignee]
    setAssigneeIds(
      assignees.filter(Boolean).map((assignee: any) => assignee._id || assignee)
    )
    setPriority(task.priority || 'MEDIUM')
    setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '')
  }, [taskData])

  const manageableProjects = projects.filter(
    (project) =>
      auth.user?.role === 'ADMIN' ||
      (project.lead?._id || project.lead) === auth.user?.id
  )

  useEffect(() => {
    if (!projectId && !taskId && manageableProjects.length > 0) {
      setProjectId(manageableProjects[0]._id)
    }
  }, [manageableProjects, projectId, taskId])

  const selectedProject = manageableProjects.find(
    (project) => project._id === projectId
  )
  const assignableUsers = selectedProject
    ? Array.from(
        new Map(
          [selectedProject.lead, ...(selectedProject.members || [])]
            .filter(Boolean)
            .map((user: any) => [user._id, user])
        ).values()
      )
    : []

  const saveMutation = useMutation({
    mutationFn: () =>
      taskId
        ? api.patch(`/tasks/${taskId}`, {
            title,
            description,
            projectId,
            assigneeIds,
            priority,
            dueDate,
          })
        : api.post('/tasks', {
            title,
            description,
            projectId,
            assigneeIds,
            priority,
            dueDate,
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      toast.success(taskId ? 'Task updated' : 'Task created')
      if (taskId)
        queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      navigate({ to: '/tasks' })
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to save task'),
  })

  const isValid =
    title.trim().length > 0 &&
    projectId.length > 0 &&
    assigneeIds.length > 0 &&
    dueDate.length > 0

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mx-auto w-full max-w-3xl'>
          <div className='mb-6 text-center'>
            <div className='flex justify-start'>
              <Button variant='ghost' asChild className='mb-3 -ml-3'>
                <Link to='/tasks'>
                  <ArrowLeft className='mr-2 h-4 w-4' /> Back to Tasks
                </Link>
              </Button>
            </div>
            <h2 className='text-2xl font-bold tracking-tight'>
              {taskId ? 'Edit Task' : 'Create Task'}
            </h2>
            <p className='text-muted-foreground'>
              {taskId
                ? 'Update task details and assignment.'
                : 'Create a task and assign it to one or more team members.'}
            </p>
          </div>

          <div className='w-full space-y-5 rounded-md border p-6'>
            <div className='space-y-2'>
              <Label requiredMarker>Project</Label>
              <SearchableTaskSelect
                value={projectId}
                placeholder='Select project...'
                searchPlaceholder='Search projects...'
                options={manageableProjects.map((project) => ({
                  value: project._id,
                  label: `[${project.code}] ${project.name}`,
                  keywords: project.name,
                }))}
                onValueChange={(value) => {
                  setProjectId(value)
                  setAssigneeIds([])
                }}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='title' requiredMarker>
                Task Title
              </Label>
              <Input
                id='title'
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='description'>Description</Label>
              <Textarea
                id='description'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label requiredMarker>Assign To</Label>
                <SearchableTaskMultiSelect
                  values={assigneeIds}
                  placeholder='Select team members...'
                  searchPlaceholder='Search team members...'
                  options={assignableUsers.map((user: any) => ({
                    value: user._id,
                    label: user.name,
                    keywords: user.email,
                  }))}
                  onValuesChange={setAssigneeIds}
                />
                <p className='text-xs text-muted-foreground'>
                  Select one or more members from this project.
                </p>
              </div>
              <div className='space-y-2'>
                <Label>Priority</Label>
                <SearchableTaskSelect
                  value={priority}
                  placeholder='Select priority...'
                  searchPlaceholder='Search priorities...'
                  options={[
                    { value: 'LOW', label: 'Low' },
                    { value: 'MEDIUM', label: 'Medium' },
                    { value: 'HIGH', label: 'High' },
                    { value: 'URGENT', label: 'Urgent' },
                  ]}
                  onValueChange={setPriority}
                />
              </div>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='dueDate' requiredMarker>
                Due Date
              </Label>
              <Input
                id='dueDate'
                type='date'
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className='flex justify-end gap-2 border-t pt-5'>
              <Button variant='outline' asChild>
                <Link to='/tasks'>Cancel</Link>
              </Button>
              <Button
                disabled={!isValid || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                <Plus className='mr-2 h-4 w-4' />
                {saveMutation.isPending
                  ? 'Saving...'
                  : taskId
                    ? 'Save Task'
                    : 'Create Task'}
              </Button>
            </div>
          </div>
        </div>
      </Main>
    </>
  )
}
