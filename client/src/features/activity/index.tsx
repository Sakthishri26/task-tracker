import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'

const PAGE_SIZE = 10

type ActivityRecord = {
  _id: string
  action: string
  details: string
  createdAt: string
  actor?: { name?: string } | null
  project?: { code?: string; name?: string } | null
}

type ActivityResponse = {
  activities: ActivityRecord[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export function ActivityPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError } = useQuery<ActivityResponse>({
    queryKey: ['activity', page],
    queryFn: async () =>
      (
        await api.get('/activity', {
          params: { page },
        })
      ).data,
  })

  const total = data?.total ?? 0
  const totalPages = data?.totalPages ?? 0
  const activities = data?.activities ?? []
  const firstItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const lastItem = Math.min(page * PAGE_SIZE, total)

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='space-y-6'>
        <div>
          <h1 className='text-2xl font-semibold tracking-tight sm:text-3xl'>
            Activity
          </h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            Recent activity across your projects.
          </p>
        </div>

        <Card className='gap-0 rounded-2xl border-border/70 bg-card shadow-sm'>
          <CardHeader>
            <CardTitle className='text-base font-semibold'>
              Activity Log
            </CardTitle>
          </CardHeader>
          <div className='overflow-hidden border-y border-border/70'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='w-16'>S.No</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Activity</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className='h-24 text-center'>
                      Loading activity...
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className='h-24 text-center text-destructive'
                      role='alert'
                    >
                      Failed to load activity. Please try again.
                    </TableCell>
                  </TableRow>
                ) : activities.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className='h-24 text-center text-muted-foreground'
                    >
                      No activity to show.
                    </TableCell>
                  </TableRow>
                ) : (
                  activities.map((activity, index) => (
                    <TableRow key={activity._id}>
                      <TableCell className='text-muted-foreground'>
                        {(page - 1) * PAGE_SIZE + index + 1}
                      </TableCell>
                      <TableCell className='font-medium'>
                        {activity.actor?.name || 'Unknown user'}
                      </TableCell>
                      <TableCell>
                        <div className='space-y-1'>
                          <Badge variant='secondary'>
                            {activity.action.replace(/_/g, ' ')}
                          </Badge>
                          <p className='text-sm text-muted-foreground'>
                            {activity.details || 'No details provided.'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {activity.project?.code ? (
                          <Badge variant='outline'>
                            {activity.project.code}
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className='text-muted-foreground'>
                        <time dateTime={activity.createdAt}>
                          {new Date(activity.createdAt).toLocaleString()}
                        </time>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <CardFooter className='justify-between border-t px-6 py-4'>
            <p className='text-sm text-muted-foreground'>
              Showing {firstItem}–{lastItem} of {total}
            </p>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((current) => current - 1)}
              >
                <ChevronLeft className='h-4 w-4' />
                Previous
              </Button>
              <span className='min-w-20 text-center text-sm text-muted-foreground'>
                Page {page} of {Math.max(totalPages, 1)}
              </span>
              <Button
                variant='outline'
                size='sm'
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
                <ChevronRight className='h-4 w-4' />
              </Button>
            </div>
          </CardFooter>
        </Card>
      </Main>
    </>
  )
}
