import { createFileRoute } from '@tanstack/react-router'
import { RoleEditPage } from '@/features/roles/role-edit-page'

export const Route = createFileRoute('/_authenticated/roles/$roleId/edit')({
  component: function RoleEditRoute() {
    const { roleId } = Route.useParams()
    return <RoleEditPage roleId={roleId} />
  },
})
