import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useLayout } from '@/context/layout-provider'
import { useAuthStore } from '@/stores/auth-store'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'
import { TeamSwitcher } from './team-switcher'

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { collapsible, variant } = useLayout()
  const { auth } = useAuthStore()
  const isAdmin = auth.user?.role === 'ADMIN'

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects')).data,
    enabled: !!auth.accessToken && !isAdmin,
  })

  const isLead =
    !isAdmin &&
    projects.some((p) => (p.lead?._id || p.lead) === auth.user?.id)

  const filteredNavGroups = sidebarData.navGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      // Admin-only pages
      if (
        !isAdmin &&
        (item.url === '/users' ||
          item.url === '/roles' ||
          item.url === '/designations' ||
          item.url === '/activity')
      ) {
        return false
      }
      if (!isAdmin && !isLead && (item.url === '/projects' || item.url === '/project-health-report' || item.url === '/workload-planner')) {
        return false
      }

      // Hide Projects link for regular Members (visible to Admin and Project Leads only)
      if (!isAdmin && !isLead && item.url === '/projects') {
        return false
      }
      return true
    }),
  }))

  return (
    <Sidebar collapsible={collapsible} variant={variant} {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={sidebarData.teams} />
      </SidebarHeader>
      <SidebarContent>
        {filteredNavGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={sidebarData.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
