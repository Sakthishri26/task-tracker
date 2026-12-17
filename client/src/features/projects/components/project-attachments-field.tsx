import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Download, Eye, FileText, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]

export function ProjectAttachmentsField({
  projectId,
  existingFiles = [],
  pendingFiles,
  onPendingFilesChange,
}: {
  projectId?: string
  existingFiles?: any[]
  pendingFiles: File[]
  onPendingFilesChange: (files: File[]) => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [preview, setPreview] = useState<{
    url: string
    name: string
    isPdf: boolean
  } | null>(null)

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      return api.post(`/projects/${projectId}/files`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] })
      toast.success('Attachment uploaded')
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Upload failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: async (fileId: string) =>
      api.delete(`/projects/${projectId}/files/${fileId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] })
      toast.success('Attachment deleted')
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Delete failed'),
  })

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    e.target.value = ''
    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`"${file.name}" rejected: only PDF and images are allowed`)
        continue
      }
      if (file.size > MAX_BYTES) {
        toast.error(`"${file.name}" exceeds 5 MB limit`)
        continue
      }
      if (projectId) uploadMutation.mutate(file)
      else onPendingFilesChange([...pendingFiles, file])
    }
  }

  const openProtectedFile = async (
    fileId: string,
    fileName: string,
    download = false
  ) => {
    try {
      const res = await api.get(
        `/projects/${projectId}/files/${fileId}${download ? '?download=1' : ''}`,
        { responseType: 'blob' }
      )
      const blobUrl = URL.createObjectURL(res.data)
      if (download) {
        const a = document.createElement('a')
        a.href = blobUrl
        a.download = fileName
        a.click()
        URL.revokeObjectURL(blobUrl)
      } else {
        setPreview({
          url: blobUrl,
          name: fileName,
          isPdf: fileName.toLowerCase().endsWith('.pdf'),
        })
      }
    } catch {
      toast.error('Unable to access file')
    }
  }

  const previewLocalFile = (file: File) => {
    const url = URL.createObjectURL(file)
    setPreview({ url, name: file.name, isPdf: file.type === 'application/pdf' })
  }

  return (
    <div className='space-y-2'>
      <div className='flex items-center justify-between'>
        <Label>Attachments (PDF & Images, max 5 MB)</Label>
        <div>
          <input
            ref={fileInputRef}
            type='file'
            multiple
            accept='application/pdf,image/jpeg,image/png,image/webp,image/gif'
            className='hidden'
            onChange={handleSelectFiles}
          />
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={uploadMutation.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className='mr-1.5 h-3.5 w-3.5' />
            {uploadMutation.isPending ? 'Uploading...' : 'Add File'}
          </Button>
        </div>
      </div>

      {existingFiles.map((f: any) => (
        <div
          key={f._id}
          className='flex items-center justify-between rounded-md border px-3 py-2 text-sm'
        >
          <div className='flex items-center gap-2 truncate'>
            <FileText className='text-primary h-4 w-4 shrink-0' />
            <span className='truncate font-medium'>{f.fileName}</span>
          </div>
          <div className='flex items-center gap-1'>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={() => openProtectedFile(f._id, f.fileName, false)}
            >
              <Eye className='h-4 w-4' />
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={() => openProtectedFile(f._id, f.fileName, true)}
            >
              <Download className='h-4 w-4' />
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='text-destructive'
              onClick={() => deleteMutation.mutate(f._id)}
            >
              <Trash2 className='h-4 w-4' />
            </Button>
          </div>
        </div>
      ))}

      {pendingFiles.map((file, idx) => (
        <div
          key={`${file.name}-${idx}`}
          className='flex items-center justify-between rounded-md border border-dashed px-3 py-2 text-sm'
        >
          <span className='truncate'>
            {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
          </span>
          <div className='flex items-center gap-1'>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={() => previewLocalFile(file)}
            >
              <Eye className='h-4 w-4' />
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='text-destructive'
              onClick={() =>
                onPendingFilesChange(pendingFiles.filter((_, i) => i !== idx))
              }
            >
              <Trash2 className='h-4 w-4' />
            </Button>
          </div>
        </div>
      ))}

      <Dialog
        open={!!preview}
        onOpenChange={(open) => {
          if (!open && preview) {
            URL.revokeObjectURL(preview.url)
            setPreview(null)
          }
        }}
      >
        <DialogContent className='sm:max-w-3xl'>
          <DialogHeader>
            <DialogTitle className='truncate'>{preview?.name}</DialogTitle>
          </DialogHeader>
          {preview?.isPdf ? (
            <iframe
              src={preview.url}
              title={preview.name}
              className='h-[70vh] w-full rounded border'
            />
          ) : (
            <img
              src={preview?.url}
              alt={preview?.name}
              className='mx-auto max-h-[70vh] w-auto rounded object-contain'
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
