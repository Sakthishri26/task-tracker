import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Eye, Save, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { IssueTypeBadge } from './components/issue-type-badge'
import { StatusBadge } from './components/status-badge'
import { TaskAttachmentsSection } from './components/task-attachments-section'

export function CreateTaskPage({ taskId }: { taskId?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { auth } = useAuthStore()

  const [projectId, setProjectId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('MEDIUM')
  const [status, setStatus] = useState('TODO')
  const [issueType, setIssueType] = useState('TASK')
  const [parentTaskId, setParentTaskId] = useState('')


  const [dueDate, setDueDate] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<string[]>([])
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([])
  const [attachmentPreview, setAttachmentPreview] = useState<{
    url: string
    name: string
    isPdf: boolean
  } | null>(null)
  const attachmentInputRef = useRef<HTMLInputElement>(null)

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
  })

  const { data: taskDetail, isLoading } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: async () => (await api.get(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  })
    const { data: projectTasks = [] } = useQuery<any[]>({
    queryKey: ['tasks', projectId],
    queryFn: async () => (await api.get(`/tasks?projectId=${projectId}`)).data,
    enabled: !!projectId && issueType === 'SUBTASK',
  })

  const availableParentTasks = projectTasks.filter(
    (t: any) => t._id !== taskId && t.issueType !== 'SUBTASK'
  )


  useEffect(() => {
    const task = taskDetail?.task
    if (!task) return
    setProjectId(task.project?._id || task.project || '')
    setTitle(task.title || '')
    setDescription(task.description || '')
    setPriority(task.priority || 'MEDIUM')
    setIssueType(task.issueType || 'TASK')
    setParentTaskId(task.parentTask?._id || task.parentTask || '')

    const normalizedStatus =
      task.status === 'PENDING'
        ? 'TODO'
        : task.status === 'COMPLETED'
          ? 'DONE'
          : task.status || 'TODO'
    setStatus(normalizedStatus)
    setDueDate(task.dueDate?.slice(0, 10) || '')
    const raw = Array.isArray(task.assignee)
      ? task.assignee
      : task.assignee
        ? [task.assignee]
        : []
    setAssigneeIds(raw.map((u: any) => u._id || u).filter(Boolean))
  }, [taskDetail])

  const manageableProjects = projects.filter(
    (p) =>
      auth.user?.role === 'ADMIN' ||
      (p.lead?._id || p.lead) === auth.user?.id
  )
  const selectedProject =
    manageableProjects.find((p) => p._id === projectId) ||
    taskDetail?.task?.project
  const projectMembers = (selectedProject?.members || []).filter(Boolean)

  const toggleMember = (id: string) =>
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )

  const handleAttachmentChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFiles = Array.from(event.target.files || [])
    event.target.value = ''
    if (selectedFiles.length === 0) return

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ]
    const validFiles = selectedFiles.filter((file) => {
      if (!allowedTypes.includes(file.type)) {
        toast.error(`${file.name}: only PDF and images are allowed`)
        return false
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: maximum file size is 5 MB`)
        return false
      }
      return true
    })

    setAttachmentFiles((prev) => [...prev, ...validFiles])
  }

  const previewAttachment = (file: File) => {
    if (attachmentPreview) URL.revokeObjectURL(attachmentPreview.url)
    setAttachmentPreview({
      url: URL.createObjectURL(file),
      name: file.name,
      isPdf: file.type === 'application/pdf',
    })
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        projectId,
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        dueDate,
        assigneeId: assigneeIds[0],
        assigneeIds,
        issueType,
        parentTaskId: issueType === 'SUBTASK' ? parentTaskId : null,

      }
      if (taskId) {
        const result = await api.patch(`/tasks/${taskId}`, payload)
        return { result, failedUploads: 0 }
      }

      const result = await api.post('/tasks', payload)
      const createdTasks = Array.isArray(result.data)
        ? result.data
        : [result.data]
      let failedUploads = 0
      for (const task of createdTasks) {
        if (!task?._id) continue
        for (const file of attachmentFiles) {
          const formData = new FormData()
          formData.append('file', file)
          try {
            await api.post(`/tasks/${task._id}/files`, formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
            })
          } catch {
            failedUploads += 1
          }
        }
      }

      return { result, failedUploads }
    },
    onSuccess: ({ failedUploads }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      if (taskId) {
        queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      }
      if (taskId) {
        toast.success('Task updated')
      } else if (failedUploads > 0) {
        toast.warning('Task created, but some attachments failed to upload')
      } else {
        toast.success('Task created')
      }
      navigate({ to: '/tasks' })
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to save task'),
  })

  const isValid =
  projectId &&
  title.trim() &&
  dueDate &&
  assigneeIds.length > 0 &&
  (issueType !== 'SUBTASK' || !!parentTaskId)


  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown compact={!!taskId} />
        </div>
      </Header>

      <Main>
        <Button asChild size='sm' className='mb-4'>
          <Link to='/tasks'>
            <ArrowLeft className='mr-2 h-4 w-4' /> Back to Tasks
          </Link>
        </Button>

        <div className='mx-auto w-full max-w-5xl'>
          <div className='mb-5 border-b pb-4 text-left'>
            <p className='mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
              {taskId ? 'Issue details' : 'New issue'}
            </p>
            <h2 className='text-2xl font-semibold tracking-tight'>
              {taskId ? 'Edit Task' : 'Create Task'}
            </h2>
          
          </div>

          {taskId && isLoading ? (
            <p className='text-sm text-muted-foreground'>Loading task...</p>
          ) : (
            <div className='w-full space-y-6 rounded-xl border border-slate-200 bg-white p-6 text-slate-950 shadow-sm dark:border-slate-200 dark:bg-white dark:text-slate-950'>
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='min-w-0 space-y-2'>
                  <Label>Project</Label>
                  <Select value={projectId} onValueChange={setProjectId}>
                    <SelectTrigger className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectValue placeholder='Select project...' />
                    </SelectTrigger>
                    <SelectContent className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      {manageableProjects.map((p) => (
                        <SelectItem key={p._id} value={p._id}>
                          [{p.code}] {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label>Title</Label>
                  <Input
                    className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder='Task title'
                  />
                </div>
              </div>

                            {issueType === 'SUBTASK' && (
                <div className='space-y-2'>
                  <Label requiredMarker>Parent Issue</Label>
                  <Select
                    value={parentTaskId}
                    onValueChange={setParentTaskId}
                    disabled={!projectId}
                  >
                    <SelectTrigger className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectValue
                        placeholder={
                          projectId
                            ? 'Select parent Epic, Story, Task, or Bug...'
                            : 'Select a project first...'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      {availableParentTasks.map((pt: any) => (
                        <SelectItem key={pt._id} value={pt._id}>
                          <span className='flex items-center gap-2'>
                            <IssueTypeBadge
                              type={pt.issueType}
                              taskKey={pt.taskKey}
                            />
                            <span>{pt.title}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}


              <div className='space-y-2'>
                <Label>Description</Label>
                <Textarea
                  className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                <div className='min-w-0 space-y-2'>
                  <Label>Priority</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectItem value='LOW'>Low</SelectItem>
                      <SelectItem value='MEDIUM'>Medium</SelectItem>
                      <SelectItem value='HIGH'>High</SelectItem>
                      <SelectItem value='URGENT'>Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label>Issue Type</Label>
                  <Select value={issueType} onValueChange={setIssueType}>
                    <SelectTrigger className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectValue>
                        <IssueTypeBadge type={issueType} showLabel />
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectItem value='TASK'>
                        <IssueTypeBadge type='TASK' showLabel />
                      </SelectItem>
                      <SelectItem value='BUG'>
                        <IssueTypeBadge type='BUG' showLabel />
                      </SelectItem>
                      <SelectItem value='STORY'>
                        <IssueTypeBadge type='STORY' showLabel />
                      </SelectItem>
                      <SelectItem value='EPIC'>
                        <IssueTypeBadge type='EPIC' showLabel />
                      </SelectItem>
                      <SelectItem value='SUBTASK'>
                        <IssueTypeBadge type='SUBTASK' showLabel />
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label>Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectValue>
                        <StatusBadge status={status} />
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectItem value='TODO'>
                        <StatusBadge status='TODO' />
                      </SelectItem>
                      <SelectItem value='IN_PROGRESS'>
                        <StatusBadge status='IN_PROGRESS' />
                      </SelectItem>
                      <SelectItem value='IN_REVIEW'>
                        <StatusBadge status='IN_REVIEW' />
                      </SelectItem>
                      <SelectItem value='DONE'>
                        <StatusBadge status='DONE' />
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label>Due Date</Label>
                  <Input
                    type='date'
                    className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <Label>Assign Team Members</Label>
                <ScrollArea className='h-36 rounded-md border border-slate-200 bg-white p-3 dark:border-slate-200 dark:bg-white'>
                  <div className='space-y-2'>
                    {projectMembers.map((m: any) => (
                      <label
                        key={m._id}
                        className='flex cursor-pointer items-center gap-2 text-sm'
                      >
                        <Checkbox
                          checked={assigneeIds.includes(m._id)}
                          onCheckedChange={() => toggleMember(m._id)}
                        />
                        <span>{m.name}</span>
                        <span className='text-xs text-slate-500'>
                          ({m.email})
                        </span>
                      </label>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {taskId && taskDetail?.task && (
                <TaskAttachmentsSection task={taskDetail.task} />
              )}

              {!taskId && (
                <div className='space-y-2 rounded-md border border-slate-200 bg-white p-3 dark:border-slate-200 dark:bg-white'>
                  <div className='flex items-center justify-between gap-3'>
                    <Label className='text-sm'>
                      Task Attachments (PDF/Image, max 5 MB)
                    </Label>
                    <input
                      ref={attachmentInputRef}
                      type='file'
                      accept='application/pdf,image/*'
                      multiple
                      className='hidden'
                      onChange={handleAttachmentChange}
                    />
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      onClick={() => attachmentInputRef.current?.click()}
                    >
                      <Upload className='mr-1 h-3.5 w-3.5' />
                      Attach
                    </Button>
                  </div>

                  {attachmentFiles.length === 0 ? (
                    <p className='text-xs text-slate-500'>
                      No task attachments selected.
                    </p>
                  ) : (
                    <div className='space-y-2'>
                      {attachmentFiles.map((file, index) => (
                        <div
                          key={`${file.name}-${file.lastModified}-${index}`}
                          className='flex items-center justify-between rounded border border-slate-200 px-2.5 py-1.5 text-xs'
                        >
                          <span className='truncate font-medium'>
                            {file.name}
                          </span>
                          <div className='flex gap-1'>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='h-7 w-7'
                              onClick={() => previewAttachment(file)}
                            >
                              <Eye className='h-3.5 w-3.5' />
                            </Button>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='h-7 w-7 text-destructive'
                              onClick={() => {
                                if (attachmentPreview) {
                                  URL.revokeObjectURL(attachmentPreview.url)
                                  setAttachmentPreview(null)
                                }
                                setAttachmentFiles((prev) =>
                                  prev.filter(
                                    (_, fileIndex) => fileIndex !== index
                                  )
                                )
                              }}
                            >
                              <Trash2 className='h-3.5 w-3.5' />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className='flex justify-end gap-2 pt-2'>
                <Button variant='outline' asChild>
                  <Link to='/tasks'>Cancel</Link>
                </Button>
                <Button
                  disabled={!isValid || saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                >
                  <Save className='mr-2 h-4 w-4' />
                  {saveMutation.isPending
                    ? 'Saving...'
                    : taskId
                      ? 'Save Changes'
                      : 'Create Task'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Main>
      <Dialog
        open={!!attachmentPreview}
        onOpenChange={(open) => {
          if (!open && attachmentPreview) {
            URL.revokeObjectURL(attachmentPreview.url)
            setAttachmentPreview(null)
          }
        }}
      >
        <DialogContent className='sm:max-w-3xl'>
          <DialogHeader>
            <DialogTitle className='truncate'>
              {attachmentPreview?.name}
            </DialogTitle>
          </DialogHeader>
          {attachmentPreview?.isPdf ? (
            <iframe
              src={attachmentPreview.url}
              title={attachmentPreview.name}
              className='h-[70vh] w-full rounded border'
            />
          ) : (
            <img
              src={attachmentPreview?.url}
              alt={attachmentPreview?.name}
              className='mx-auto max-h-[70vh] w-auto rounded object-contain'
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
