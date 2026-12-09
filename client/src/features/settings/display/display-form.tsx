import { useEffect, useState } from 'react'
import { z } from 'zod'
import axios from 'axios'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useAuthStore, type AuthUser } from '@/stores/auth-store'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { sidebarData } from '@/components/layout/data/sidebar-data'
import { type NavCollapsible, type NavItem } from '@/components/layout/types'

function isNavCollapsible(item: NavItem): item is NavCollapsible {
  return Array.isArray(item.items)
}

type SidebarOption = {
  id: string
  label: string
}

const sidebarOptions = sidebarData.navGroups.flatMap((group) =>
  group.items.flatMap<SidebarOption>((item): SidebarOption[] => {
    if (isNavCollapsible(item)) {
      return item.items.flatMap((subItem) =>
        typeof subItem.url === 'string'
          ? [
              {
                id: subItem.url,
                label: `${group.title} / ${item.title} / ${subItem.title}`,
              },
            ]
          : []
      )
    }

    return typeof item.url === 'string'
      ? [{ id: item.url, label: `${group.title} / ${item.title}` }]
      : []
  })
)

const displayFormSchema = z.object({
  items: z.array(z.string()).min(1, {
    message: 'You have to select at least one item.',
  }),
})

type DisplayFormValues = z.infer<typeof displayFormSchema>

const noHiddenItems: string[] = []

export function DisplayForm() {
  const { auth } = useAuthStore()
  const [saving, setSaving] = useState(false)
  const hiddenSidebarItems = auth.user?.hiddenSidebarItems ?? noHiddenItems
  const form = useForm<DisplayFormValues>({
    resolver: zodResolver(displayFormSchema),
    defaultValues: {
      items: sidebarOptions
        .filter((item) => !hiddenSidebarItems.includes(item.id))
        .map((item) => item.id),
    },
  })
  const reset = form.reset

  useEffect(() => {
    reset({
      items: sidebarOptions
        .filter((item) => !hiddenSidebarItems.includes(item.id))
        .map((item) => item.id),
    })
  }, [hiddenSidebarItems, reset])

  async function onSubmit(data: DisplayFormValues) {
    setSaving(true)
    try {
      const hiddenItems = sidebarOptions
        .filter((item) => !data.items.includes(item.id))
        .map((item) => item.id)
      const response = await api.patch<{ user: AuthUser }>('/auth/settings', {
        hiddenSidebarItems: hiddenItems,
      })

      auth.setUser(response.data.user)
      toast.success('Display settings saved.')
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message ||
          'Could not save display settings. Please try again.'
        : error instanceof Error
          ? error.message
          : 'Could not save display settings. Please try again.'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
        <FormField
          control={form.control}
          name='items'
          render={() => (
            <FormItem>
              <div className='mb-4'>
                <FormLabel requiredMarker className='text-base'>
                  Sidebar
                </FormLabel>
                <FormDescription>
                  Select the items you want to display in the sidebar.
                </FormDescription>
              </div>
              {sidebarOptions.map((item) => (
                <FormField
                  key={item.id}
                  control={form.control}
                  name='items'
                  render={({ field }) => {
                    return (
                      <FormItem
                        key={item.id}
                        className='flex flex-row items-start'
                      >
                        <FormControl>
                          <Checkbox
                            checked={field.value?.includes(item.id)}
                            onCheckedChange={(checked) => {
                              return checked
                                ? field.onChange([...field.value, item.id])
                                : field.onChange(
                                    field.value?.filter(
                                      (value) => value !== item.id
                                    )
                                  )
                            }}
                          />
                        </FormControl>
                        <FormLabel className='font-normal'>
                          {item.label}
                        </FormLabel>
                      </FormItem>
                    )
                  }}
                />
              ))}
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type='submit' disabled={saving}>
          {saving ? 'Saving...' : 'Update display'}
        </Button>
      </form>
    </Form>
  )
}
