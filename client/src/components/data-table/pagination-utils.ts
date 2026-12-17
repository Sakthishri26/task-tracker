export const TABLE_PAGE_SIZE = 10

export function getPageItems<T>(items: readonly T[], page: number): T[] {
  const safePage = Math.max(1, Math.floor(page))
  const start = (safePage - 1) * TABLE_PAGE_SIZE
  return items.slice(start, start + TABLE_PAGE_SIZE)
}
