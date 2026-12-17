import { describe, expect, it } from 'vitest'
import { getPageItems, TABLE_PAGE_SIZE } from './pagination-utils'

describe('table pagination', () => {
  const items = Array.from({ length: 25 }, (_, index) => index + 1)

  it('limits each full page to ten entries', () => {
    expect(TABLE_PAGE_SIZE).toBe(10)
    expect(getPageItems(items, 1)).toEqual(items.slice(0, 10))
    expect(getPageItems(items, 2)).toEqual(items.slice(10, 20))
  })

  it('returns only remaining entries on the last page', () => {
    expect(getPageItems(items, 3)).toEqual(items.slice(20))
    expect(getPageItems(items, 4)).toEqual([])
  })
})
