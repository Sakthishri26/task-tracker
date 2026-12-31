import { Link } from '@tanstack/react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export interface ProjectProgressItem {
  _id: string
  name: string
  code: string
  total: number
  completed: number
  inProgress: number
  pending: number
  percentage: number
}

export function ProjectProgressList({
  items = [],
}: {
  items: ProjectProgressItem[]
}) {
  return (
    <Card className='rounded-2xl border-border/70 bg-card shadow-sm'>
      <CardHeader className='pb-3'>
        <CardTitle className='text-base font-semibold'>
          Project Progress Breakdown
        </CardTitle>
      </CardHeader>

      <CardContent className='space-y-5'>
        {items.length === 0 ? (
          <p className='text-sm text-muted-foreground'>
            No active projects to display.
          </p>
        ) : (
          items.map((item) => {
            const total = item.total || 0
            const donePct =
              total > 0 ? Math.round((item.completed / total) * 100) : 0
            const inProgressPct =
              total > 0 ? Math.round((item.inProgress / total) * 100) : 0
            const pendingPct =
              total > 0 ? Math.max(0, 100 - donePct - inProgressPct) : 0

            const doneWidth = total > 0 ? (item.completed / total) * 100 : 0
            const inProgressWidth =
              total > 0 ? (item.inProgress / total) * 100 : 0
            const pendingWidth = total > 0 ? (item.pending / total) * 100 : 0

            return (
              <div
                key={item._id}
                className='space-y-2 rounded-xl border border-border/60 bg-background/50 p-4'
              >
                {/* Top Row: Code · Project Name + Overall Percentage */}
                <div className='flex items-center justify-between gap-2'>
                  <Link
                    to='/projects/$projectId'
                    params={{ projectId: item._id }}
                    className='truncate text-sm font-semibold text-foreground hover:underline'
                  >
                    <span className='font-mono text-muted-foreground'>
                      {item.code}
                    </span>{' '}
                    · {item.name}
                  </Link>
                  <span className='text-sm font-bold text-[#16A34A]'>
                    {item.percentage}%
                  </span>
                </div>

                {/* Multi-Segment Progress Bar */}
                <div className='flex h-7 w-full overflow-hidden rounded-lg bg-[#E2E8F0] dark:bg-slate-800'>
                  {total === 0 ? (
                    <div className='flex w-full items-center justify-center text-[11px] font-medium text-muted-foreground'>
                      No tasks yet
                    </div>
                  ) : (
                    <>
                      {item.completed > 0 && (
                        <div
                          style={{ width: `${doneWidth}%` }}
                          className='flex items-center justify-center bg-[#16A34A] px-2 text-xs font-semibold text-white transition-all'
                          title={`Completed: ${item.completed} (${donePct}%)`}
                        >
                          {doneWidth >= 18
                            ? `${item.completed} Done`
                            : doneWidth >= 8
                              ? item.completed
                              : ''}
                        </div>
                      )}

                      {item.inProgress > 0 && (
                        <div
                          style={{ width: `${inProgressWidth}%` }}
                          className='flex items-center justify-center bg-[#0284C7] px-2 text-xs font-semibold text-white transition-all'
                          title={`In Progress: ${item.inProgress} (${inProgressPct}%)`}
                        >
                          {inProgressWidth >= 22
                            ? `${item.inProgress} In Progress`
                            : inProgressWidth >= 8
                              ? item.inProgress
                              : ''}
                        </div>
                      )}

                      {item.pending > 0 && (
                        <div
                          style={{ width: `${pendingWidth}%` }}
                          className='flex items-center justify-center bg-[#94A3B8] px-2 text-xs font-semibold text-white transition-all'
                          title={`Pending: ${item.pending} (${pendingPct}%)`}
                        >
                          {pendingWidth >= 20
                            ? `${item.pending} Pending`
                            : pendingWidth >= 8
                              ? item.pending
                              : ''}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Bottom Compact Status Legend with Counts & Percentages */}
                <div className='flex flex-wrap items-center justify-between gap-3 pt-0.5 text-xs'>
                  <div className='flex items-center gap-1.5 font-medium text-[#16A34A]'>
                    <span className='h-2 w-2 rounded-full bg-[#16A34A]' />
                    <span>
                      Completed · {item.completed} ({donePct}%)
                    </span>
                  </div>

                  <div className='flex items-center gap-1.5 font-medium text-[#0284C7]'>
                    <span className='h-2 w-2 rounded-full bg-[#0284C7]' />
                    <span>
                      In Progress · {item.inProgress} ({inProgressPct}%)
                    </span>
                  </div>

                  <div className='flex items-center gap-1.5 font-medium text-muted-foreground'>
                    <span className='h-2 w-2 rounded-full bg-[#94A3B8]' />
                    <span>
                      Pending · {item.pending} ({pendingPct}%)
                    </span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
