import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { type UserRole } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function UserFormDialog({
  open,
  onOpenChange,
  editing,
  designations,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: any | null
  designations: any[]
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('MEMBER')
  const [designation, setDesignation] = useState<string>('none')

  useEffect(() => {
    if (editing) {
      setName(editing.name || '')
      setEmail(editing.email || '')
      setPassword('')
      setRole(editing.role || 'MEMBER')
      setDesignation(editing.designation?._id || 'none')
    } else {
      setName('')
      setEmail('')
      setPassword('')
      setRole('MEMBER')
      setDesignation('none')
    }
  }, [editing, open])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: Record<string, any> = {
        name,
        email,
        role,
        designation: designation === 'none' ? null : designation,
      }
      if (password.trim()) payload.password = password
      return editing
        ? api.patch(`/users/${editing._id}`, payload)
        : api.post('/users', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success(editing ? 'User updated' : 'User added')
      onOpenChange(false)
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to save user')
    },
  })

  const isValid =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    (editing ? true : password.trim().length >= 6)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit User' : 'Add User'}</DialogTitle>
        </DialogHeader>
        <div className='space-y-4 py-2'>
          <div className='space-y-2'>
            <Label requiredMarker>Full Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className='space-y-2'>
            <Label requiredMarker>Email</Label>
            <Input
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className='space-y-2'>
            <Label requiredMarker={!editing}>
              {editing ? 'New Password (optional)' : 'Password (min 6 chars)'}
            </Label>
            <Input
              type='password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <div className='space-y-2'>
              <Label>Role</Label>
              <Select value={role} onValueChange={(v: UserRole) => setRole(v)}>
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
                  {designations.map((d) => (
                    <SelectItem key={d._id} value={d._id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
            {saveMutation.isPending ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
