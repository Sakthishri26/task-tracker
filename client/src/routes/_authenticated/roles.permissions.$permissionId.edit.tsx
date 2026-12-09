import { createFileRoute } from '@tanstack/react-router'
import { PermissionEditPage } from '@/features/roles/permission-edit-page'

export const Route = createFileRoute(
  '/_authenticated/roles/permissions/$permissionId/edit'
)({
  component: function PermissionEditRoute() {
    const { permissionId } = Route.useParams()
    return <PermissionEditPage permissionId={permissionId} />
  },
})
