import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { type UserRole } from '@/stores/auth-store'
import { api } from '@/lib/api'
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
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PasswordInput } from '@/components/password-input'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'

export function AddUserPage({ userId }: { userId?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('MEMBER')
  const [designation, setDesignation] = useState('none')

  const { data: users = [] } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  })

  useEffect(() => {
    if (!userId) return
    const user = users.find((item) => item._id === userId)
    if (!user) return
    setName(user.name || '')
    setEmail(user.email || '')
    setPassword('')
    setRole(user.role || 'MEMBER')
    setDesignation(user.designation?._id || 'none')
  }, [users, userId])

  const { data: designations = [] } = useQuery<any[]>({
    queryKey: ['designations', 'active'],
    queryFn: async () => (await api.get('/designations?activeOnly=true')).data,
  })

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, any> = {
        name,
        email,
        role,
        designation: designation === 'none' ? null : designation,
      }
      if (password.trim()) payload.password = password
      return userId
        ? api.patch(`/users/${userId}`, payload)
        : api.post('/users', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success(userId ? 'User updated' : 'User added')
      navigate({ to: '/users' })
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to save user'),
  })

  const isValid =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    (userId ? true : password.trim().length >= 6)

  return (
    <>
      <Header fixed>
         <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <Button asChild className='mb-3'>
          <Link to='/users'>
            <ArrowLeft className='mr-2 h-4 w-4' /> Back to Users
          </Link>
        </Button>
        <div className='mx-auto w-full max-w-2xl'>
          <div className='mb-6 text-left'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {userId ? 'Edit User' : 'Add User'}
            </h2>
            <p className='text-muted-foreground'>
              {userId
                ? 'Update employee account details.'
                : 'Create a new employee account.'}
            </p>
          </div>

          <div className='w-full space-y-5 rounded-md border bg-card p-6'>
            <div className='space-y-2'>
              <Label htmlFor='name' requiredMarker>
                Full Name
              </Label>
              <Input
                id='name'
                className='max-w-xl'
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='email' requiredMarker>
                Email
              </Label>
              <Input
                id='email'
                type='email'
                className='max-w-xl'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='password' requiredMarker={!userId}>
                {userId ? 'New Password (optional)' : 'Password (min 6 chars)'}
              </Label>
              <PasswordInput
                id='password'
                className='max-w-xl'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label>Role</Label>
                <Select
                  value={role}
                  onValueChange={(value: UserRole) => setRole(value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='MEMBER'>Member</SelectItem>
                    <SelectItem value='LEAD'>Lead</SelectItem>
                    <SelectItem value='ADMIN'>Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label>Designation</Label>
                <Select value={designation} onValueChange={setDesignation}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='none'>None</SelectItem>
                    {designations.map((item) => (
                      <SelectItem key={item._id} value={item._id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className='flex justify-end gap-2 border-t pt-5'>
              <Button variant='outline' asChild>
                <Link to='/users'>Cancel</Link>
              </Button>
              <Button
                disabled={!isValid || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                <UserPlus className='mr-2 h-4 w-4' />
                {saveMutation.isPending
                  ? 'Saving...'
                  : userId
                    ? 'Save User'
                    : 'Add User'}
              </Button>
            </div>
          </div>
        </div>
      </Main>
    </>
  )
}
