'use client'

import * as React from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cn } from '@/lib/utils'

type LabelProps = React.ComponentProps<typeof LabelPrimitive.Root> & {
  requiredMarker?: boolean
}

function Label({ className, requiredMarker, children, ...props }: LabelProps) {
  return (
    <LabelPrimitive.Root
      data-slot='label'
      className={cn(
        'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        requiredMarker &&
          "after:ml-0.5 after:text-destructive after:content-['*']",
        className
      )}
      {...props}
    >
      {children}
    </LabelPrimitive.Root>
  )
}

export { Label, type LabelProps }
