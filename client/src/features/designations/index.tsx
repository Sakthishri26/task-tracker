import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Plus, Pencil, Power } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'

interface Designation {
  _id: string
  name: string
  description: string
  isActive: boolean
}

export function Designations() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: designations = [], isLoading } = useQuery<Designation[]>({
    queryKey: ['designations'],
    queryFn: async () => (await api.get('/designations')).data,
  })

  const toggleStatusMutation = useMutation({
    mutationFn: async (item: Designation) =>
      api.patch(`/designations/${item._id}`, { isActive: !item.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['designations'] })
      toast.success('Designation status updated')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update status')
    },
  })

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mb-6 flex flex-wrap items-center justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Designations</h2>
            <p className='text-muted-foreground'>
              Manage employee job titles and designations.
            </p>
          </div>
          <Button onClick={() => navigate({ to: '/designations/new' })}>
            <Plus className='mr-2 h-4 w-4' /> Add Designation
          </Button>
        </div>

        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-16'>S.No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className='text-right'>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className='h-24 text-center'>
                    Loading designations...
                  </TableCell>
                </TableRow>
              ) : designations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className='h-24 text-center'>
                    No designations found. Add one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                designations.map((item, index) => (
                  <TableRow key={item._id}>
                    <TableCell className='text-muted-foreground'>
                      {index + 1}
                    </TableCell>
                    <TableCell className='font-medium'>{item.name}</TableCell>
                    <TableCell className='text-muted-foreground'>
                      {item.description || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={item.isActive ? 'default' : 'secondary'}>
                        {item.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className='space-x-2 text-right'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() =>
                          navigate({
                            to: '/designations/$designationId/edit',
                            params: { designationId: item._id },
                          })
                        }
                      >
                        <Pencil className='mr-1 h-3.5 w-3.5' /> Edit
                      </Button>
                      <Button
                        variant={item.isActive ? 'destructive' : 'secondary'}
                        size='sm'
                        onClick={() => toggleStatusMutation.mutate(item)}
                      >
                        <Power className='mr-1 h-3.5 w-3.5' />
                        {item.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Main>
    </>
  )
}
