import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  SearchableTaskMultiSelect,
  SearchableTaskSelect,
} from './searchable-task-select'

const fieldClassName =
  'border-emerald-200/80 bg-white/80 focus-visible:ring-emerald-500 dark:border-emerald-900/70 dark:bg-background/70'

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: any | null
}) {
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

  const manageableProjects = projects.filter(
    (p) =>
      auth.user?.role === 'ADMIN' || (p.lead?._id || p.lead) === auth.user?.id
  )

  useEffect(() => {
    if (!open) return
    if (task) {
      setTitle(task.title || '')
      setDescription(task.description || '')
      setProjectId(task.project?._id || task.project || '')
      const assignees = Array.isArray(task.assignee)
        ? task.assignee
        : [task.assignee]
      setAssigneeIds(
        assignees
          .filter(Boolean)
          .map((assignee: any) => assignee._id || assignee)
      )
      setPriority(task.priority || 'MEDIUM')
      setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '')
    } else {
      setTitle('')
      setDescription('')
      setProjectId(manageableProjects[0]?._id || '')
      setAssigneeIds([])
      setPriority('MEDIUM')
      setDueDate('')
    }
  }, [open, task])

  const selectedProject = manageableProjects.find((p) => p._id === projectId)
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
    mutationFn: async () => {
      const payload = {
        title,
        description,
        projectId,
        assigneeIds,
        priority,
        dueDate,
      }
      return task?._id
        ? api.patch(`/tasks/${task._id}`, payload)
        : api.post('/tasks', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      if (task?._id)
        queryClient.invalidateQueries({ queryKey: ['task-detail', task._id] })
      toast.success(task ? 'Task updated' : 'Task created')
      onOpenChange(false)
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to save task'),
  })

  const isValid = title.trim() && projectId && assigneeIds.length > 0 && dueDate

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='overflow-hidden border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-green-100/80 shadow-xl shadow-emerald-950/10 sm:max-w-lg dark:border-emerald-900/70 dark:from-emerald-950/40 dark:via-background dark:to-green-950/30'>
        <DialogHeader>
          <DialogTitle className='bg-gradient-to-r from-emerald-800 via-green-700 to-teal-700 bg-clip-text text-transparent dark:from-emerald-300 dark:via-green-300 dark:to-teal-300'>
            {task ? 'Edit Task' : 'Create Task'}
          </DialogTitle>
        </DialogHeader>
        <div className='space-y-3 py-2'>
          <div className='space-y-1.5'>
            <Label
              requiredMarker
              className='text-emerald-950 dark:text-emerald-100'
            >
              Project
            </Label>
            <SearchableTaskSelect
              value={projectId}
              disabled={!!task}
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
          <div className='space-y-1.5'>
            <Label
              requiredMarker
              className='text-emerald-950 dark:text-emerald-100'
            >
              Task Title
            </Label>
            <Input
              className={fieldClassName}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className='space-y-1.5'>
            <Label className='text-emerald-950 dark:text-emerald-100'>
              Description
            </Label>
            <Textarea
              className={fieldClassName}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
            <div className='col-span-2 space-y-1.5'>
              <Label
                requiredMarker
                className='text-emerald-950 dark:text-emerald-100'
              >
                Assign To
              </Label>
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
            </div>
            <div className='space-y-1.5'>
              <Label className='text-emerald-950 dark:text-emerald-100'>
                Priority
              </Label>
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
            <div className='space-y-1.5'>
              <Label
                requiredMarker
                className='text-emerald-950 dark:text-emerald-100'
              >
                Due Date
              </Label>
              <Input
                className={fieldClassName}
                type='date'
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
        </div>
        <DialogFooter className='border-t border-emerald-200/70 pt-4 dark:border-emerald-900/70'>
          <Button
            variant='outline'
            className='border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900 dark:hover:bg-emerald-950/40'
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className='bg-gradient-to-r from-emerald-700 via-green-600 to-teal-600 text-white shadow-md shadow-emerald-900/15 hover:from-emerald-800 hover:via-green-700 hover:to-teal-700'
            disabled={!isValid || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'Saving...' : 'Save Task'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
