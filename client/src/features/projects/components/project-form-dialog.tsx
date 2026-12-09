import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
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

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  project?: any | null
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('ACTIVE')
  const [lead, setLead] = useState('')
  const [members, setMembers] = useState<string[]>([])

  useEffect(() => {
    if (project) {
      setName(project.name || '')
      setCode(project.code || '')
      setDescription(project.description || '')
      setStartDate(project.startDate?.slice(0, 10) || '')
      setDueDate(project.dueDate?.slice(0, 10) || '')
      setStatus(project.status || 'ACTIVE')
      setLead(project.lead?._id || project.lead || '')
      setMembers((project.members || []).map((m: any) => m._id || m))
    } else {
      setName('')
      setCode('')
      setDescription('')
      setStartDate(new Date().toISOString().slice(0, 10))
      setDueDate('')
      setStatus('ACTIVE')
      setLead('')
      setMembers([])
    }
  }, [project, open])

  const { data: users = [] } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  })
  const activeUsers = users.filter((u) => u.isActive)

  const toggleMember = (id: string) =>
    setMembers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name,
        code,
        description,
        startDate,
        dueDate,
        status,
        lead,
        members: members.filter((id) => id !== lead),
      }
      return project?._id
        ? api.patch(`/projects/${project._id}`, payload)
        : api.post('/projects', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      if (project?._id)
        queryClient.invalidateQueries({ queryKey: ['project', project._id] })
      toast.success(project ? 'Project updated' : 'Project created')
      onOpenChange(false)
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to save'),
  })

  const isValid = name.trim() && code.trim() && startDate && dueDate && lead

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            {project ? 'Edit Project' : 'Create Project'}
          </DialogTitle>
        </DialogHeader>
        <div className='space-y-3 py-2'>
          <div className='grid grid-cols-3 gap-3'>
            <div className='col-span-2 space-y-1.5'>
              <Label requiredMarker>Project Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder='Website Redesign'
              />
            </div>
            <div className='space-y-1.5'>
              <Label requiredMarker>Code</Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder='WEB-01'
              />
            </div>
          </div>
          <div className='space-y-1.5'>
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div className='grid grid-cols-3 gap-3'>
            <div className='space-y-1.5'>
              <Label requiredMarker>Start Date</Label>
              <Input
                type='date'
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label requiredMarker>Due Date</Label>
              <Input
                type='date'
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className='space-y-1.5'>
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='PENDING'>Pending</SelectItem>
                  <SelectItem value='IN_PROGRESS'>In Progress</SelectItem>
                  <SelectItem value='COMPLETED'>Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className='space-y-1.5'>
            <Label requiredMarker>Project Lead</Label>
            <Select value={lead} onValueChange={setLead}>
              <SelectTrigger>
                <SelectValue placeholder='Select lead...' />
              </SelectTrigger>
              <SelectContent>
                {activeUsers.map((u) => (
                  <SelectItem key={u._id} value={u._id}>
                    {u.name} ({u.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='space-y-1.5'>
            <Label>Team Members</Label>
            <ScrollArea className='h-28 rounded-md border p-2.5'>
              <div className='space-y-2'>
                {activeUsers
                  .filter((u) => u._id !== lead)
                  .map((u) => (
                    <label
                      key={u._id}
                      className='flex cursor-pointer items-center space-x-2 text-sm'
                    >
                      <Checkbox
                        checked={members.includes(u._id)}
                        onCheckedChange={() => toggleMember(u._id)}
                      />
                      <span>{u.name}</span>
                    </label>
                  ))}
              </div>
            </ScrollArea>
          </div>
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!isValid || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'Saving...' : 'Save Project'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
