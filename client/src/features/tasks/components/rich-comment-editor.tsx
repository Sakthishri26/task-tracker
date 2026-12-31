import { useRef, useState } from 'react'
import {
  AtSign,
  Bold,
  Code2,
  Heading2,
  Link2,
  List,
  Redo2,
  Send,
  Smile,
  Undo2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const QUICK_EMOJIS = ['👍', '✅', '🚀', '👀', '🐛', '🎉', '🙏', '⚠️']

interface MentionUser {
  _id: string
  name: string
  email?: string
}

interface RichCommentEditorProps {
  value: string
  onChange: (val: string) => void
  onSubmit: () => void
  isSubmitting?: boolean
  mentionUsers?: MentionUser[]
  placeholder?: string
}

export function RichCommentEditor({
  value,
  onChange,
  onSubmit,
  isSubmitting = false,
  mentionUsers = [],
  placeholder = 'Type @ to mention and notify someone, or write a comment...',
}: RichCommentEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [history, setHistory] = useState<string[]>([])
  const [redoStack, setRedoStack] = useState<string[]>([])
  const [showEmojis, setShowEmojis] = useState(false)
  const [mentionQuery, setMentionQuery] = useState<string | null>(null)
  const [mentionStartIndex, setMentionStartIndex] = useState<number>(-1)

  const pushHistory = (prev: string) => {
    setHistory((h) => [...h.slice(-20), prev])
    setRedoStack([])
  }

  const updateValue = (next: string) => {
    pushHistory(value)
    onChange(next)
  }

  const handleUndo = () => {
    if (history.length === 0) return
    const previous = history[history.length - 1]
    setRedoStack((r) => [...r, value])
    setHistory((h) => h.slice(0, -1))
    onChange(previous)
  }

  const handleRedo = () => {
    if (redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setHistory((h) => [...h, value])
    setRedoStack((r) => r.slice(0, -1))
    onChange(next)
  }

  const wrapSelection = (before: string, after = before, fallback = 'text') => {
    const el = textareaRef.current
    if (!el) {
      updateValue(`${value}${before}${fallback}${after}`)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = value.slice(start, end) || fallback
    const next =
      value.slice(0, start) + before + selected + after + value.slice(end)
    updateValue(next)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + selected.length)
    }, 0)
  }

  const insertPrefix = (prefix: string) => {
    const el = textareaRef.current
    const start = el ? el.selectionStart : value.length
    const needsNewline = start > 0 && value[start - 1] !== '\n'
    const insertion = `${needsNewline ? '\n' : ''}${prefix}`
    const next = value.slice(0, start) + insertion + value.slice(start)
    updateValue(next)
    setTimeout(() => {
      el?.focus()
    }, 0)
  }

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (https://...):')
    if (!url?.trim()) return
    wrapSelection('[', `](${url.trim()})`, 'link text')
  }

    const handleTextChange = (next: string, cursorPos: number) => {
    updateValue(next)

    const textBeforeCursor = next.slice(0, cursorPos)
    const atMatch = textBeforeCursor.match(/(?:^|\s)@([^@\n]{0,30})$/)
    if (atMatch) {
      setMentionQuery(atMatch[1].toLowerCase())
      setMentionStartIndex(cursorPos - atMatch[1].length - 1)
    } else {
      setMentionQuery(null)
      setMentionStartIndex(-1)
    }
  }


  const insertMention = (user: MentionUser) => {
    if (mentionStartIndex < 0) return
    const el = textareaRef.current
    const cursor = el ? el.selectionStart : value.length
    const next =
      value.slice(0, mentionStartIndex) +
      `@${user.name} ` +
      value.slice(cursor)
    updateValue(next)
    setMentionQuery(null)
    setMentionStartIndex(-1)
    setTimeout(() => el?.focus(), 0)
  }

  const filteredMentions =
    mentionQuery !== null
      ? mentionUsers.filter((u) =>
          u.name.toLowerCase().includes(mentionQuery)
        )
      : []

  return (
    <div className='relative w-full rounded-xl border border-[#DFE1E6] bg-white shadow-xs transition focus-within:border-[#0C66E4] focus-within:ring-2 focus-within:ring-[#E9F2FF]'>
      {/* Top Rich Formatting Toolbar */}
      <div className='flex flex-wrap items-center gap-0.5 border-b border-[#DFE1E6] px-2.5 py-1.5 text-[#44546F]'>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Heading'
          onClick={() => insertPrefix('### ')}
        >
          <Heading2 className='h-3.5 w-3.5' />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Bold'
          onClick={() => wrapSelection('**', '**', 'bold text')}
        >
          <Bold className='h-3.5 w-3.5' />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Bulleted list'
          onClick={() => insertPrefix('- ')}
        >
          <List className='h-3.5 w-3.5' />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Code snippet'
          onClick={() => wrapSelection('`', '`', 'code')}
        >
          <Code2 className='h-3.5 w-3.5' />
        </Button>

        <div className='relative'>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='h-7 w-7'
            title='Insert emoji'
            onClick={() => setShowEmojis((s) => !s)}
          >
            <Smile className='h-3.5 w-3.5' />
          </Button>
          {showEmojis && (
            <div className='absolute top-8 left-0 z-20 flex gap-1 rounded-lg border border-[#DFE1E6] bg-white p-1.5 shadow-md'>
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type='button'
                  className='rounded p-1 text-sm hover:bg-[#E9F2FF]'
                  onClick={() => {
                    updateValue(`${value}${emoji}`)
                    setShowEmojis(false)
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Mention teammate (@)'
          onClick={() => {
            const next = `${value}${value && !value.endsWith(' ') ? ' ' : ''}@`
            handleTextChange(next, next.length)
            textareaRef.current?.focus()
          }}
        >
          <AtSign className='h-3.5 w-3.5' />
        </Button>

        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Insert link'
          onClick={handleInsertLink}
        >
          <Link2 className='h-3.5 w-3.5' />
        </Button>

        <div className='mx-1 h-4 w-px bg-[#DFE1E6]' />

        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Undo'
          disabled={history.length === 0}
          onClick={handleUndo}
        >
          <Undo2 className='h-3.5 w-3.5' />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          title='Redo'
          disabled={redoStack.length === 0}
          onClick={handleRedo}
        >
          <Redo2 className='h-3.5 w-3.5' />
        </Button>
      </div>

      {/* @Mention Autocomplete Dropdown */}
      {mentionQuery !== null && filteredMentions.length > 0 && (
        <div className='mx-3 mt-2 max-h-36 overflow-y-auto rounded-lg border border-[#DFE1E6] bg-white p-1 shadow-md'>
          {filteredMentions.map((u) => (
            <button
              key={u._id}
              type='button'
              onClick={() => insertMention(u)}
              className='flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs hover:bg-[#E9F2FF] hover:text-[#0C66E4]'
            >
              <span className='font-medium text-[#172B4D]'>{u.name}</span>
              {u.email && (
                <span className='text-muted-foreground'>{u.email}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Comment Textarea */}
      <Textarea
        ref={textareaRef}
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(e) => handleTextChange(e.target.value, e.target.selectionStart)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && value.trim()) {
            e.preventDefault()
            onSubmit()
          }
        }}
        className='resize-none border-0 bg-transparent px-3.5 py-2.5 text-sm text-[#172B4D] shadow-none focus-visible:ring-0'
      />

      {/* Bottom Right Send Action Bar */}
      <div className='flex items-center justify-between px-3 pb-2.5'>
        <span className='text-[11px] text-muted-foreground'>
          Tip: Press <kbd className='rounded border px-1'>Ctrl + Enter</kbd> to send
        </span>
        <Button
          type='button'
          size='icon'
          disabled={!value.trim() || isSubmitting}
          onClick={onSubmit}
          className='h-8 w-8 rounded-md bg-[#1868DB] text-white hover:bg-[#0C66E4]'
          title='Post comment'
        >
          <Send className='h-3.5 w-3.5' />
        </Button>
      </div>
    </div>
  )
}
