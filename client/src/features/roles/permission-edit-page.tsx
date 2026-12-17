import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Save } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'

export function PermissionEditPage({ permissionId }: { permissionId: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [key, setKey] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await api.get('/roles')).data,
  })

  useEffect(() => {
    const permission = (data?.allPermissions || []).find(
      (item: any) => item._id === permissionId
    )
    if (permission) setKey(permission.key)
  }, [data, permissionId])

  const mutation = useMutation({
    mutationFn: () => api.patch(`/roles/permissions/${permissionId}`, { key }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] })
      toast.success('Permission updated')
      navigate({ to: '/roles' })
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update permission'),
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
        <Button variant='ghost' asChild className='mb-3 -ml-3'>
          <Link to='/roles'>
            <ArrowLeft className='mr-2 h-4 w-4' />
            Back to Roles
          </Link>
        </Button>
        <h2 className='mb-6 text-2xl font-bold tracking-tight'>
          Edit Permission
        </h2>
        {isLoading ? (
          <p className='text-muted-foreground'>Loading permission...</p>
        ) : (
          <div className='max-w-xl space-y-5 rounded-md border bg-card p-6'>
            <div className='space-y-2'>
              <Label htmlFor='permission-key' requiredMarker>
                Permission Key
              </Label>
              <Input
                id='permission-key'
                value={key}
                onChange={(event) => setKey(event.target.value.toUpperCase())}
              />
            </div>
            <div className='flex justify-end gap-2 border-t pt-5'>
              <Button variant='outline' asChild>
                <Link to='/roles'>Cancel</Link>
              </Button>
              <Button
                disabled={!key.trim() || mutation.isPending}
                onClick={() => mutation.mutate()}
              >
                <Save className='mr-2 h-4 w-4' />
                {mutation.isPending ? 'Saving...' : 'Save Permission'}
              </Button>
            </div>
          </div>
        )}
      </Main>
    </>
  )
}
