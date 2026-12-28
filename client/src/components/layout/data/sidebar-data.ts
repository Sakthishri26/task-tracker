import {
  Briefcase,
  Command,
  Activity,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  CalendarRange
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'System Admin',
    email: 'admin@tasktracker.com',
    avatar: '',
  },
  teams: [
    {
      name: 'Task Tracker',
      logo: Command,
      plan: 'Project & Task Management',
    },
  ],
  navGroups: [
    {
      title: 'General',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: 'Projects',
          url: '/projects',
          icon: FolderKanban,
        },
        {
          title: 'Project Health Report',
          url: '/project-health-report',
          icon: Activity,
        },
        {
          title: 'Task Board',
          url: '/tasks',
          icon: ListTodo,
        },
        {
          title: 'Workload Planner',
          url: '/workload-planner',
          icon: CalendarRange,
       },
        {
          title: 'Activity',
          url: '/activity',
          icon: Activity,
        },
        {
          title: 'Users',
          url: '/users',
          icon: Users,
        },
        {
          title: 'Roles',
          url: '/roles',
          icon: ShieldCheck,
        },
        {
          title: 'Designations',
          url: '/designations',
          icon: Briefcase,
        },
      ],
    },
    {
      title: 'Other',
      items: [
        {
          title: 'Settings',
          icon: Settings,
          items: [
            {
              title: 'Profile',
              url: '/settings',
              icon: UserCog,
            },
            {
              title: 'Appearance',
              url: '/settings/appearance',
              icon: Command,
            },
            
          ],
        },
      ],
    },
  ],
}
