import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { ResetPasswordRoute } from '@/features/auth/reset-password/route-component'

export const Route = createFileRoute('/(auth)/reset-password')({
  component: ResetPasswordRoute,
  validateSearch: z.object({
    token: z.string().optional(),
  }),
})
