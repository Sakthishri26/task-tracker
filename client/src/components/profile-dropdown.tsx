import useDialogState from '@/hooks/use-dialog-state'
import { ChevronDown } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SignOutDialog } from '@/components/sign-out-dialog'

export function ProfileDropdown({
  showRole = true,
  compact = false,
}: {
  showRole?: boolean
  compact?: boolean
}) {
  const [open, setOpen] = useDialogState()
  const { auth } = useAuthStore()

  const name = auth.user?.name || 'User'
  const email = auth.user?.email || ''
  const role = auth.user?.role?.toLowerCase() || 'member'
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant='ghost'
            className={
              compact
                ? 'h-9 w-9 rounded-none p-0 hover:bg-transparent'
                : 'h-14 w-auto gap-2.5 rounded-full border border-border/70 bg-card/90 px-3 shadow-sm hover:bg-accent'
            }
          >
            <Avatar className={compact ? 'h-9 w-9 shrink-0 rounded-none' : 'h-9 w-9 shrink-0'}>
              <AvatarFallback
                className={
                  compact
                    ? 'rounded-none bg-transparent text-primary font-semibold'
                    : 'bg-primary/15 text-primary font-semibold'
                }
              >
                {initials}
              </AvatarFallback>
            </Avatar>
            {!compact && (
              <>
                <span className='flex max-w-36 flex-col items-start gap-1'>
                  <span className='w-full truncate text-sm leading-none font-medium'>
                    {name}
                  </span>
                  {showRole && (
                    <span className='rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] leading-none font-medium text-primary'>
                      {role}
                    </span>
                  )}
                </span>
                <ChevronDown className='h-4 w-4 shrink-0 text-muted-foreground' />
              </>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-56' align='end' forceMount>
          <DropdownMenuLabel className='font-normal'>
            <div className='flex flex-col gap-1.5'>
              <p className='text-sm leading-none font-medium'>{name}</p>
              <p className='text-muted-foreground text-xs leading-none'>
                {email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive' onClick={() => setOpen(true)}>
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}
