import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { FolderPlus, Calendar, Pencil, UserCheck, Users } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
export function Projects() {
  const PROJECT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
}

  const { auth } = useAuthStore()
  const isAdmin = auth.user?.role === 'ADMIN'

  const { data: projects = [], isLoading } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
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
            <p className='text-muted-foreground'>
              Track project progress, leads, team members, and due dates.
            </p>
          </div>
          {isAdmin && (
            <Button asChild>
              <Link to='/projects/new'>
                <FolderPlus className='mr-2 h-4 w-4' /> Create Project
              </Link>
            </Button>
          )}
        </div>

        {isLoading ? (
          <p className='text-muted-foreground'>Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className='rounded-lg border border-dashed p-12 text-center text-muted-foreground'>
            No projects assigned yet.
          </div>
        ) : (
          <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
            {projects.map((proj) => (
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
                      <Badge
                        variant={
                        proj.status === 'COMPLETED'
                        ? 'default'
                        : proj.status === 'IN_PROGRESS'
                        ? 'secondary'
                        : 'outline'
                        }
                     >
                     {PROJECT_STATUS_LABELS[proj.status] || proj.status}
                     </Badge>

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
                      <div className='bg-secondary h-2 w-full overflow-hidden rounded-full'>
                        <div className='bg-primary h-full transition-all' style={{ width: `${proj.progress}%` }} />
                      </div>
                    </div>

                    <div className='text-muted-foreground space-y-1 text-xs'>
                      <div className='flex items-center gap-1.5'>
                        <UserCheck className='h-3.5 w-3.5' />
                        <span>Lead: {proj.lead?.name || 'Unassigned'}</span>
                      </div>
                      <div className='flex items-center gap-1.5'>
                        <Users className='h-3.5 w-3.5' />
                        <span>Team: {(proj.members?.length || 0) + 1} members</span>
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
                    <Button
                      asChild
                      size='sm'
                    >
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
