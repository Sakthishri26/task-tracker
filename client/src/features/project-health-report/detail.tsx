import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, FileDown } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { HEALTH_META } from './index'

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : '—'

export function ProjectHealthDetail({ projectId }: { projectId: string }) {
  const [isDownloading, setIsDownloading] = useState(false)
  const { data: rows = [], isLoading } = useQuery<any[]>({
    queryKey: ['project-health-report'],
    queryFn: async () => (await api.get('/projects/health-report')).data,
  })

  const row = rows.find((r) => r._id === projectId)

  const exportSinglePdf = async () => {
  if (!row) return

  try {
    setIsDownloading(true)

    const res = await api.get('/projects/health-report/pdf', {
      params: { projectId: row._id },
      responseType: 'blob',
    })

    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')

    a.href = url
    a.download = `project-health-${row.code}.pdf`

    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    URL.revokeObjectURL(url)

    toast.success('Project health report downloaded successfully')
  } catch (error) {
    console.error('PDF download failed:', error)
    toast.error('Failed to export PDF')
  } finally {
    setIsDownloading(false)
  }
}

  const st = row ? HEALTH_META[row.healthStatus] || HEALTH_META.ON_TRACK : HEALTH_META.ON_TRACK

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <Button variant='outline' size='sm' asChild>
            <Link to='/project-health-report'>
              <ArrowLeft className='mr-2 h-4 w-4' /> Back to Health Report
            </Link>
          </Button>
          <Button
  disabled={!row || isLoading || isDownloading}
  onClick={exportSinglePdf}
>
  <FileDown className='mr-2 h-4 w-4' />
  {isDownloading ? 'Generating PDF...' : 'Export as PDF'}
</Button>
        </div>

        {isLoading || !row ? (
          <p className='text-muted-foreground text-sm'>Loading project report...</p>
        ) : (
          <div className='space-y-5'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div>
                <h2 className='text-2xl font-bold'>[{row.code}] {row.name}</h2>
                <p className='text-muted-foreground text-xs'>
                  Created Date: {formatDate(row.createdAt)}
                </p>
              </div>
              <div className='text-right'>
                <Badge className={st.cls}>{st.label}</Badge>
                <p className='text-muted-foreground mt-1 text-xs'>{st.desc}</p>
              </div>
            </div>

            <Card>
              <CardHeader><CardTitle className='text-base'>Progress Bar Chart</CardTitle></CardHeader>
              <CardContent className='space-y-2'>
                <div className='flex justify-between text-sm font-medium'>
                  <span>Completed: {row.completedCount} / {row.taskCount} tasks</span>
                  <span>{row.progress}%</span>
                </div>
                <div className='h-6 w-full overflow-hidden rounded-md bg-secondary'>
                  <div className='h-full bg-primary transition-all' style={{ width: `${row.progress}%` }} />
                </div>
              </CardContent>
            </Card>

            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-6'>
              <Card><CardContent className='pt-5'><p className='text-xs text-muted-foreground'>Created Date</p><p className='text-lg font-semibold'>{formatDate(row.createdAt)}</p></CardContent></Card>
              <Card><CardContent className='pt-5'><p className='text-xs text-muted-foreground'>Task Count</p><p className='text-2xl font-bold'>{row.taskCount}</p></CardContent></Card>
              <Card><CardContent className='pt-5'><p className='text-xs text-muted-foreground'>Overdue Tasks Count</p><p className='text-2xl font-bold text-destructive'>{row.overdueCount}</p></CardContent></Card>
              <Card><CardContent className='pt-5'><p className='text-xs text-muted-foreground'>Member Count</p><p className='text-2xl font-bold'>{row.memberCount}</p></CardContent></Card>
              <Card><CardContent className='pt-5'><p className='text-xs text-muted-foreground'>Lead Name</p><p className='text-lg font-semibold'>{row.leadName}</p></CardContent></Card>
              <Card><CardContent className='pt-5'><p className='text-xs text-muted-foreground'>Avg. Time to Complete</p><p className='text-xl font-bold'>{row.avgCompletionDays > 0 ? `${row.avgCompletionDays} days` : '—'}</p></CardContent></Card>
            </div>

            <Card>
              <CardHeader><CardTitle className='text-base'>Pending per Member</CardTitle></CardHeader>
              <CardContent className='flex flex-wrap gap-2'>
                {row.pendingPerMember.length === 0 ? (
                  <p className='text-muted-foreground text-sm'>No pending tasks.</p>
                ) : (
                  row.pendingPerMember.map((m: any) => (
                    <Badge key={m.name} variant='secondary'>{m.name}: {m.count} pending</Badge>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </Main>
    </>
  )
}
