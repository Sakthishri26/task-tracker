import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, FileText, Download } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function ProjectFilesCard({
  projectId,
  files,
  canManage,
}: {
  projectId: string
  files: any[]
  canManage: boolean
}) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      return api.post(`/projects/${projectId}/files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] })
      toast.success('File uploaded')
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Upload failed'),
  })

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between'>
        <CardTitle className='flex items-center gap-2 text-base'>
          <FileText className='h-4 w-4' /> Project Files
        </CardTitle>
        {canManage && (
          <div>
            <input
              ref={fileInputRef}
              type='file'
              className='hidden'
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) uploadMutation.mutate(f)
              }}
            />
            <Button
              size='sm'
              variant='outline'
              disabled={uploadMutation.isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className='mr-1.5 h-3.5 w-3.5' />
              {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className='space-y-2'>
        {files.length === 0 ? (
          <p className='text-muted-foreground text-sm'>No files uploaded yet.</p>
        ) : (
          files.map((f: any) => (
            <div key={f._id} className='flex items-center justify-between rounded border p-2 text-sm'>
              <span className='truncate font-medium'>{f.fileName}</span>
              <a
                href={`http://localhost:5000${f.filePath}`}
                target='_blank'
                rel='noreferrer'
                className='text-primary inline-flex items-center text-xs hover:underline'
              >
                <Download className='mr-1 h-3.5 w-3.5' /> Open
              </a>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
