import { createFileRoute } from '@tanstack/react-router'
import { AddUserPage } from '@/features/users/add-user-page'

export const Route = createFileRoute('/_authenticated/users/$userId/edit')({
  component: function UserEditPage() {
    const { userId } = Route.useParams()
    return <AddUserPage userId={userId} />
  },
})
