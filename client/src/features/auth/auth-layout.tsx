type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className='flex min-h-svh w-full flex-col items-center justify-center px-4 py-8'>
      <div className='mx-auto flex w-full max-w-[540px] flex-col justify-center space-y-6'>
        <div className='flex w-full items-center justify-center'>
          <img
            src='/lockup-color.svg'
            alt='Task Tracker'
            className='h-9 w-auto object-contain dark:hidden'
          />
          <img
            src='/lockup-white.png'
            alt='Task Tracker'
            className='hidden h-9 w-auto object-contain dark:block'
          />
        </div>
        {children}
      </div>
    </div>
  )
}
