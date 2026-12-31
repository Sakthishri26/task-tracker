import { Outlet, useRouterState } from '@tanstack/react-router'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'

export function Settings() {
  const isAppearancePage = useRouterState({
    select: ({ location }) => location.pathname.includes('/appearance'),
  })

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed={!isAppearancePage} className={isAppearancePage ? '' : '!p-0'}>
        <Outlet />
      </Main>
    </>
  )
}
