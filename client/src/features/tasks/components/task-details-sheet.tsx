import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Send, Clock, MessageSquare, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  const navigate = useNavigate()
  const { auth } = useAuthStore()
  const queryClient = useQueryClient()
  const [commentText, setCommentText] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: async () => (await api.get(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  })

  const statusMutation = useMutation({
    mutationFn: async (status: string) =>
      api.patch(`/tasks/${taskId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Status updated')
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Update failed'),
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

  const task = data?.task
  const comments = data?.comments || []
  const history = data?.history || []
  const canManage =
    auth.user?.role === 'ADMIN' ||
    (task?.project?.lead?._id || task?.project?.lead) === auth.user?.id

  const content =
    isLoading || !task ? (
      <div className='py-12 text-center text-sm'>Loading task...</div>
    ) : (
      <div className='space-y-5'>
        {asPage ? (
          <div className='space-y-1'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2'>
                <Badge variant='outline'>{task.project?.code}</Badge>
                <Badge>{task.priority}</Badge>
              </div>
              {canManage && (
                <Button
                  size='sm'
                  variant='outline'
                  onClick={() =>
                    navigate({
                      to: '/tasks/$taskId/edit',
                      params: { taskId: task._id },
                    })
                  }
                >
                  <Pencil className='mr-1.5 h-3.5 w-3.5' /> Edit
                </Button>
              )}
            </div>
            <h2 className='pt-1 text-xl font-semibold'>{task.title}</h2>
          </div>
        ) : (
          <SheetHeader>
            <div className='flex items-center justify-between gap-2 pr-6'>
              <div className='flex items-center gap-2'>
                <Badge variant='outline'>{task.project?.code}</Badge>
                <Badge>{task.priority}</Badge>
              </div>
              {canManage && (
                <Button
                  size='sm'
                  variant='outline'
                  onClick={() =>
                    navigate({
                      to: '/tasks/$taskId/edit',
                      params: { taskId: task._id },
                    })
                  }
                >
                  <Pencil className='mr-1.5 h-3.5 w-3.5' /> Edit
                </Button>
              )}
            </div>
            <SheetTitle className='pt-1 text-xl'>{task.title}</SheetTitle>
          </SheetHeader>
        )}

        <div className='space-y-3 rounded-lg border p-4 text-sm'>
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
              <span className='block text-muted-foreground'>Due Date</span>
              <strong>{new Date(task.dueDate).toLocaleDateString()}</strong>
            </div>
          </div>
          <div className='space-y-1.5 border-t pt-2'>
            <Label className='text-xs'>Status</Label>
            <Select
              value={task.status}
              onValueChange={(val) => statusMutation.mutate(val)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='PENDING'>Pending</SelectItem>
                <SelectItem value='IN_PROGRESS'>On Progress</SelectItem>
                <SelectItem value='COMPLETED' disabled={!canManage}>
                  Completed {!canManage && '(Lead/Admin only)'}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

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

          <TabsContent value='comments' className='space-y-3 pt-2'>
            <div className='max-h-56 space-y-2 overflow-y-auto'>
              {comments.map((c: any) => (
                <div key={c._id} className='rounded border p-2.5 text-xs'>
                  <div className='flex justify-between font-medium'>
                    <span>{c.user?.name}</span>
                    <span className='text-muted-foreground'>
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className='mt-1 text-sm'>{c.message}</p>
                </div>
              ))}
            </div>
            <div className='flex gap-2'>
              <Input
                placeholder='Write a comment...'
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
    )

  if (asPage) {
    return (
      <>
        <Header fixed>
          <div className='ms-auto flex items-center space-x-4'>
            <ThemeSwitch />
            <ProfileDropdown />
          </div>
        </Header>
        <Main>
          <Button variant='ghost' asChild className='mb-3 -ml-3'>
            <Link to='/tasks'>
              <ArrowLeft className='mr-2 h-4 w-4' /> Back to Tasks
            </Link>
          </Button>
          <div className='mx-auto w-full max-w-3xl'>{content}</div>
        </Main>
      </>
    )
  }

  return (
    <Sheet open={!!taskId} onOpenChange={(open) => !open && onClose?.()}>
      <SheetContent className='overflow-y-auto sm:max-w-lg'>
        {content}
      </SheetContent>
    </Sheet>
  )
}
