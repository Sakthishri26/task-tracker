import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Eye, FileDown } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const PAGE_SIZE = 10

export const HEALTH_META: Record<string, { label: string; desc: string; cls: string }> = {
  ON_TRACK: { label: 'On track', desc: 'Everything is going according to plan.', cls: 'bg-emerald-600 text-white hover:bg-emerald-600' },
  AT_RISK: { label: 'At risk', desc: 'The deadline is still achievable, but problems are emerging.', cls: 'bg-amber-500 text-white hover:bg-amber-500' },
  DELAYED: { label: 'Delayed', desc: 'The project has fallen behind schedule', cls: 'bg-destructive text-destructive-foreground' },
}

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : '—'

export function ProjectHealthReport() {
  const [page, setPage] = useState(1)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const { data: rows = [], isLoading } = useQuery<any[]>({
    queryKey: ['project-health-report'],
    queryFn: async () => (await api.get('/projects/health-report')).data,
  })

 
const exportTablePdf = async () => {
  let url: string | null = null

  try {
    const res = await api.get('/projects/health-report/pdf', {
      responseType: 'blob',
    })

    console.log('PDF response size:', res.data.size)
    console.log('PDF response type:', res.data.type)

    if (!res.data || res.data.size === 0) {
      throw new Error('The backend returned an empty PDF')
    }

    // Verify that the response starts with the PDF signature.
    const signature = await res.data.slice(0, 5).text()

    console.log('PDF signature:', signature)

    if (signature !== '%PDF-') {
      throw new Error('The response is not a valid PDF file')
    }

    url = URL.createObjectURL(res.data)

    const a = document.createElement('a')
    a.href = url
    a.download = 'project-health-report.pdf'

    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    // Give the browser time to start the download.
    window.setTimeout(() => {
      if (url) URL.revokeObjectURL(url)
    }, 1000)

    toast.success('Project health report downloaded')
  } catch (error) {
    console.error('Overall PDF download failed:', error)
    toast.error('Failed to export PDF')
  }
}


  const exportProjectPdf = async (projectId: string) => {
  try {
    setDownloadingId(projectId)

    const res = await api.get('/projects/health-report/pdf', {
      params: { projectId },
      responseType: 'blob',
    })

    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')

    a.href = url
    a.download = `project-health-${projectId}.pdf`

    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    URL.revokeObjectURL(url)

    toast.success('Project health report downloaded')
  } catch (error) {
    console.error('PDF download failed:', error)
    toast.error('Failed to download project health report')
  } finally {
    setDownloadingId(null)
  }
}

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const start = (page - 1) * PAGE_SIZE
  const visible = rows.slice(start, start + PAGE_SIZE)

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Project Health Report</h2>
            <p className='text-muted-foreground text-sm'>Delivery status across projects.</p>
          </div>
          <Button disabled={rows.length === 0} onClick={exportTablePdf}>
            <FileDown className='mr-2 h-4 w-4' /> Export as PDF
          </Button>
        </div>

        <div className='rounded-md border bg-card'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-16'>S.No</TableHead>
                <TableHead>Project Name</TableHead>
                <TableHead className='whitespace-nowrap'>Created Date</TableHead>
                <TableHead className='text-center'>Task Count</TableHead>
                <TableHead className='text-center'>Overdue Tasks Count</TableHead>
                <TableHead className='text-center'>Member Count</TableHead>
                <TableHead>Lead Name</TableHead>
                <TableHead>Status</TableHead>
               <TableHead className='text-right'>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className='h-24 text-center'>Loading...</TableCell></TableRow>
              ) : visible.length === 0 ? (
                <TableRow><TableCell colSpan={9} className='h-24 text-center text-muted-foreground'>No projects found.</TableCell></TableRow>
              ) : (
                visible.map((row, i) => {
                  const st = HEALTH_META[row.healthStatus] || HEALTH_META.ON_TRACK
                  return (
                    <TableRow key={row._id}>
                      <TableCell>{start + i + 1}</TableCell>
                      <TableCell className='font-medium'>[{row.code}] {row.name}</TableCell>
                      <TableCell className='whitespace-nowrap text-xs'>{formatDate(row.createdAt)}</TableCell>
                      <TableCell className='text-center'>{row.taskCount}</TableCell>
                      <TableCell className='text-center'>{row.overdueCount}</TableCell>
                      <TableCell className='text-center'>{row.memberCount}</TableCell>
                      <TableCell>{row.leadName}</TableCell>
                      <TableCell>
                        <Badge className={st.cls}>{st.label}</Badge>
                        <p className='text-muted-foreground mt-1 text-[11px]'>{st.desc}</p>
                      </TableCell>
                     <TableCell className='text-right'>
  <div className='flex items-center justify-end gap-1'>

    {/* View Details Button */}
    <Button
      size='icon'
      variant='ghost'
      title='View Health Details'
      asChild
    >
      <Link
        to='/project-health-report/$projectId'
        params={{ projectId: row._id }}
      >
        <Eye className='h-4 w-4' />
      </Link>
    </Button>

    {/* Download PDF Button */}
    <Button
      size='icon'
      variant='ghost'
      title='Download Project PDF'
      disabled={downloadingId === row._id}
      onClick={() => exportProjectPdf(row._id)}
    >
      <FileDown className='h-4 w-4' />
    </Button>

  </div>
</TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        <div className='flex items-center justify-between text-sm'>
          <span className='text-muted-foreground'>
            Showing {rows.length === 0 ? 0 : start + 1}-{Math.min(start + PAGE_SIZE, rows.length)} of {rows.length}
          </span>
          <div className='flex items-center gap-2'>
            <Button variant='outline' size='sm' disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className='mr-1 h-4 w-4' /> Previous
            </Button>
            <span className='text-xs font-medium'>Page {page} of {totalPages}</span>
            <Button variant='outline' size='sm' disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className='ml-1 h-4 w-4' />
            </Button>
          </div>
        </div>
      </Main>
    </>
  )
}
