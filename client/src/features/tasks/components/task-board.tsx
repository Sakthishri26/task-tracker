import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Calendar, GripVertical, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE'

const COLUMNS: { id: TaskStatus; label: string; accent: string }[] = [
  { id: 'TODO', label: 'To Do', accent: 'border-t-slate-400' },
  { id: 'IN_PROGRESS', label: 'In Progress', accent: 'border-t-blue-500' },
  { id: 'IN_REVIEW', label: 'In Review', accent: 'border-t-amber-500' },
  { id: 'DONE', label: 'Done', accent: 'border-t-emerald-600' },
]

const PRIORITY_BADGE: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-sky-100 text-sky-700 border-sky-200',
  HIGH: 'bg-amber-100 text-amber-800 border-amber-200',
  URGENT: 'bg-red-100 text-red-700 border-red-200',
}

interface TaskBoardProps {
  tasks: any[]
  currentUser: { id?: string; role?: string } | null
  onSelectTask: (task: any) => void
}

export function TaskBoard({ tasks, currentUser, onSelectTask }: TaskBoardProps) {
  const queryClient = useQueryClient()
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null)

  const canDragTask = (task: any): boolean => {
    if (!currentUser?.id) return false
    if (currentUser.role === 'ADMIN' || currentUser.role === 'LEAD') return true

    const leadId = task.project?.lead?._id || task.project?.lead
    if (leadId === currentUser.id) return true

    const assignees = Array.isArray(task.assignee)
      ? task.assignee
      : task.assignee
        ? [task.assignee]
        : []

    return assignees.some((u: any) => (u?._id || u) === currentUser.id)
  }

  const moveMutation = useMutation({
    mutationFn: async ({
      taskId,
      status,
    }: {
      taskId: string
      status: TaskStatus
    }) => (await api.patch(`/tasks/${taskId}`, { status })).data,
    onMutate: async ({ taskId, status }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] })

      // Snapshot previous cached queries (exact column + order) for rollback
      const previousQueries = queryClient.getQueriesData<any[]>({
        queryKey: ['tasks'],
      })

      // Optimistically place card strictly at the bottom of target column
      queryClient.setQueriesData<any[]>({ queryKey: ['tasks'] }, (old) => {
        if (!Array.isArray(old)) return old

        const targetCards = old.filter(
          (t) => t.status === status && t._id !== taskId
        )
        const maxPos = targetCards.reduce(
          (max, t) => Math.max(max, typeof t.position === 'number' ? t.position : 0),
          -1
        )
        const nextPosition = maxPos + 1

        const movingTask = old.find((t) => t._id === taskId)
        if (!movingTask) return old

        const remaining = old.filter((t) => t._id !== taskId)
        return [...remaining, { ...movingTask, status, position: nextPosition }]
      })

      return { previousQueries }
    },
    onError: (err: any, _vars, context) => {
      // Revert card back to its exact original column and position
      context?.previousQueries?.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
      toast.error(
        err?.response?.data?.message ||
          'Failed to save task status. Card reverted.'
      )
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const handleColumnDrop = (targetStatus: TaskStatus) => {
    setDragOverCol(null)
    if (!draggedTaskId) return

    const task = tasks.find((t) => t._id === draggedTaskId)
    setDraggedTaskId(null)

    if (!task) return
    if (!canDragTask(task)) {
      toast.error('You can only drag your own assigned tasks.')
      return
    }
    // Disallow reordering within the same column or dropping onto same column
    if (task.status === targetStatus) return

    moveMutation.mutate({ taskId: task._id, status: targetStatus })
  }

  return (
    <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4'>
      {COLUMNS.map((col) => {
        // Keep existing cards in ascending position order; newly dropped card sits at bottom
        const columnTasks = tasks
          .filter((t) => t.status === col.id)
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))

        const isOver = dragOverCol === col.id

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault()
              if (dragOverCol !== col.id) setDragOverCol(col.id)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setDragOverCol(null)
              }
            }}
            onDrop={(e) => {
              e.preventDefault()
              handleColumnDrop(col.id)
            }}
            className={`flex min-h-[480px] flex-col rounded-lg border border-t-4 ${col.accent} p-3 transition-colors ${
              isOver ? 'bg-primary/10 ring-2 ring-primary/40' : 'bg-muted/35'
            }`}
          >
            <div className='mb-3 flex items-center justify-between px-1'>
              <h3 className='text-sm font-semibold'>{col.label}</h3>
              <Badge variant='secondary' className='text-xs'>
                {columnTasks.length}
              </Badge>
            </div>

            <div className='flex-1 space-y-2.5'>
              {columnTasks.length === 0 ? (
                <div className='flex h-28 items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground'>
                  Drop card here
                </div>
              ) : (
                columnTasks.map((task) => {
                  const draggable = canDragTask(task)
                  const assignees = Array.isArray(task.assignee)
                    ? task.assignee
                    : task.assignee
                      ? [task.assignee]
                      : []
                  const assigneeName =
                    assignees
                      .map((u: any) => u?.name)
                      .filter(Boolean)
                      .join(', ') || 'Unassigned'
                  const initials = (assignees[0]?.name || 'U')
                    .split(' ')
                    .map((n: string) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)

                  return (
                    <div
                      key={task._id}
                      draggable={draggable}
                      onDragStart={(e) => {
                        if (!draggable) {
                          e.preventDefault()
                          return
                        }
                        setDraggedTaskId(task._id)
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragEnd={() => {
                        setDraggedTaskId(null)
                        setDragOverCol(null)
                      }}
                      onClick={() => onSelectTask(task)}
                      className={`group rounded-lg border bg-card p-3.5 shadow-sm transition hover:shadow-md ${
                        draggable
                          ? 'cursor-grab active:cursor-grabbing'
                          : 'cursor-pointer opacity-85'
                      } ${draggedTaskId === task._id ? 'opacity-40' : ''}`}
                    >
                      <div className='mb-2 flex items-center justify-between gap-2'>
                        <Badge
                          variant='outline'
                          className={`text-[10px] font-semibold ${
                            PRIORITY_BADGE[task.priority] ||
                            PRIORITY_BADGE.MEDIUM
                          }`}
                        >
                          {task.priority || 'MEDIUM'}
                        </Badge>

                        {draggable ? (
                          <GripVertical className='h-3.5 w-3.5 text-muted-foreground opacity-50 group-hover:opacity-100' />
                        ) : (
                          <Lock className='h-3.5 w-3.5 text-muted-foreground/70' />
                        )}
                      </div>

                      <p className='line-clamp-2 text-sm font-medium leading-snug'>
                        {task.title}
                      </p>

                      <div className='mt-3 flex items-center justify-between gap-2 border-t pt-2.5 text-xs text-muted-foreground'>
                        <div className='flex min-w-0 items-center gap-1.5'>
                          <Avatar className='h-5 w-5 shrink-0'>
                            <AvatarFallback className='bg-primary/15 text-[10px] font-semibold text-primary'>
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <span className='truncate'>{assigneeName}</span>
                        </div>

                        {task.dueDate && (
                          <span className='flex shrink-0 items-center gap-1'>
                            <Calendar className='h-3 w-3' />
                            {new Date(task.dueDate).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
