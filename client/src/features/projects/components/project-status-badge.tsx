export function ProjectStatusBadge({
  status,
  endDate,
}: {
  status?: string
  endDate?: string
}) {
  const isOverdue =
    !!endDate &&
    status !== 'COMPLETED' &&
    new Date(endDate) < new Date()

  if (isOverdue) {
    return (
      <span className='inline-flex items-center rounded-full bg-[#E34935] px-2.5 py-0.5 text-xs font-semibold text-white'>
        Overdue
      </span>
    )
  }

  if (status === 'IN_PROGRESS') {
    return (
      <span className='inline-flex items-center rounded-full bg-[#1D7AFC] px-2.5 py-0.5 text-xs font-semibold text-white'>
        In Progress
      </span>
    )
  }

  if (status === 'COMPLETED') {
    return (
      <span className='inline-flex items-center rounded-full bg-[#22A06B] px-2.5 py-0.5 text-xs font-semibold text-white'>
        Completed
      </span>
    )
  }

  if (status === 'PENDING') {
    return (
      <span className='inline-flex items-center rounded-full bg-[#F5820D] px-2.5 py-0.5 text-xs font-semibold text-white'>
        Pending
      </span>
    )
  }

  return (
    <span className='inline-flex items-center rounded-full bg-[#8590A2] px-2.5 py-0.5 text-xs font-semibold text-white'>
      {status || 'Neutral'}
    </span>
  )
}
