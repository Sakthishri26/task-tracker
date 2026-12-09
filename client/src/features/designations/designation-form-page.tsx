import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'

export function DesignationFormPage({
  designationId,
}: {
  designationId?: string
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const { data: designations = [], isLoading } = useQuery<any[]>({
    queryKey: ['designations'],
    queryFn: async () => (await api.get('/designations')).data,
  })

  useEffect(() => {
    if (!designationId) return
    const item = designations.find(
      (designation) => designation._id === designationId
    )
    if (!item) return
    setName(item.name || '')
    setDescription(item.description || '')
  }, [designationId, designations])

  const saveMutation = useMutation({
    mutationFn: () =>
      designationId
        ? api.patch(`/designations/${designationId}`, { name, description })
        : api.post('/designations', { name, description }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['designations'] })
      toast.success(designationId ? 'Designation updated' : 'Designation added')
      navigate({ to: '/designations' })
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to save designation'),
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
        <div className='mx-auto w-full max-w-xl'>
          <div className='mb-6 text-center'>
            <div className='flex justify-start'>
              <Button variant='ghost' asChild className='mb-3 -ml-3'>
                <Link to='/designations'>
                  <ArrowLeft className='mr-2 h-4 w-4' /> Back to Designations
                </Link>
              </Button>
            </div>
            <h2 className='text-2xl font-bold tracking-tight'>
              {designationId ? 'Edit Designation' : 'Add Designation'}
            </h2>
          </div>
          {designationId && isLoading ? (
            <p className='text-center text-muted-foreground'>
              Loading designation...
            </p>
          ) : (
            <div className='w-full space-y-5 rounded-md border p-6'>
              <div className='space-y-2'>
                <Label htmlFor='designation-name' requiredMarker>
                  Name
                </Label>
                <Input
                  id='designation-name'
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder='e.g. Frontend Developer'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='designation-description'>Description</Label>
                <Textarea
                  id='designation-description'
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder='Optional role summary...'
                />
              </div>
              <div className='flex justify-end gap-2 border-t pt-5'>
                <Button variant='outline' asChild>
                  <Link to='/designations'>Cancel</Link>
                </Button>
                <Button
                  disabled={!name.trim() || saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                >
                  <Plus className='mr-2 h-4 w-4' />
                  {saveMutation.isPending
                    ? 'Saving...'
                    : designationId
                      ? 'Save Designation'
                      : 'Add Designation'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Main>
    </>
  )
}
