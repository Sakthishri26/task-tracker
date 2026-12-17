import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'

type RoleRecord = { _id: string; name: string; isSystem: boolean }

export function Roles() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [newRoleName, setNewRoleName] = useState('')
  const [newPermKey, setNewPermKey] = useState('')
  const [deletingRole, setDeletingRole] = useState<RoleRecord | null>(null)
  const [deletingPermission, setDeletingPermission] = useState<{
    _id: string
    key: string
  } | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await api.get('/roles')).data,
  })

  const allPermissions: { _id: string; key: string }[] =
    data?.allPermissions || []
  const roles: any[] = data?.roles || []

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['roles'] })

  const addRole = useMutation({
    mutationFn: () => api.post('/roles', { name: newRoleName }),
    onSuccess: () => {
      setNewRoleName('')
      refresh()
      toast.success('Role added')
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Error'),
  })

  const deleteRole = useMutation({
    mutationFn: (id: string) => api.delete(`/roles/${id}`),
    onSuccess: () => {
      refresh()
      toast.success('Role deleted')
      setDeletingRole(null)
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Error'),
  })

  const addPerm = useMutation({
    mutationFn: () => api.post('/roles/permissions', { key: newPermKey }),
    onSuccess: () => {
      setNewPermKey('')
      refresh()
      toast.success('Permission added')
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Error'),
  })

  const deletePerm = useMutation({
    mutationFn: (id: string) => api.delete(`/roles/permissions/${id}`),
    onSuccess: () => {
      refresh()
      toast.success('Permission deleted')
      setDeletingPermission(null)
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Error'),
  })

  const togglePerm = useMutation({
    mutationFn: ({
      roleId,
      permission,
    }: {
      roleId: string
      permission: string
    }) => api.patch(`/roles/${roleId}/toggle`, { permission }),
    onSuccess: () => {
      refresh()
      toast.success('Saved')
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Error'),
  })

  return (
    <>
      <Header fixed>
         <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='space-y-6'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>
            Roles and permissions
          </h2>
          <p className='text-sm text-muted-foreground'>
            Tick a box to give a role that permission. It is saved immediately.
          </p>
        </div>

        <div className='flex flex-wrap items-end gap-4'>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='new-role-name' requiredMarker>
              Role Name
            </Label>
            <div className='flex items-center gap-2'>
              <Input
                id='new-role-name'
                placeholder='New role name'
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
              />
              <Button
                disabled={!newRoleName.trim()}
                onClick={() => addRole.mutate()}
              >
                Add role
              </Button>
            </div>
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='new-permission-key' requiredMarker>
              Permission Key
            </Label>
            <div className='flex items-center gap-2'>
              <Input
                id='new-permission-key'
                placeholder='NEW_PERMISSION_KEY'
                value={newPermKey}
                onChange={(e) => setNewPermKey(e.target.value.toUpperCase())}
              />
              <Button
                variant='secondary'
                disabled={!newPermKey.trim()}
                onClick={() => addPerm.mutate()}
              >
                Add permission
              </Button>
            </div>
          </div>
        </div>

        <div className='overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-16'>S.No</TableHead>
                <TableHead>Permission</TableHead>
                {roles.map((r) => (
                  <TableHead key={r._id} className='text-center'>
                    <div className='inline-flex items-center gap-1.5 capitalize'>
                      <span>{r.name.toLowerCase()}</span>
                      {!r.isSystem && (
                        <>
                          <button
                            title='Rename role'
                            className='text-muted-foreground hover:text-foreground'
                            onClick={() =>
                              navigate({
                                to: '/roles/$roleId/edit',
                                params: { roleId: r._id },
                              })
                            }
                          >
                            <Pencil className='h-3.5 w-3.5' />
                          </button>
                          <button
                            title='Delete role'
                            className='text-destructive hover:opacity-80'
                            onClick={() => setDeletingRole(r)}
                          >
                            <Trash2 className='h-3.5 w-3.5' />
                          </button>
                        </>
                      )}
                    </div>
                  </TableHead>
                ))}
                <TableHead className='text-right'>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={3 + roles.length}
                    className='h-24 text-center'
                  >
                    Loading...
                  </TableCell>
                </TableRow>
              ) : allPermissions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3 + roles.length}
                    className='h-24 text-center'
                  >
                    No permissions found.
                  </TableCell>
                </TableRow>
              ) : (
                allPermissions.map((perm, idx) => (
                  <TableRow key={perm._id}>
                    <TableCell className='text-muted-foreground'>
                      {idx + 1}
                    </TableCell>
                    <TableCell className='font-mono text-xs font-medium'>
                      {perm.key}
                    </TableCell>
                    {roles.map((r) => {
                      const checked = (r.permissions || []).includes(perm.key)
                      const isLocked =
                        r.name === 'ADMIN' && perm.key === 'ROLE_MANAGE'
                      return (
                        <TableCell key={r._id} className='text-center'>
                          <Checkbox
                            checked={checked}
                            disabled={isLocked}
                            onCheckedChange={() =>
                              togglePerm.mutate({
                                roleId: r._id,
                                permission: perm.key,
                              })
                            }
                          />
                        </TableCell>
                      )
                    })}
                    <TableCell className='space-x-1 text-right'>
                      {perm.key !== 'ROLE_MANAGE' && (
                        <>
                          <Button
                            variant='ghost'
                            size='icon'
                            title='Edit permission'
                            onClick={() =>
                              navigate({
                                to: '/roles/permissions/$permissionId/edit',
                                params: { permissionId: perm._id },
                              })
                            }
                          >
                            <Pencil className='h-4 w-4' />
                          </Button>
                          <Button
                            variant='ghost'
                            size='icon'
                            className='text-destructive hover:text-destructive'
                            title='Delete permission'
                            onClick={() => setDeletingPermission(perm)}
                          >
                            <Trash2 className='h-4 w-4' />
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <ConfirmDialog
          open={!!deletingRole}
          onOpenChange={(open) => !open && setDeletingRole(null)}
          title='Delete role'
          desc={`Are you sure you want to delete the role "${deletingRole?.name}"?`}
          confirmText='Delete'
          destructive
          isLoading={deleteRole.isPending}
          handleConfirm={() =>
            deletingRole && deleteRole.mutate(deletingRole._id)
          }
        />
        <ConfirmDialog
          open={!!deletingPermission}
          onOpenChange={(open) => !open && setDeletingPermission(null)}
          title='Delete permission'
          desc={`Are you sure you want to delete the permission "${deletingPermission?.key}"?`}
          confirmText='Delete'
          destructive
          isLoading={deletePerm.isPending}
          handleConfirm={() =>
            deletingPermission && deletePerm.mutate(deletingPermission._id)
          }
        />
      </Main>
    </>
  )
}
