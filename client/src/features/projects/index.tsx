import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Calendar, FolderPlus, Pencil, UserCheck, Users } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { ThemeSwitch } from '@/components/theme-switch'
import { ProjectStatusBadge } from './components/project-status-badge'

export function Projects() {
  const { auth } = useAuthStore()
  const isAdmin = auth.user?.role === 'ADMIN'

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [leadFilter, setLeadFilter] = useState('ALL')

  const { data: projects = [], isLoading } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
  })

  const uniqueLeads = Array.from(
    new Map(
      projects
        .filter((p: any) => p.lead?._id && p.lead?.name)
        .map((p: any) => [p.lead._id, p.lead])
    ).values()
  )

  const filteredProjects = projects.filter((proj: any) => {
    const deadline = proj.endDate || proj.dueDate
    const isOverdue =
      !!deadline &&
      proj.status !== 'COMPLETED' &&
      new Date(deadline) < new Date()

    if (statusFilter === 'OVERDUE' && !isOverdue) return false
    if (
      statusFilter !== 'ALL' &&
      statusFilter !== 'OVERDUE' &&
      proj.status !== statusFilter
    )
      return false
    if (leadFilter !== 'ALL' && (proj.lead?._id || proj.lead) !== leadFilter)
      return false
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      const matchName = (proj.name || '').toLowerCase().includes(q)
      const matchCode = (proj.code || '').toLowerCase().includes(q)
      const matchLead = (proj.lead?.name || '').toLowerCase().includes(q)
      if (!matchName && !matchCode && !matchLead) return false
    }
    return true
  })

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mb-6 flex flex-wrap items-center justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Projects</h2>
          
          </div>

          {isAdmin && (
            <Button asChild>
              <Link to='/projects/new'>
                <FolderPlus className='mr-2 h-4 w-4' /> Create Project
              </Link>
            </Button>
          )}
        </div>

        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder='Search by project name, code, or lead...'
          hasActiveFilters={
            !!searchQuery || statusFilter !== 'ALL' || leadFilter !== 'ALL'
          }
          onReset={() => {
            setSearchQuery('')
            setStatusFilter('ALL')
            setLeadFilter('ALL')
          }}
        >
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className='w-40 bg-card'>
              <SelectValue placeholder='Status' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Statuses</SelectItem>
              <SelectItem value='PENDING'>Pending</SelectItem>
              <SelectItem value='IN_PROGRESS'>In Progress</SelectItem>
              <SelectItem value='COMPLETED'>Completed</SelectItem>
              <SelectItem value='OVERDUE'>Overdue</SelectItem>
            </SelectContent>
          </Select>

          <Select value={leadFilter} onValueChange={setLeadFilter}>
            <SelectTrigger className='w-44 bg-card'>
              <SelectValue placeholder='Project Lead' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Leads</SelectItem>
              {uniqueLeads.map((lead: any) => (
                <SelectItem key={lead._id} value={lead._id}>
                  {lead.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SearchFilterBar>

        {isLoading ? (
          <p className='text-muted-foreground'>Loading projects...</p>
        ) : filteredProjects.length === 0 ? (
          <div className='rounded-lg border border-dashed p-12 text-center text-muted-foreground'>
            {projects.length === 0
              ? 'No projects assigned yet.'
              : 'No projects match your filters.'}
          </div>
        ) : (
          <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
            {filteredProjects.map((proj) => (
              <Card
                key={proj._id}
                className='flex h-full flex-col justify-between transition-transform hover:-translate-y-0.5'
              >
                <Link
                  to='/projects/$projectId'
                  params={{ projectId: proj._id }}
                  className='block'
                >
                  <CardHeader>
                    <div className='flex items-center justify-between gap-2'>
                      <Badge variant='outline'>{proj.code}</Badge>
                      <ProjectStatusBadge
                        status={proj.status}
                        endDate={proj.endDate || proj.dueDate}
                      />
                    </div>
                    <CardTitle className='pt-2 text-lg'>{proj.name}</CardTitle>
                  </CardHeader>

                  <CardContent className='space-y-4'>
                    <div className='space-y-1.5'>
                      <div className='flex justify-between text-xs'>
                        <span className='text-muted-foreground'>Progress</span>
                        <span className='font-medium'>
                          {proj.doneTasks}/{proj.totalTasks} ({proj.progress}%)
                        </span>
                      </div>
                      <div className='h-2 w-full overflow-hidden rounded-full bg-secondary'>
                        <div
                          className='h-full bg-primary transition-all'
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className='space-y-1 text-xs text-muted-foreground'>
                      <div className='flex items-center gap-1.5'>
                        <UserCheck className='h-3.5 w-3.5' />
                        <span>Lead: {proj.lead?.name || 'Unassigned'}</span>
                      </div>
                      <div className='flex items-center gap-1.5'>
                        <Users className='h-3.5 w-3.5' />
                        <span>
                          Team: {(proj.members?.length || 0) + 1} members
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Link>

                <CardFooter className='flex items-center justify-between border-t pt-3 text-xs'>
                  <span className='flex items-center text-muted-foreground'>
                    <Calendar className='mr-1.5 h-3.5 w-3.5' />
                    Due: {new Date(proj.dueDate).toLocaleDateString()}
                  </span>
                  {isAdmin && (
                    <Button asChild size='sm'>
                      <Link
                        to='/projects/$projectId/edit'
                        params={{ projectId: proj._id }}
                      >
                        <Pencil className='h-4 w-4' />
                        Edit
                      </Link>
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </Main>
    </>
  )
}
