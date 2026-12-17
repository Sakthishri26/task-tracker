import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { UserPlus, Pencil, Ban, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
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
import {
  FixedTablePagination,
  getPageItems,
  TABLE_PAGE_SIZE,
} from '@/components/data-table'

export function Users() {
  const queryClient = useQueryClient()
  const { auth } = useAuthStore()
  const [page, setPage] = useState(1)

  const { data: users = [], isLoading } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  })

  const { data: designations = [] } = useQuery<any[]>({
    queryKey: ['designations'],
    queryFn: async () => (await api.get('/designations')).data,
  })
  const totalPages = Math.ceil(users.length / TABLE_PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const paginatedUsers = getPageItems(users, currentPage)

  const getDesignationName = (designation: any) => {
    const designationId =
      typeof designation === 'string'
        ? designation
        : designation?._id || designation?.id
    return (
      designation?.name ||
      designations.find((item) => item._id === designationId)?.name ||
      '—'
    )
  }

  const toggleStatusMutation = useMutation({
    mutationFn: async (user: any) =>
      api.patch(`/users/${user._id}`, { isActive: !user.isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('User status updated')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update status')
    },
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
            <h2 className='text-2xl font-bold tracking-tight'>User List</h2>
            <p className='text-muted-foreground'>
              Manage employees, designations, roles, and account access.
            </p>
          </div>
          <Button asChild>
            <Link to='/users/new'>
              <UserPlus className='mr-2 h-4 w-4' /> Add User
            </Link>
          </Button>
        </div>

        <div className='overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-16'>S.No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className='text-right'>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className='h-24 text-center'>
                    Loading...
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className='h-24 text-center'>
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedUsers.map((u, index) => (
                  <TableRow key={u._id}>
                    <TableCell className='text-muted-foreground'>
                      {(currentPage - 1) * TABLE_PAGE_SIZE + index + 1}
                    </TableCell>
                    <TableCell className='font-medium'>{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell className='text-muted-foreground'>
                      {getDesignationName(u.designation)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={u.role === 'ADMIN' ? 'default' : 'outline'}
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.isActive ? 'secondary' : 'destructive'}>
                        {u.isActive ? 'Active' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell className='space-x-2 text-right'>
                      <Button variant='outline' size='icon' asChild>
                        <Link
                          to='/users/$userId/edit'
                          params={{ userId: u._id }}
                          title='Edit user'
                          aria-label='Edit user'
                        >
                          <Pencil className='h-4 w-4' />
                        </Link>
                      </Button>
                      {u._id !== auth.user?.id && (
                        <Button
                          variant={u.isActive ? 'destructive' : 'secondary'}
                          size='icon'
                          title={u.isActive ? 'Disable user' : 'Enable user'}
                          aria-label={
                            u.isActive ? 'Disable user' : 'Enable user'
                          }
                          onClick={() => toggleStatusMutation.mutate(u)}
                        >
                          {u.isActive ? (
                            <Ban className='h-4 w-4' />
                          ) : (
                            <CheckCircle2 className='h-4 w-4' />
                          )}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <FixedTablePagination
          page={currentPage}
          totalItems={users.length}
          onPageChange={setPage}
          disabled={isLoading}
        />
      </Main>
    </>
  )
}
