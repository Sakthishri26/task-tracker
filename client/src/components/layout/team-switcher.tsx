import * as React from 'react'
import { Link } from '@tanstack/react-router'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'

type TeamSwitcherProps = {
  teams: {
    name: string
    logo: React.ElementType
    plan: string
  }[]
}

export function TeamSwitcher({ teams }: TeamSwitcherProps) {
  const activeTeam = teams[0]
  const { isMobile, setOpen, setOpenMobile, state } = useSidebar()
  if (!activeTeam) return null

  const isCollapsed = state === 'collapsed' && !isMobile

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size='lg'
          className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
          asChild
        >
          <Link
            to='/'
            onClick={() => {
              if (isMobile) {
                setOpenMobile(false)
              } else {
                setOpen(true)
              }
            }}
          >
            {isCollapsed ? (
              <img
                src='/app-icon.svg'
                alt='Task Tracker'
                className='size-8 shrink-0 rounded-lg object-contain'
              />
            ) : (
              <div className='flex items-center py-1'>
                <img
                  src='/lockup-color.svg'
                  alt='Task Tracker'
                  className='h-7 w-auto object-contain dark:hidden'
                />
                <img
                  src='/lockup-white.png'
                  alt='Task Tracker'
                  className='hidden h-7 w-auto object-contain dark:block'
                />
              </div>
            )}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
