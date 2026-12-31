import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface SearchFilterBarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  placeholder?: string
  hasActiveFilters?: boolean
  onReset?: () => void
  children?: React.ReactNode
}

export function SearchFilterBar({
  searchQuery,
  onSearchChange,
  placeholder = 'Search...',
  hasActiveFilters = false,
  onReset,
  children,
}: SearchFilterBarProps) {
  return (
    <div className='mb-4 flex flex-wrap items-center gap-3'>
      <div className='relative w-full sm:w-72'>
        <Search className='pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
        <Input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className='bg-card pl-8 pr-8'
        />
        {searchQuery && (
          <button
            type='button'
            onClick={() => onSearchChange('')}
            aria-label='Clear search'
            className='absolute top-2.5 right-2.5 text-muted-foreground hover:text-foreground'
          >
            <X className='h-4 w-4' />
          </button>
        )}
      </div>

      {children}

      {hasActiveFilters && onReset && (
        <Button
          type='button'
          variant='ghost'
          size='sm'
          onClick={onReset}
          className='text-muted-foreground hover:text-foreground'
        >
          Reset filters
        </Button>
      )}
    </div>
  )
}
