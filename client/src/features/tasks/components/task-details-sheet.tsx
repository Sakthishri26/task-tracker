import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Folder,
  MessageSquare,
  Pencil,
  Tag,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { IssueTypeBadge } from './issue-type-badge'
import { StatusBadge } from './status-badge'
import { TaskAttachmentsSection } from './task-attachments-section'
import { RichCommentEditor } from './rich-comment-editor'


const getTaskAssigneeNames = (assignee: any) =>
  (Array.isArray(assignee) ? assignee : assignee ? [assignee] : [])
    .map((user: any) => user.name)
    .filter(Boolean)
    .join(', ')

export function TaskDetailsSheet({
  taskId,
  onClose,
  asPage = false,
}: {
  taskId: string | null
  onClose?: () => void
  asPage?: boolean
}) {
  const { auth } = useAuthStore()
  const queryClient = useQueryClient()
  const [commentText, setCommentText] = useState('')
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingCommentText, setEditingCommentText] = useState('')
  const [commentToDelete, setCommentToDelete] = useState<{
    _id: string
    message: string
  } | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: async () => (await api.get(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  })

  const { data: allUsers = [] } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  })

  const commentMutation = useMutation({
    mutationFn: async () =>
      api.post(`/tasks/${taskId}/comments`, { message: commentText }),
    onSuccess: () => {
      setCommentText('')
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      toast.success('Comment posted')
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to comment'),
  })

  function renderFormattedComment(text: string) {
  const parts = text.split(/(@[A-Za-z0-9_.-]+(?:\s[A-Za-z0-9_.-]+)?|\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g)
  return parts.map((part, idx) => {
    if (part.startsWith('@')) {
      return (
        <span
          key={idx}
          className='rounded bg-[#E9F2FF] px-1 py-0.5 font-medium text-[#0C66E4]'
        >
          {part}
        </span>
      )
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className='rounded bg-[#F1F2F4] px-1 py-0.5 font-mono text-xs text-[#172B4D]'
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/)
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target='_blank'
          rel='noreferrer'
          className='text-[#0C66E4] underline'
        >
          {linkMatch[1]}
        </a>
      )
    }
    return <span key={idx}>{part}</span>
  })
}


  const editCommentMutation = useMutation({
    mutationFn: async ({
      commentId,
      message,
    }: {
      commentId: string
      message: string
    }) => api.patch(`/tasks/${taskId}/comments/${commentId}`, { message }),
    onSuccess: () => {
      setEditingCommentId(null)
      setEditingCommentText('')
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      toast.success('Comment updated')
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to edit comment'),
  })

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) =>
      api.delete(`/tasks/${taskId}/comments/${commentId}`),
    onSuccess: () => {
      setCommentToDelete(null)
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      toast.success('Comment deleted')
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete comment'),
  })

  const task = data?.task
  const comments = data?.comments || []
  const history = data?.history || []
  const subtasks = data?.subtasks || []


   const projectPeople = [
    task?.project?.lead,
    ...(task?.project?.members || []),
    ...(Array.isArray(task?.assignee)
      ? task.assignee
      : task?.assignee
        ? [task.assignee]
        : []),
  ].filter((u: any) => u && u._id && u.name)

  const mentionSource = projectPeople.length > 0 ? projectPeople : allUsers

  const mentionUsers = Array.from(
    new Map(
      mentionSource
        .filter((u: any) => u && u._id && u.name)
        .map((u: any) => [u._id, { _id: u._id, name: u.name, email: u.email }])
    ).values()
  )



  const isAdmin = auth.user?.role === 'ADMIN'
  const leadId = task?.project?.lead?._id || task?.project?.lead
  const canEditTask = isAdmin || (!!auth.user?.id && leadId === auth.user.id)

  const content =
    isLoading || !task ? (
      <div className='py-12 text-center text-sm'>Loading task...</div>
    ) : (
      <div
        className={
          asPage
            ? 'overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-950 shadow-sm dark:border-slate-200 dark:bg-white dark:text-slate-950'
            : 'space-y-5'
        }
      >
        {asPage ? (
          <div className='border-b border-slate-200 px-6 py-5'>
            <div className='mb-3 flex items-center gap-2 text-xs'>
              <Badge
                variant='outline'
                className='border-slate-200 px-2 py-1 text-slate-600'
              >
                {task.taskKey || task.project?.code || 'TASK'}
              </Badge>
              <span className='text-slate-500'>{task.project?.name}</span>
              <span className='text-slate-400'>/</span>
              <span className='text-slate-600'>Task details</span>
            </div>
            <div className='flex items-start justify-between gap-4'>
              <h1 className='max-w-[760px] text-[24px] font-semibold leading-tight tracking-tight text-slate-950'>
                {task.title}
              </h1>
              {task.parentTask && (
  <div className='pt-1 text-xs text-muted-foreground'>
    Parent:{' '}
    <Link
      to='/tasks/$taskId'
      params={{ taskId: task.parentTask._id }}
      className='inline-flex items-center gap-1.5 font-medium text-primary hover:underline'
    >
      <IssueTypeBadge
        type={task.parentTask.issueType}
        taskKey={task.parentTask.taskKey}
      />
      <span>{task.parentTask.title}</span>
    </Link>
  </div>
)}

              <StatusBadge status={task.status} />
            </div>
            <div className='mt-3 flex items-center gap-2'>
              <Badge className='bg-emerald-700 text-white hover:bg-emerald-700'>
                {task.priority}
              </Badge>
              <span className='text-xs text-slate-500'>
                Created{' '}
                {task.createdAt
                  ? new Date(task.createdAt).toLocaleDateString()
                  : '-'}
              </span>
            </div>
          </div>
        ) : (
          <SheetHeader>
            <div className='flex flex-wrap items-center gap-2 pr-6'>
              <Badge variant='outline'>{task.project?.code}</Badge>
              <IssueTypeBadge
                type={task.issueType}
                taskKey={task.taskKey}
                showLabel
              />
              <span className='text-xs font-medium text-muted-foreground'>
                {task.project?.name}
              </span>
              <Badge>{task.priority}</Badge>
              <StatusBadge status={task.status} />
            </div>
            <SheetTitle className='pt-1 text-xl'>{task.title}</SheetTitle>
          </SheetHeader>
        )}

        {asPage ? (
          <div className='grid lg:grid-cols-[minmax(0,1fr)_300px]'>
            <div className='min-w-0 space-y-5 px-6 py-5 lg:border-r lg:border-slate-200'>
              <section>
                <h2 className='mb-2 text-sm font-semibold text-slate-900'>
                  Description
                </h2>
                <div className='text-sm leading-6 text-slate-700'>
                  {task.description || 'No description provided.'}
                </div>
              </section>
              {subtasks.length > 0 && (
  <div className='space-y-2.5 rounded-lg border border-border bg-card p-4'>
    <span className='block text-xs font-semibold tracking-wide text-foreground uppercase'>
      Subtasks ({subtasks.filter((s: any) => s.status === 'DONE').length}/
      {subtasks.length})
    </span>
    <div className='divide-y divide-border'>
      {subtasks.map((sub: any) => (
        <Link
          key={sub._id}
          to='/tasks/$taskId'
          params={{ taskId: sub._id }}
          className='flex items-center justify-between gap-3 py-2 text-xs transition hover:bg-muted/50'
        >
          <div className='flex min-w-0 items-center gap-2'>
            <IssueTypeBadge type={sub.issueType} taskKey={sub.taskKey} />
            <span className='truncate font-medium text-foreground'>
              {sub.title}
            </span>
          </div>
          <StatusBadge status={sub.status} />
        </Link>
      ))}
    </div>
  </div>
)}

              <TaskAttachmentsSection task={task} />
            </div>

            <aside className='bg-slate-50/60 px-5 py-5'>
              <h2 className='mb-4 text-sm font-semibold text-slate-900'>
                Details
              </h2>
              <dl className='space-y-4 text-xs'>
                <div className='grid grid-cols-[20px_72px_1fr] items-start gap-2'>
                  <UserRound className='h-4 w-4 text-slate-400' />
                  <dt className='text-slate-500'>Assignee</dt>
                  <dd className='text-right font-semibold text-slate-900'>
                    {getTaskAssigneeNames(task.assignee) || 'Unassigned'}
                  </dd>
                </div>
                <div className='grid grid-cols-[20px_72px_1fr] items-start gap-2'>
                  <Folder className='h-4 w-4 text-slate-400' />
                  <dt className='text-slate-500'>Project</dt>
                  <dd className='text-right font-semibold leading-4 text-slate-900'>
                    {task.project?.name || '-'}
                  </dd>
                </div>
                <div className='grid grid-cols-[20px_72px_1fr] items-start gap-2'>
                  <Tag className='h-4 w-4 text-slate-400' />
                  <dt className='text-slate-500'>Priority</dt>
                  <dd className='text-right font-semibold text-slate-900'>
                    {task.priority}
                  </dd>
                </div>
                <div className='grid grid-cols-[20px_72px_1fr] items-start gap-2'>
                  <CalendarDays className='h-4 w-4 text-slate-400' />
                  <dt className='text-slate-500'>Due date</dt>
                  <dd className='text-right font-semibold text-slate-900'>
                    {task.dueDate
                      ? new Date(task.dueDate).toLocaleDateString()
                      : '-'}
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        ) : (
          <>
            <div className='space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-sm dark:border-slate-200 dark:bg-white'>
              <p className='text-xs text-muted-foreground'>
                {task.description || 'No description.'}
              </p>
              <div className='grid grid-cols-2 gap-3 border-t pt-2 text-xs'>
                <div>
                  <span className='block text-muted-foreground'>Assignee</span>
                  <strong>
                    {getTaskAssigneeNames(task.assignee) || 'Unassigned'}
                  </strong>
                </div>
                <div>
                  <span className='block text-muted-foreground'>Create Date</span>
                  <strong>
                    {task.createdAt
                      ? new Date(task.createdAt).toLocaleDateString()
                      : '-'}
                  </strong>
                </div>
                <div>
                  <span className='block text-muted-foreground'>Due Date</span>
                  <strong>{new Date(task.dueDate).toLocaleDateString()}</strong>
                </div>
                <div>
                  <Label className='mb-1 block text-xs font-normal text-muted-foreground'>
                    Status
                  </Label>
                  <StatusBadge status={task.status} />
                </div>
              </div>
            </div>
            <TaskAttachmentsSection task={task} />
          </>
        )}

        <div className={asPage ? 'border-t border-slate-200 px-6 py-5' : ''}>
        <Tabs defaultValue='history' className='space-y-3'>
          <div className='flex items-center justify-between gap-3'>
            {asPage && (
              <h2 className='text-sm font-semibold text-slate-900'>Activity</h2>
            )}
            <TabsList className='ml-auto h-9 w-auto rounded-full border bg-slate-50 p-1'>
              <TabsTrigger
                value='comments'
                className='rounded-full px-3 data-[state=active]:bg-white'
              >
                <MessageSquare className='mr-1.5 h-3.5 w-3.5' />
                Comments ({comments.length})
              </TabsTrigger>
              <TabsTrigger
                value='history'
                className='rounded-full px-3 data-[state=active]:bg-white'
              >
                <Clock className='mr-1.5 h-3.5 w-3.5' />
                History ({history.length})
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='comments' className='space-y-3 pt-2'>
            <div className='max-h-64 space-y-2 overflow-y-auto'>
              {comments.map((c: any) => {
                const commentOwnerId = c.user?._id || c.user
                const isOwnComment =
                  !!auth.user?.id && commentOwnerId === auth.user.id
                const isEditingThis = editingCommentId === c._id

                return (
                  <div key={c._id} className='rounded border p-2.5 text-xs'>
                    <div className='flex items-center justify-between gap-2 font-medium'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <span>{c.user?.name}</span>
                        <span className='font-normal text-muted-foreground'>
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                        {c.isEdited && (
                          <span className='text-[11px] font-normal italic text-muted-foreground'>
                            edited
                          </span>
                        )}
                      </div>

                      {isOwnComment && !isEditingThis && (
                        <div className='flex items-center gap-0.5'>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='h-6 w-6'
                            title='Edit comment'
                            onClick={() => {
                              setEditingCommentId(c._id)
                              setEditingCommentText(c.message)
                            }}
                          >
                            <Pencil className='h-3 w-3' />
                          </Button>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='h-6 w-6 text-destructive'
                            title='Delete comment'
                            onClick={() =>
                              setCommentToDelete({
                                _id: c._id,
                                message: c.message,
                              })
                            }
                          >
                            <Trash2 className='h-3 w-3' />
                          </Button>
                        </div>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className='mt-2 flex items-center gap-1.5'>
                        <Input
                          className='h-8 bg-white text-xs text-slate-950 dark:bg-white dark:text-slate-950'
                          value={editingCommentText}
                          onChange={(e) =>
                            setEditingCommentText(e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (
                              e.key === 'Enter' &&
                              editingCommentText.trim()
                            ) {
                              editCommentMutation.mutate({
                                commentId: c._id,
                                message: editingCommentText.trim(),
                              })
                            } else if (e.key === 'Escape') {
                              setEditingCommentId(null)
                            }
                          }}
                        />
                        <Button
                          type='button'
                          size='icon'
                          className='h-8 w-8 shrink-0'
                          disabled={
                            !editingCommentText.trim() ||
                            editCommentMutation.isPending
                          }
                          onClick={() =>
                            editCommentMutation.mutate({
                              commentId: c._id,
                              message: editingCommentText.trim(),
                            })
                          }
                        >
                          <Check className='h-3.5 w-3.5' />
                        </Button>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8 shrink-0'
                          onClick={() => setEditingCommentId(null)}
                        >
                          <X className='h-3.5 w-3.5' />
                        </Button>
                      </div>
                    ) : (
                      <p className='mt-1 whitespace-pre-wrap text-sm'>
                        {renderFormattedComment(c.message)}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
            <div className='flex gap-2'>
              <RichCommentEditor
  value={commentText}
  onChange={setCommentText}
  onSubmit={() => commentMutation.mutate()}
  isSubmitting={commentMutation.isPending}
  mentionUsers={mentionUsers}
/>

            </div>
          </TabsContent>
          <TabsContent value='history' className='space-y-2 pt-2'>
            {history.map((h: any) => (
              <div
                key={h._id}
                className='flex justify-between border-b pb-2 text-xs'
              >
                <span>
                  <strong>{h.actor?.name}</strong>: {h.details}
                </span>
                <span className='text-muted-foreground'>
                  {new Date(h.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </TabsContent>
        </Tabs>
        </div>

        <ConfirmDialog
          open={!!commentToDelete}
          onOpenChange={(open) => {
            if (!open && !deleteCommentMutation.isPending) {
              setCommentToDelete(null)
            }
          }}
          title='Delete comment?'
          desc='Are you sure you want to delete this comment? This action cannot be undone.'
          confirmText='Delete'
          destructive
          isLoading={deleteCommentMutation.isPending}
          handleConfirm={() => {
            if (commentToDelete) {
              deleteCommentMutation.mutate(commentToDelete._id)
            }
          }}
        />
      </div>
    )

  if (asPage) {
    const cameFromBoard =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('view') === 'board'

    return (
      <>
        <Header fixed>
          <div className='ms-auto flex items-center gap-3'>
            <ThemeSwitch />
            <ProfileDropdown />
          </div>
        </Header>
        <Main className='mx-auto w-full max-w-6xl space-y-4'>
                    <div className='flex items-center justify-between gap-2'>
            <Button size='sm' asChild>
              <Link
                to='/tasks'
                search={cameFromBoard ? { view: 'board' } : undefined}
              >
                <ArrowLeft className='mr-2 h-4 w-4' /> Back to Tasks
              </Link>
            </Button>

            {task && canEditTask && (
              <Button size='sm' asChild>
                <Link to='/tasks/$taskId/edit' params={{ taskId: task._id }}>
                  <Pencil className='mr-2 h-4 w-4' /> Edit Task
                </Link>
              </Button>
            )}
          </div>

          {content}
        </Main>
      </>
    )
  }

  return (
    <Sheet open={!!taskId} onOpenChange={(o) => !o && onClose?.()}>
      <SheetContent className='overflow-y-auto sm:max-w-lg'>
        {content}
      </SheetContent>
    </Sheet>
  )
}
