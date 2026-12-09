import { Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function ProjectProgressList({ items }: { items: any[] }) {
  return (
    <Card className='rounded-2xl border-border/70 bg-card shadow-sm xl:col-span-4'>
      <CardHeader>
        <CardTitle className='text-base font-semibold'>
          Project Progress Breakdown
        </CardTitle>
        <p className='text-sm text-muted-foreground'>
          Completion across your projects
        </p>
      </CardHeader>
      <CardContent className='space-y-4'>
        {items.length === 0 ? (
          <p className='text-sm text-muted-foreground'>
            No projects to display.
          </p>
        ) : (
          items.map((p) => (
            <div
              key={p._id}
              className='space-y-2 rounded-xl bg-background/70 p-3'
            >
              <div className='flex items-center justify-between text-sm'>
                <Link
                  to='/projects/$projectId'
                  params={{ projectId: p._id }}
                  className='flex items-center gap-2 font-medium hover:underline'
                >
                  <Badge variant='outline'>{p.code}</Badge>
                  <span>{p.name}</span>
                </Link>
                <span className='font-semibold'>{p.percentage}%</span>
              </div>
              <div className='h-2 w-full overflow-hidden rounded-full bg-secondary'>
                <div
                  className='h-full rounded-full bg-gradient-to-r from-emerald-700 to-teal-500 transition-all'
                  style={{ width: `${p.percentage}%` }}
                />
              </div>
              <div className='flex flex-wrap gap-3 text-xs text-muted-foreground'>
                <span className='font-medium text-emerald-600'>
                  {p.completed} Completed
                </span>
                <span>{p.inProgress} On Progress</span>
                <span>{p.pending} Pending</span>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
