import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Ban, CheckCircle2, Pencil, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  FixedTablePagination,
  getPageItems,
  TABLE_PAGE_SIZE,
} from '@/components/data-table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { SearchFilterBar } from '@/components/search-filter-bar'
import { ThemeSwitch } from '@/components/theme-switch'

export function Users() {
  const queryClient = useQueryClient()
  const { auth } = useAuthStore()
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [designationFilter, setDesignationFilter] = useState('ALL')

  const { data: users = [], isLoading } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  })

  const { data: designations = [] } = useQuery<any[]>({
    queryKey: ['designations'],
    queryFn: async () => (await api.get('/designations')).data,
  })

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

  const getDesignationId = (designation: any) =>
    typeof designation === 'string'
      ? designation
      : designation?._id || designation?.id || ''

  const filteredUsers = users.filter((u: any) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false
    if (statusFilter === 'ACTIVE' && !u.isActive) return false
    if (statusFilter === 'DISABLED' && u.isActive) return false
    if (
      designationFilter !== 'ALL' &&
      getDesignationId(u.designation) !== designationFilter
    )
      return false
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      const matchName = (u.name || '').toLowerCase().includes(q)
      const matchEmail = (u.email || '').toLowerCase().includes(q)
      const matchDesig = getDesignationName(u.designation)
        .toLowerCase()
        .includes(q)
      if (!matchName && !matchEmail && !matchDesig) return false
    }
    return true
  })

  const totalPages = Math.ceil(filteredUsers.length / TABLE_PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const paginatedUsers = getPageItems(filteredUsers, currentPage)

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
          
          </div>
          <Button asChild>
            <Link to='/users/new'>
              <UserPlus className='mr-2 h-4 w-4' /> Add User
            </Link>
          </Button>
        </div>

        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val)
            setPage(1)
          }}
          placeholder='Search by name, email, or designation...'
          hasActiveFilters={
            !!searchQuery ||
            roleFilter !== 'ALL' ||
            statusFilter !== 'ALL' ||
            designationFilter !== 'ALL'
          }
          onReset={() => {
            setSearchQuery('')
            setRoleFilter('ALL')
            setStatusFilter('ALL')
            setDesignationFilter('ALL')
            setPage(1)
          }}
        >
          <Select
            value={roleFilter}
            onValueChange={(v) => {
              setRoleFilter(v)
              setPage(1)
            }}
          >
            <SelectTrigger className='w-36 bg-card'>
              <SelectValue placeholder='Role' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Roles</SelectItem>
              <SelectItem value='ADMIN'>Admin</SelectItem>
              <SelectItem value='LEAD'>Lead</SelectItem>
              <SelectItem value='MEMBER'>Member</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v)
              setPage(1)
            }}
          >
            <SelectTrigger className='w-36 bg-card'>
              <SelectValue placeholder='Status' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Statuses</SelectItem>
              <SelectItem value='ACTIVE'>Active</SelectItem>
              <SelectItem value='DISABLED'>Disabled</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={designationFilter}
            onValueChange={(v) => {
              setDesignationFilter(v)
              setPage(1)
            }}
          >
            <SelectTrigger className='w-44 bg-card'>
              <SelectValue placeholder='Designation' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>All Designations</SelectItem>
              {designations.map((d: any) => (
                <SelectItem key={d._id} value={d._id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SearchFilterBar>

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
              ) : filteredUsers.length === 0 ? (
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
          totalItems={filteredUsers.length}
          onPageChange={setPage}
          disabled={isLoading}
        />
      </Main>
    </>
  )
}
