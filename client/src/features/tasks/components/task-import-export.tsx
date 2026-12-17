import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Download, FileSpreadsheet, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export function TaskImportExport({
  statusFilter,
  priorityFilter,
  assigneeFilter,
  filteredCount,
  canImport,
}: {
  statusFilter: string
  priorityFilter: string
  assigneeFilter: string
  filteredCount: number
  canImport: boolean
}) {
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<{ importedCount: number; failedCount: number; failedRows: any[] } | null>(null)

  const saveBlob = (data: Blob, filename: string) => {
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExport = async () => {
    try {
      const res = await api.get('/tasks/export-excel', {
        params: { status: statusFilter, priority: priorityFilter, assignee: assigneeFilter },
        responseType: 'blob',
      })
      saveBlob(res.data, `tasks-export-${new Date().toISOString().slice(0, 10)}.xlsx`)
      toast.success(`Exported ${filteredCount} task(s)`)
    } catch {
      toast.error('Export failed')
    }
  }

  const handleTemplate = async () => {
    try {
      const res = await api.get('/tasks/sample-template', { responseType: 'blob' })
      saveBlob(res.data, 'task-import-template.xlsx')
    } catch {
      toast.error('Failed to download template')
    }
  }

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      return (await api.post('/tasks/import-excel', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data
    },
    onSuccess: (data) => {
      setResult(data)
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      if (data.importedCount > 0) toast.success(`Imported ${data.importedCount} task(s)`)
      if (data.failedCount > 0) toast.error(`${data.failedCount} row(s) failed`)
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Import failed'),
  })

  return (
    <>
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          variant='outline'
          className='border-primary/40 bg-primary/10 text-primary hover:bg-primary/20'
          onClick={handleExport}
        >
          <Upload className='mr-2 h-4 w-4' /> Export Excel ({filteredCount})
        </Button>
        {canImport && (
          <Button
            variant='outline'
            className='border-primary/40 bg-primary/10 text-primary hover:bg-primary/20'
            onClick={() => { setResult(null); setOpen(true) }}
          >
            <Download className='mr-2 h-4 w-4' /> Import Excel
          </Button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='sm:max-w-2xl'>
          <DialogHeader><DialogTitle>Import Tasks from Excel</DialogTitle></DialogHeader>
          <div className='space-y-4 text-sm'>
            <div className='flex items-center justify-between rounded-md border bg-muted/40 p-3'>
              <div>
                <p className='font-medium'>1. Download Sample Template</p>
                <p className='text-muted-foreground text-xs'>Columns: projectCode, title, description, assigneeEmail, assigner, priority, createDate, dueDate</p>
                <p className='text-muted-foreground text-xs'>Imported tasks use the signed-in user as the assigner.</p>
              </div>
              <Button size='sm' variant='secondary' onClick={handleTemplate}>
                <FileSpreadsheet className='mr-1.5 h-4 w-4' /> Sample Template
              </Button>
            </div>

            <div className='flex items-center justify-between rounded-md border p-3'>
              <div>
                <p className='font-medium'>2. Upload Filled Excel (.xlsx / .csv)</p>
                <p className='text-muted-foreground text-xs'>Checks missing title, wrong date, unknown user & duplicates.</p>
              </div>
              <div>
                <input
                  ref={fileRef}
                  type='file'
                  accept='.xlsx,.xls,.csv'
                  className='hidden'
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (f) importMutation.mutate(f)
                  }}
                />
                <Button size='sm' disabled={importMutation.isPending} onClick={() => fileRef.current?.click()}>
                  <Upload className='mr-1.5 h-4 w-4' /> {importMutation.isPending ? 'Importing...' : 'Choose File'}
                </Button>
              </div>
            </div>

            {result && (
              <div className='space-y-3 border-t pt-3'>
                <div className='flex gap-2'>
                  <Badge className='bg-emerald-600 text-white'>Imported: {result.importedCount}</Badge>
                  {result.failedCount > 0 && <Badge variant='destructive'>Failed: {result.failedCount}</Badge>}
                </div>
                {result.failedRows.length > 0 && (
                  <div className='max-h-56 overflow-y-auto rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='w-16'>Row</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Failure Reason</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.failedRows.map((f) => (
                          <TableRow key={f.row}>
                            <TableCell className='font-medium'>#{f.row}</TableCell>
                            <TableCell className='text-xs'>{f.title}</TableCell>
                            <TableCell className='text-xs text-destructive'>{f.reasons.join(' • ')}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
