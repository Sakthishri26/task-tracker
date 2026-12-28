import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Folder,
  MessageSquare,
  Send,
  Tag,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { TaskAttachmentsSection } from './task-attachments-section'

const getTaskAssigneeNames = (assignee: any) =>
  (Array.isArray(assignee) ? assignee : assignee ? [assignee] : [])
    .map((user: any) => user.name)
    .filter(Boolean)
    .join(', ')

export function TaskDetailsSheet({ taskId, onClose, asPage = false }: { taskId: string | null; onClose?: () => void; asPage?: boolean }) {
  const queryClient = useQueryClient()
  const [commentText, setCommentText] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: async () => (await api.get(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  })

    const statusMutation = useMutation({
    mutationFn: async (status: string) => api.patch(`/tasks/${taskId}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Status updated')
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Update failed'),
  })


  const commentMutation = useMutation({
    mutationFn: async () => api.post(`/tasks/${taskId}/comments`, { message: commentText }),
    onSuccess: () => {
      setCommentText('')
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      toast.success('Comment posted')
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to comment'),
  })

  const task = data?.task
  const comments = data?.comments || []
  const history = data?.history || []

  const normalizedStatus =
    task?.status === 'PENDING'
      ? 'TODO'
      : task?.status === 'COMPLETED'
        ? 'DONE'
        : task?.status

  const statusSelect = task ? (
    <Select
      value={normalizedStatus}
      onValueChange={(val) => statusMutation.mutate(val)}
    >
      <SelectTrigger className='h-9 border-blue-200 bg-blue-50 text-blue-700 dark:bg-blue-50 dark:text-blue-700'>
        <SelectValue placeholder='Select status' />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value='TODO'>To Do</SelectItem>
        <SelectItem value='IN_PROGRESS'>In Progress</SelectItem>
        <SelectItem value='IN_REVIEW'>In Review</SelectItem>
        <SelectItem value='DONE'>Done</SelectItem>
      </SelectContent>
    </Select>
  ) : null

  const commentsPanel = (
    <TabsContent value='comments' className='space-y-4 pt-4'>
      <div className='max-h-72 space-y-3 overflow-y-auto'>
        {comments.length === 0 ? (
          <p className='text-sm text-muted-foreground'>No comments yet.</p>
        ) : (
          comments.map((c: any) => (
            <div key={c._id} className='rounded-lg border bg-white p-3 text-sm'>
              <div className='flex justify-between gap-3 font-medium'>
                <span>{c.user?.name}</span>
                <span className='text-xs text-muted-foreground'>
                  {new Date(c.createdAt).toLocaleString()}
                </span>
              </div>
              <p className='mt-2 text-sm'>{c.message}</p>
            </div>
          ))
        )}
      </div>
      <div className='flex gap-2'>
        <Input
          className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'
          placeholder='Add a comment...'
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) =>
            e.key === 'Enter' &&
            commentText.trim() &&
            commentMutation.mutate()
          }
        />
        <Button
          size='icon'
          disabled={!commentText.trim() || commentMutation.isPending}
          onClick={() => commentMutation.mutate()}
        >
          <Send className='h-4 w-4' />
        </Button>
      </div>
    </TabsContent>
  )

  const historyPanel = (
    <TabsContent value='history' className='space-y-3 pt-4'>
      {history.length === 0 ? (
        <p className='text-sm text-muted-foreground'>No activity yet.</p>
      ) : (
        history.map((h: any) => (
          <div
            key={h._id}
            className='flex justify-between gap-4 border-b pb-3 text-sm'
          >
            <span>
              <strong>{h.actor?.name}</strong>: {h.details}
            </span>
            <span className='shrink-0 text-xs text-muted-foreground'>
              {new Date(h.createdAt).toLocaleDateString()}
            </span>
          </div>
        ))
      )}
    </TabsContent>
  )

  const content = isLoading || !task ? (
    <div className='py-12 text-center text-sm'>Loading task...</div>
  ) : asPage ? (
    <div className='overflow-hidden rounded-lg border bg-white shadow-sm dark:bg-white dark:text-slate-950'>
      <div className='border-b px-6 py-5'>
        <div className='flex flex-wrap items-center gap-2 text-xs'>
          <Badge variant='outline'>{task.project?.code}</Badge>
          <span className='text-muted-foreground'>{task.project?.name}</span>
          <span className='text-muted-foreground'>/</span>
          <span className='font-medium text-slate-600'>Task details</span>
        </div>
        <div className='mt-4 flex flex-wrap items-start justify-between gap-4'>
          <div className='min-w-0'>
            <h1 className='text-2xl font-semibold tracking-tight'>
              {task.title}
            </h1>
            <div className='mt-3 flex flex-wrap items-center gap-2'>
              <Badge>{task.priority}</Badge>
              <span className='text-xs text-muted-foreground'>
                Created{' '}
                {task.createdAt
                  ? new Date(task.createdAt).toLocaleDateString()
                  : '-'}
              </span>
            </div>
          </div>
          <div className='w-44'>{statusSelect}</div>
        </div>
      </div>

      <div className='grid lg:grid-cols-[minmax(0,1fr)_330px]'>
        <div className='min-w-0 px-6 py-5'>
          <section>
            <h2 className='text-sm font-semibold'>Description</h2>
            <p className='mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600'>
              {task.description || 'No description.'}
            </p>
          </section>

          <section className='mt-6 border-t pt-5'>
            <TaskAttachmentsSection task={task} />
          </section>

          <section className='mt-6 border-t pt-5'>
            <Tabs defaultValue='comments'>
              <div className='flex items-center justify-between gap-4'>
                <h2 className='text-sm font-semibold'>Activity</h2>
                <TabsList className='grid grid-cols-2'>
                  <TabsTrigger value='comments'>
                    <MessageSquare className='mr-1.5 h-3.5 w-3.5' />
                    Comments ({comments.length})
                  </TabsTrigger>
                  <TabsTrigger value='history'>
                    <Clock className='mr-1.5 h-3.5 w-3.5' />
                    History ({history.length})
                  </TabsTrigger>
                </TabsList>
              </div>
              {commentsPanel}
              {historyPanel}
            </Tabs>
          </section>
        </div>

        <aside className='border-t bg-slate-50/70 px-6 py-5 lg:border-l lg:border-t-0'>
          <h2 className='text-sm font-semibold'>Details</h2>
          <dl className='mt-4 divide-y text-sm'>
            <div className='flex items-center gap-3 py-3'>
              <UserRound className='h-4 w-4 text-slate-400' />
              <dt className='text-muted-foreground'>Assignee</dt>
              <dd className='ml-auto text-right font-medium'>
                {getTaskAssigneeNames(task.assignee) || 'Unassigned'}
              </dd>
            </div>
            <div className='flex items-center gap-3 py-3'>
              <Folder className='h-4 w-4 text-slate-400' />
              <dt className='text-muted-foreground'>Project</dt>
              <dd className='ml-auto text-right font-medium'>
                {task.project?.name || '-'}
              </dd>
            </div>
            <div className='flex items-center gap-3 py-3'>
              <Tag className='h-4 w-4 text-slate-400' />
              <dt className='text-muted-foreground'>Priority</dt>
              <dd className='ml-auto text-right font-medium'>
                {task.priority}
              </dd>
            </div>
            <div className='flex items-center gap-3 py-3'>
              <CalendarDays className='h-4 w-4 text-slate-400' />
              <dt className='text-muted-foreground'>Due date</dt>
              <dd className='ml-auto text-right font-medium'>
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString()
                  : '-'}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  ) : (
    <div className='space-y-5'>
      <SheetHeader>
        <div className='flex items-center gap-2 pr-6'>
          <Badge variant='outline'>{task.project?.code}</Badge>
          <span className='text-muted-foreground text-xs font-medium'>
            {task.project?.name}
          </span>
          <Badge>{task.priority}</Badge>
        </div>
        <SheetTitle className='pt-1 text-xl'>{task.title}</SheetTitle>
      </SheetHeader>

      <div className='space-y-3 rounded-lg border p-4 text-sm'>
        <p className='text-sm text-muted-foreground'>
          {task.description || 'No description.'}
        </p>
        <div className='grid grid-cols-2 gap-3 border-t pt-3 text-xs'>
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
            <strong>
              {task.dueDate
                ? new Date(task.dueDate).toLocaleDateString()
                : '-'}
            </strong>
          </div>
        </div>
        <div className='space-y-1.5 border-t pt-3'>
          <Label className='text-xs'>Status</Label>
          {statusSelect}
        </div>
      </div>

      <TaskAttachmentsSection task={task} />

      <Tabs defaultValue='comments'>
        <TabsList className='grid w-full grid-cols-2'>
          <TabsTrigger value='comments'>
            <MessageSquare className='mr-1.5 h-3.5 w-3.5' />
            Comments ({comments.length})
          </TabsTrigger>
          <TabsTrigger value='history'>
            <Clock className='mr-1.5 h-3.5 w-3.5' />
            History ({history.length})
          </TabsTrigger>
        </TabsList>
        {commentsPanel}
        {historyPanel}
      </Tabs>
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
        <Main className='mx-auto w-full max-w-7xl space-y-4'>
          <Button variant='outline' size='sm' asChild>
            <Link
              to='/tasks'
              search={cameFromBoard ? ({ view: 'board' } as never) : undefined}
            >
              <ArrowLeft className='mr-2 h-4 w-4' /> Back to Tasks
            </Link>
          </Button>
          {content}
        </Main>
      </>
    )
  }


  return (
    <Sheet open={!!taskId} onOpenChange={(o) => !o && onClose?.()}>
      <SheetContent className='overflow-y-auto sm:max-w-lg'>{content}</SheetContent>
    </Sheet>
  )
}
