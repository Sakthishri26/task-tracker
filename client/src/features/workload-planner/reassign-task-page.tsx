import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowRightLeft } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function ReassignTaskPage({ taskId }: { taskId: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [newAssigneeId, setNewAssigneeId] = useState('')
  const [dueDate, setDueDate] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: async () => (await api.get(`/tasks/${taskId}`)).data,
  })

  const task = data?.task
  const currentAssigneeId = task?.assignee?._id || task?.assignee
  const selectedDueDate = dueDate ?? task?.dueDate?.slice(0, 10) ?? ''

  const reassignMutation = useMutation({
    mutationFn: () =>
      api.patch(`/tasks/${taskId}/reassign`, {
        assigneeId: newAssigneeId,
        dueDate: selectedDueDate,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Task reassigned successfully')
      navigate({ to: '/workload-planner' })
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Reassignment failed'),
  })

  // Strictly ONLY members assigned to this specific project (excluding current assignee)
  const projectMembers = (task?.project?.members || []).filter(
    (m: any) => m && m._id !== currentAssigneeId && m.isActive !== false
  )

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-2'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <Button variant='outline' size='sm' className='mb-4' asChild>
          <Link to='/workload-planner'>
            <ArrowLeft className='mr-2 h-4 w-4' /> Back to Workload Planner
          </Link>
        </Button>

        <div className='mx-auto w-full max-w-2xl'>
          <Card>
            <CardHeader>
              <CardTitle>Reassign Task</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              {isLoading || !task ? (
                <p className='text-muted-foreground text-sm'>
                  Loading task details...
                </p>
              ) : (
                <>
                  <div className='space-y-1.5 rounded-md border bg-muted/40 p-3 text-sm'>
                    <div className='flex items-center gap-2'>
                      <Badge variant='outline'>{task.project?.code}</Badge>
                      <span className='font-semibold'>{task.title}</span>
                    </div>
                    <p className='text-muted-foreground text-xs'>
                      Project: <strong>{task.project?.name}</strong> • Current
                      Assignee: <strong>{task.assignee?.name}</strong> • Due:{' '}
                      <strong>
                        {new Date(task.dueDate).toLocaleDateString()}
                      </strong>
                    </p>
                  </div>

                  <div className='space-y-2'>
                    <Label>
                      Reassign To ({task.project?.name} Team Members)
                    </Label>
                    <Select
                      value={newAssigneeId}
                      onValueChange={setNewAssigneeId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder='Select a project team member...' />
                      </SelectTrigger>
                      <SelectContent>
                        {projectMembers.length === 0 ? (
                          <SelectItem value='none' disabled>
                            No other team members in this project
                          </SelectItem>
                        ) : (
                          projectMembers.map((u: any) => (
                            <SelectItem key={u._id} value={u._id}>
                              {u.name} ({u.email})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='reassign-due-date'>Due Date</Label>
                    <Input
                      id='reassign-due-date'
                      type='date'
                      value={selectedDueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>

                  <div className='flex justify-end gap-2 pt-2'>
                    <Button variant='outline' asChild>
                      <Link to='/workload-planner'>Cancel</Link>
                    </Button>
                    <Button
                      disabled={
                        !newAssigneeId ||
                        newAssigneeId === 'none' ||
                        !selectedDueDate ||
                        reassignMutation.isPending
                      }
                      onClick={() => reassignMutation.mutate()}
                    >
                      <ArrowRightLeft className='mr-2 h-4 w-4' />
                      {reassignMutation.isPending
                        ? 'Reassigning...'
                        : 'Confirm Reassignment'}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}
