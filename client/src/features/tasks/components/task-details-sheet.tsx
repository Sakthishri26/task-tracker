import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Send, Clock, MessageSquare } from 'lucide-react'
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

  const content = isLoading || !task ? (
    <div className='py-12 text-center text-sm'>Loading task...</div>
  ) : (
    <div
      className={
        asPage
          ? 'space-y-5 rounded-md border border-slate-200 bg-white p-6 text-slate-950 dark:border-slate-200 dark:bg-white dark:text-slate-950'
          : 'space-y-5'
      }
    >
      {asPage ? (
        <div className='space-y-1'>
          <div className='flex items-center gap-2'>
            <Badge variant='outline'>{task.project?.code}</Badge>
            <span className='text-muted-foreground text-xs font-medium'>{task.project?.name}</span>
            <Badge>{task.priority}</Badge>
          </div>
          <h2 className='pt-1 text-xl font-semibold'>{task.title}</h2>
        </div>
      ) : (
        <SheetHeader>
          <div className='flex items-center gap-2 pr-6'>
            <Badge variant='outline'>{task.project?.code}</Badge>
            <span className='text-muted-foreground text-xs font-medium'>{task.project?.name}</span>
            <Badge>{task.priority}</Badge>
          </div>
          <SheetTitle className='pt-1 text-xl'>{task.title}</SheetTitle>
        </SheetHeader>
      )}

      <div className='space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-sm dark:border-slate-200 dark:bg-white'>
        <p className='text-xs text-muted-foreground'>{task.description || 'No description.'}</p>
        <div className='grid grid-cols-2 gap-3 border-t pt-2 text-xs'>
          <div><span className='block text-muted-foreground'>Assignee</span><strong>{getTaskAssigneeNames(task.assignee) || 'Unassigned'}</strong></div>
          <div><span className='block text-muted-foreground'>Create Date</span><strong>{task.createdAt ? new Date(task.createdAt).toLocaleDateString() : '-'}</strong></div>
          <div><span className='block text-muted-foreground'>Due Date</span><strong>{new Date(task.dueDate).toLocaleDateString()}</strong></div>
        </div>
                <div className='space-y-1.5 border-t pt-2'>
          <Label className='text-xs'>Status</Label>
          <Select
            value={
              task.status === 'PENDING'
                ? 'TODO'
                : task.status === 'COMPLETED'
                  ? 'DONE'
                  : task.status
            }
            onValueChange={(val) => statusMutation.mutate(val)}
          >
            <SelectTrigger className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
              <SelectValue placeholder='Select status' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='TODO'>To Do</SelectItem>
              <SelectItem value='IN_PROGRESS'>In Progress</SelectItem>
              <SelectItem value='IN_REVIEW'>In Review</SelectItem>
              <SelectItem value='DONE'>Done</SelectItem>
            </SelectContent>
          </Select>
        </div>

      </div>

      <TaskAttachmentsSection task={task} />

      <Tabs defaultValue='comments'>
        <TabsList className='grid w-full grid-cols-2'>
          <TabsTrigger value='comments'><MessageSquare className='mr-1.5 h-3.5 w-3.5' />Comments ({comments.length})</TabsTrigger>
          <TabsTrigger value='history'><Clock className='mr-1.5 h-3.5 w-3.5' />History ({history.length})</TabsTrigger>
        </TabsList>
        <TabsContent value='comments' className='space-y-3 pt-2'>
          <div className='max-h-56 space-y-2 overflow-y-auto'>
            {comments.map((c: any) => (
              <div key={c._id} className='rounded border p-2.5 text-xs'>
                <div className='flex justify-between font-medium'><span>{c.user?.name}</span><span className='text-muted-foreground'>{new Date(c.createdAt).toLocaleString()}</span></div>
                <p className='mt-1 text-sm'>{c.message}</p>
              </div>
            ))}
          </div>
          <div className='flex gap-2'>
            <Input
              className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'
              placeholder='Write a comment...'
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) =>
                e.key === 'Enter' &&
                commentText.trim() &&
                commentMutation.mutate()
              }
            />
            <Button size='icon' disabled={!commentText.trim() || commentMutation.isPending} onClick={() => commentMutation.mutate()}><Send className='h-4 w-4' /></Button>
          </div>
        </TabsContent>
        <TabsContent value='history' className='space-y-2 pt-2'>
          {history.map((h: any) => (
            <div key={h._id} className='flex justify-between border-b pb-2 text-xs'>
              <span><strong>{h.actor?.name}</strong>: {h.details}</span>
              <span className='text-muted-foreground'>{new Date(h.createdAt).toLocaleDateString()}</span>
            </div>
          ))}
        </TabsContent>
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
        <Main className='mx-auto w-full max-w-3xl space-y-4'>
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
