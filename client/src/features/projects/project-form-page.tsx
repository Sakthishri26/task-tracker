import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, FolderPlus } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { ProjectAttachmentsField } from './components/project-attachments-field'
import { ProjectStatusBadge } from './components/project-status-badge'

export function ProjectFormPage({ projectId }: { projectId?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('IN_PROGRESS')
  const [lead, setLead] = useState('')
  const [members, setMembers] = useState<string[]>([])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])

  const { data: users = [] } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  })

  const { data: projectData, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => (await api.get(`/projects/${projectId}`)).data,
    enabled: !!projectId,
  })

  useEffect(() => {
    const project = projectData?.project
    if (!project) return
    setName(project.name || '')
    setCode(project.code || '')
    setDescription(project.description || '')
    setStartDate(project.startDate?.slice(0, 10) || '')
    setDueDate(project.dueDate?.slice(0, 10) || '')
    setStatus(
      ['PENDING', 'IN_PROGRESS', 'COMPLETED'].includes(project.status)
        ? project.status
        : 'IN_PROGRESS'
    )
    setLead(project.lead?._id || project.lead || '')
    setMembers((project.members || []).map((m: any) => m._id || m))
  }, [projectData])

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
      return projectId
        ? api.patch(`/projects/${projectId}`, payload)
        : api.post('/projects', payload)
    },
    onSuccess: async (res) => {
      const targetId = projectId || res.data._id
      for (const file of pendingFiles) {
        const fd = new FormData()
        fd.append('file', file)
        await api.post(`/projects/${targetId}/files`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      }
      setPendingFiles([])
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      if (projectId)
        queryClient.invalidateQueries({ queryKey: ['project', projectId] })
      toast.success(projectId ? 'Project updated' : 'Project created')
      navigate({
        to: projectId ? '/projects/$projectId' : '/projects',
        params: projectId ? { projectId } : undefined,
      })
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to save'),
  })

  const activeUsers = users.filter((user) => user.isActive)
  const isValid = name.trim() && code.trim() && startDate && dueDate && lead
  const toggleMember = (id: string) =>
    setMembers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown compact={!!projectId} />
        </div>
      </Header>

      <Main>
        <Button asChild size='sm' className='mb-4'>
          <Link
            to={projectId ? '/projects/$projectId' : '/projects'}
            params={projectId ? { projectId } : undefined}
          >
            <ArrowLeft className='mr-2 h-4 w-4' />
            {projectId ? 'Back to Project' : 'Back to Projects'}
          </Link>
        </Button>

        <div className='mx-auto w-full max-w-5xl'>
          <div className='mb-5 border-b pb-4 text-left'>
            <p className='mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
              {projectId ? 'Project details' : 'New project'}
            </p>
            <h2 className='text-2xl font-semibold tracking-tight'>
              {projectId ? 'Edit Project' : 'Create Project'}
            </h2>
            <p className='text-sm text-muted-foreground'>
              {projectId
                ? 'Update project details, timeline, lead, and team members.'
                : 'Create a project and assign a lead and team members.'}
            </p>
          </div>

          {projectId && isLoading ? (
            <p className='text-sm text-muted-foreground'>Loading project...</p>
          ) : (
            <div className='w-full space-y-6 rounded-xl border border-slate-200 bg-white p-6 text-slate-950 shadow-sm dark:border-slate-200 dark:bg-white dark:text-slate-950'>
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='min-w-0 space-y-2'>
                  <Label requiredMarker>Project Name</Label>
                  <Input
                    className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder='Website Redesign'
                  />
                </div>
                <div className='min-w-0 space-y-2'>
                  <Label requiredMarker>Code</Label>
                  <Input
                    className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder='WEB-01'
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <Label>Description</Label>
                <Textarea
                  className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                <div className='min-w-0 space-y-2'>
                  <Label requiredMarker>Project Lead</Label>
                  <Select value={lead} onValueChange={setLead}>
                    <SelectTrigger className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectValue placeholder='Select lead...' />
                    </SelectTrigger>
                    <SelectContent className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      {activeUsers.map((user) => (
                        <SelectItem key={user._id} value={user._id}>
                          {user.name} ({user.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label>Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectValue>
                        <ProjectStatusBadge status={status} />
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className='bg-white text-slate-950 dark:bg-white dark:text-slate-950'>
                      <SelectItem value='PENDING'>
                        <ProjectStatusBadge status='PENDING' />
                      </SelectItem>
                      <SelectItem value='IN_PROGRESS'>
                        <ProjectStatusBadge status='IN_PROGRESS' />
                      </SelectItem>
                      <SelectItem value='COMPLETED'>
                        <ProjectStatusBadge status='COMPLETED' />
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label requiredMarker>Start Date</Label>
                  <Input
                    type='date'
                    className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className='min-w-0 space-y-2'>
                  <Label requiredMarker>Due Date</Label>
                  <Input
                    type='date'
                    className='h-9 w-full bg-white text-slate-950 dark:bg-white dark:text-slate-950'
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <Label>Team Members</Label>
                <ScrollArea className='h-36 rounded-md border border-slate-200 bg-white p-3 dark:border-slate-200 dark:bg-white'>
                  <div className='space-y-2'>
                    {activeUsers
                      .filter((user) => user._id !== lead)
                      .map((user) => (
                        <label
                          key={user._id}
                          className='flex cursor-pointer items-center gap-2 text-sm'
                        >
                          <Checkbox
                            checked={members.includes(user._id)}
                            onCheckedChange={() => toggleMember(user._id)}
                          />
                          <span>{user.name}</span>
                          <span className='text-xs text-slate-500'>
                            ({user.email})
                          </span>
                        </label>
                      ))}
                  </div>
                </ScrollArea>
              </div>

              <ProjectAttachmentsField
                projectId={projectId}
                existingFiles={projectData?.project?.files || []}
                pendingFiles={pendingFiles}
                onPendingFilesChange={setPendingFiles}
              />

              <div className='flex justify-end gap-2 pt-2'>
                <Button variant='outline' asChild>
                  <Link
                    to={projectId ? '/projects/$projectId' : '/projects'}
                    params={projectId ? { projectId } : undefined}
                  >
                    Cancel
                  </Link>
                </Button>
                <Button
                  disabled={!isValid || saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                >
                  <FolderPlus className='mr-2 h-4 w-4' />
                  {saveMutation.isPending
                    ? 'Saving...'
                    : projectId
                      ? 'Save Changes'
                      : 'Create Project'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Main>
    </>
  )
}
