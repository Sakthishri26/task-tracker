import { useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export type TaskSelectOption = {
  value: string
  label: string
  keywords?: string
}

const triggerClassName =
  'w-full justify-between border-emerald-200/80 bg-white/80 text-left font-normal hover:bg-emerald-50/80 focus-visible:ring-emerald-500 dark:border-emerald-900/70 dark:bg-background/70 dark:hover:bg-emerald-950/30'

const contentClassName =
  'w-[--radix-popover-trigger-width] border-emerald-200 bg-white/95 p-0 shadow-lg shadow-emerald-950/10 dark:border-emerald-900 dark:bg-slate-950'

const commandItemClassName =
  'data-[selected=true]:bg-emerald-50 data-[selected=true]:text-emerald-950 dark:data-[selected=true]:bg-emerald-950/50 dark:data-[selected=true]:text-emerald-100'

export function SearchableTaskSelect({
  value,
  options,
  placeholder,
  searchPlaceholder,
  onValueChange,
  disabled,
}: {
  value: string
  options: TaskSelectOption[]
  placeholder: string
  searchPlaceholder: string
  onValueChange: (value: string) => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = options.find((option) => option.value === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          role='combobox'
          aria-expanded={open}
          disabled={disabled}
          className={triggerClassName}
        >
          <span className='truncate'>{selected?.label || placeholder}</span>
          <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 text-emerald-700/70' />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='start' className={contentClassName}>
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>No matches found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={`${option.label} ${option.keywords || ''}`}
                  className={commandItemClassName}
                  onSelect={() => {
                    onValueChange(option.value)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={`mr-2 h-4 w-4 text-emerald-700 ${value === option.value ? 'opacity-100' : 'opacity-0'}`}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export function SearchableTaskMultiSelect({
  values,
  options,
  placeholder,
  searchPlaceholder,
  onValuesChange,
}: {
  values: string[]
  options: TaskSelectOption[]
  placeholder: string
  searchPlaceholder: string
  onValuesChange: (values: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const selectedOptions = options.filter((option) =>
    values.includes(option.value)
  )

  const toggleOption = (value: string) => {
    onValuesChange(
      values.includes(value)
        ? values.filter((selected) => selected !== value)
        : [...values, value]
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          role='combobox'
          aria-expanded={open}
          className={`${triggerClassName} min-h-10`}
        >
          <span className='flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden'>
            {selectedOptions.length === 0 ? (
              <span className='truncate text-muted-foreground'>
                {placeholder}
              </span>
            ) : selectedOptions.length <= 2 ? (
              selectedOptions.map((option) => (
                <Badge
                  key={option.value}
                  variant='secondary'
                  className='shrink-0 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-100'
                >
                  {option.label}
                </Badge>
              ))
            ) : (
              <Badge className='shrink-0 bg-emerald-700 text-white'>
                {selectedOptions.length} selected
              </Badge>
            )}
          </span>
          <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 text-emerald-700/70' />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='start' className={contentClassName}>
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>No matches found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = values.includes(option.value)
                return (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.keywords || ''}`}
                    className={commandItemClassName}
                    onSelect={() => toggleOption(option.value)}
                  >
                    <Check
                      className={`mr-2 h-4 w-4 text-emerald-700 ${isSelected ? 'opacity-100' : 'opacity-0'}`}
                    />
                    <span className='flex-1'>{option.label}</span>
                    {isSelected && (
                      <span className='text-xs text-emerald-700'>Selected</span>
                    )}
                  </CommandItem>
                )
              })}
              {selectedOptions.length > 0 && (
                <CommandItem
                  value='clear selected assignees'
                  className='mt-1 justify-center border-t border-emerald-100 text-emerald-800 dark:border-emerald-900 dark:text-emerald-200'
                  onSelect={() => onValuesChange([])}
                >
                  Clear selection
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
