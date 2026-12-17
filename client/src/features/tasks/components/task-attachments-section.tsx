import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Download, Eye, FileText, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']

export function TaskAttachmentsSection({ task }: { task: any }) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [preview, setPreview] = useState<{ url: string; name: string; isPdf: boolean } | null>(null)

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      return api.post(`/tasks/${task._id}/files`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-detail', task._id] })
      toast.success('Attachment uploaded')
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Upload failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (fileId: string) => api.delete(`/tasks/${task._id}/files/${fileId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-detail', task._id] })
      toast.success('Attachment deleted')
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Delete failed'),
  })

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!ALLOWED_TYPES.includes(file.type)) return toast.error('Only PDF and images allowed')
    if (file.size > MAX_BYTES) return toast.error('Max file size is 5 MB')
    uploadMutation.mutate(file)
  }

  const openFile = async (endpoint: string, fileName: string, download = false) => {
    try {
      const res = await api.get(`${endpoint}${download ? '?download=1' : ''}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      if (download) {
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        a.click()
        URL.revokeObjectURL(url)
      } else {
        setPreview({ url, name: fileName, isPdf: fileName.toLowerCase().endsWith('.pdf') })
      }
    } catch {
      toast.error('Unable to access file')
    }
  }

  return (
    <div className='space-y-3'>
      {(task.project?.files || []).length > 0 && (
        <div className='space-y-2 rounded-lg border p-3'>
          <Label className='text-xs font-semibold'>Project Files ({task.project?.name})</Label>
          {task.project.files.map((f: any) => (
            <div key={f._id} className='flex items-center justify-between rounded border px-2.5 py-1.5 text-xs'>
              <span className='flex items-center gap-2 truncate font-medium'>
                <FileText className='text-primary h-3.5 w-3.5 shrink-0' />
                {f.fileName}
              </span>
              <div className='flex gap-1'>
                <Button type='button' variant='ghost' size='icon' className='h-7 w-7' onClick={() => openFile(`/projects/${task.project._id}/files/${f._id}`, f.fileName, false)}>
                  <Eye className='h-3.5 w-3.5' />
                </Button>
                <Button type='button' variant='ghost' size='icon' className='h-7 w-7' onClick={() => openFile(`/projects/${task.project._id}/files/${f._id}`, f.fileName, true)}>
                  <Download className='h-3.5 w-3.5' />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className='space-y-2 rounded-lg border p-3'>
        <div className='flex items-center justify-between'>
          <Label className='text-xs font-semibold'>Task Attachments (PDF/Image, max 5 MB)</Label>
          <div>
            <input ref={fileInputRef} type='file' accept='application/pdf,image/*' className='hidden' onChange={handleUpload} />
            <Button type='button' size='sm' variant='outline' disabled={uploadMutation.isPending} onClick={() => fileInputRef.current?.click()}>
              <Upload className='mr-1 h-3.5 w-3.5' />
              {uploadMutation.isPending ? 'Uploading...' : 'Attach'}
            </Button>
          </div>
        </div>

        {(task.files || []).length === 0 ? (
          <p className='text-muted-foreground text-xs'>No task attachments yet.</p>
        ) : (
          task.files.map((f: any) => (
            <div key={f._id} className='flex items-center justify-between rounded border px-2.5 py-1.5 text-xs'>
              <span className='flex items-center gap-2 truncate font-medium'>
                <FileText className='text-primary h-3.5 w-3.5 shrink-0' />
                {f.fileName}
              </span>
              <div className='flex gap-1'>
                <Button type='button' variant='ghost' size='icon' className='h-7 w-7' onClick={() => openFile(`/tasks/${task._id}/files/${f._id}`, f.fileName, false)}>
                  <Eye className='h-3.5 w-3.5' />
                </Button>
                <Button type='button' variant='ghost' size='icon' className='h-7 w-7' onClick={() => openFile(`/tasks/${task._id}/files/${f._id}`, f.fileName, true)}>
                  <Download className='h-3.5 w-3.5' />
                </Button>
                <Button type='button' variant='ghost' size='icon' className='text-destructive h-7 w-7' onClick={() => deleteMutation.mutate(f._id)}>
                  <Trash2 className='h-3.5 w-3.5' />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={!!preview} onOpenChange={(o) => { if (!o && preview) { URL.revokeObjectURL(preview.url); setPreview(null) } }}>
        <DialogContent className='sm:max-w-3xl'>
          <DialogHeader><DialogTitle className='truncate'>{preview?.name}</DialogTitle></DialogHeader>
          {preview?.isPdf ? (
            <iframe src={preview.url} title={preview.name} className='h-[70vh] w-full rounded border' />
          ) : (
            <img src={preview?.url} alt={preview?.name} className='mx-auto max-h-[70vh] w-auto rounded object-contain' />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
