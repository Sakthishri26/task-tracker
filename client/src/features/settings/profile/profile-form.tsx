import { useState } from 'react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function ProfileForm() {
  const { auth } = useAuthStore()

  const [name, setName] = useState(auth.user?.name || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.patch('/auth/profile', {
        name,
        currentPassword,
        newPassword,
      })

      auth.setUser(res.data.user)

      setCurrentPassword('')
      setNewPassword('')
      toast.success('Profile updated successfully')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='max-w-md space-y-4'>
      <div className='space-y-1.5'>
        <Label>Email</Label>
        <Input value={auth.user?.email || ''} disabled />
      </div>

      <div className='space-y-1.5'>
        <Label requiredMarker>Full Name</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder='Your full name'
          required
        />
      </div>

      <div className='space-y-1.5 border-t pt-3'>
        <Label>Current Password (only needed if changing password)</Label>
        <Input
          type='password'
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder='Enter current password'
        />
      </div>

      <div className='space-y-1.5'>
        <Label>New Password (min 6 characters)</Label>
        <Input
          type='password'
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder='Leave blank to keep current password'
        />
      </div>

      <Button type='submit' disabled={saving}>
        {saving ? 'Saving...' : 'Update Profile'}
      </Button>
    </form>
  )
}
