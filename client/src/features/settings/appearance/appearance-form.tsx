import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { ChevronDownIcon } from '@radix-ui/react-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { fonts } from '@/config/fonts'
import { Check } from 'lucide-react'
import { toast } from 'sonner'
import {
  applyColorTheme,
  COLOR_PRESETS,
  getSavedColorTheme,
} from '@/lib/color-theme'
import { cn } from '@/lib/utils'
import { useFont } from '@/context/font-provider'
import { useTheme } from '@/context/theme-provider'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

const appearanceFormSchema = z.object({
  theme: z.enum(['light', 'dark']),
  font: z.enum(fonts),
})

type AppearanceFormValues = z.infer<typeof appearanceFormSchema>

export function AppearanceForm() {
  const { font, setFont } = useFont()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [selectedColor, setSelectedColor] = useState<string>(() =>
    getSavedColorTheme()
  )

  const currentMode = theme === 'system' ? resolvedTheme : theme

  const form = useForm<AppearanceFormValues>({
    resolver: zodResolver(appearanceFormSchema),
    defaultValues: {
      theme: currentMode || 'light',
      font,
    },
  })

  function onSubmit(data: AppearanceFormValues) {
    setFont(data.font)
    setTheme(data.theme)
    applyColorTheme(selectedColor)

    toast.success('Appearance preferences saved.')
  }

  return (
    <div className='w-full space-y-6'>
      <div>
        <h2 className='text-2xl font-bold tracking-tight text-foreground'>
          Appearance
        </h2>
      </div>

      <div className='w-full rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8'>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
            {/* Full-App Theme Color & Sub-Palette Selector */}
            <div className='space-y-3'>
              <FormLabel>Theme Color &amp; Sub-Palette</FormLabel>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
                {COLOR_PRESETS.map((preset) => {
                  const active = selectedColor === preset.id
                  return (
                    <button
                      key={preset.id}
                      type='button'
                      onClick={() => {
                        setSelectedColor(preset.id)
                        applyColorTheme(preset.id)
                      }}
                      className={cn(
                        'flex items-center gap-3.5 rounded-xl border p-4 text-left transition',
                        active
                          ? 'border-primary bg-secondary ring-2 ring-primary/30'
                          : 'border-border bg-card hover:bg-muted'
                      )}
                    >
                      <div className='flex shrink-0 -space-x-1.5'>
                        <span
                          className='flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white shadow-xs'
                          style={{ backgroundColor: preset.swatch }}
                        >
                          {active && <Check className='h-4 w-4' />}
                        </span>
                        <span
                          className='h-7 w-7 rounded-full border-2 border-white shadow-xs'
                          style={{ backgroundColor: preset.subSwatch }}
                        />
                      </div>
                      <span className='truncate text-sm font-semibold text-foreground'>
                        {preset.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Font & Mode Grid */}
            <div className='grid items-start gap-8 lg:grid-cols-2'>
              <FormField
                control={form.control}
                name='font'
                render={({ field }) => (
                  <FormItem className='space-y-2'>
                    <FormLabel requiredMarker>Font</FormLabel>
                    <div className='relative w-64 pt-1'>
                      <FormControl>
                        <select
                          className={cn(
                            buttonVariants({ variant: 'outline' }),
                            'w-full appearance-none pr-9 font-normal capitalize',
                            'dark:bg-background dark:hover:bg-background'
                          )}
                          {...field}
                        >
                          {fonts.map((font) => (
                            <option key={font} value={font}>
                              {font}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                      <ChevronDownIcon className='pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 opacity-50' />
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='theme'
                render={({ field }) => (
                  <FormItem className='space-y-2'>
                    <FormLabel requiredMarker>Mode</FormLabel>
                    <FormMessage />
                    <RadioGroup
                      value={currentMode}
                      onValueChange={(val: 'light' | 'dark') => {
                        field.onChange(val)
                        setTheme(val)
                        setTimeout(() => applyColorTheme(selectedColor), 0)
                      }}
                      className='grid max-w-lg grid-cols-2 gap-6 pt-1'
                    >
                      <FormItem>
                        <FormLabel className='cursor-pointer [&:has([data-state=checked])>div]:border-primary'>
                          <FormControl>
                            <RadioGroupItem value='light' className='sr-only' />
                          </FormControl>
                          <div className='items-center rounded-md border-2 border-muted p-1 hover:border-accent'>
                            <div className='space-y-2 rounded-sm bg-[#ecedef] p-2'>
                              <div className='space-y-2 rounded-md bg-white p-2 shadow-xs'>
                                <div className='h-2 w-20 rounded-lg bg-[#ecedef]' />
                                <div className='h-2 w-25 rounded-lg bg-[#ecedef]' />
                              </div>
                              <div className='flex items-center space-x-2 rounded-md bg-white p-2 shadow-xs'>
                                <div className='h-4 w-4 rounded-full bg-[#ecedef]' />
                                <div className='h-2 w-25 rounded-lg bg-[#ecedef]' />
                              </div>
                              <div className='flex items-center space-x-2 rounded-md bg-white p-2 shadow-xs'>
                                <div className='h-4 w-4 rounded-full bg-[#ecedef]' />
                                <div className='h-2 w-25 rounded-lg bg-[#ecedef]' />
                              </div>
                            </div>
                          </div>
                          <span className='block w-full p-2 text-center font-normal'>
                            Light
                          </span>
                        </FormLabel>
                      </FormItem>
                      <FormItem>
                        <FormLabel className='cursor-pointer [&:has([data-state=checked])>div]:border-primary'>
                          <FormControl>
                            <RadioGroupItem value='dark' className='sr-only' />
                          </FormControl>
                          <div className='items-center rounded-md border-2 border-muted bg-popover p-1 hover:bg-accent hover:text-accent-foreground'>
                            <div className='space-y-2 rounded-sm bg-slate-950 p-2'>
                              <div className='space-y-2 rounded-md bg-slate-800 p-2 shadow-xs'>
                                <div className='h-2 w-20 rounded-lg bg-slate-400' />
                                <div className='h-2 w-25 rounded-lg bg-slate-400' />
                              </div>
                              <div className='flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-xs'>
                                <div className='h-4 w-4 rounded-full bg-slate-400' />
                                <div className='h-2 w-25 rounded-lg bg-slate-400' />
                              </div>
                              <div className='flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-xs'>
                                <div className='h-4 w-4 rounded-full bg-slate-400' />
                                <div className='h-2 w-25 rounded-lg bg-slate-400' />
                              </div>
                            </div>
                          </div>
                          <span className='block w-full p-2 text-center font-normal'>
                            Dark
                          </span>
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormItem>
                )}
              />
            </div>

            <Button type='submit'>Update preferences</Button>
          </form>
        </Form>
      </div>
    </div>
  )
}
