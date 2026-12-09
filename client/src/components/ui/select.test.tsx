import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select'

describe('Select', () => {
  it('filters options from the search field and selects a match', async () => {
    const { getByRole, getByText } = await render(
      <Select defaultValue='alpha'>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='alpha'>Alpha</SelectItem>
          <SelectItem value='beta'>Beta Team</SelectItem>
        </SelectContent>
      </Select>
    )

    await userEvent.click(getByRole('combobox'))

    const search = getByRole('textbox', { name: 'Search options' })
    await userEvent.type(search, 'Beta')

    await expect
      .element(getByRole('option', { name: 'Beta Team' }))
      .toBeInTheDocument()
    expect(getByRole('listbox').getByRole('option').all()).toHaveLength(1)

    await userEvent.click(getByRole('option', { name: 'Beta Team' }))
    await expect.element(getByText('Beta Team')).toBeInTheDocument()
  })

  it('shows a message when no options match the search', async () => {
    const { getByRole, getByText } = await render(
      <Select>
        <SelectTrigger>
          <SelectValue placeholder='Choose an option' />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='alpha'>Alpha</SelectItem>
        </SelectContent>
      </Select>
    )

    await userEvent.click(getByRole('combobox'))
    await userEvent.type(
      getByRole('textbox', { name: 'Search options' }),
      'missing'
    )

    await expect.element(getByText('No options found.')).toBeInTheDocument()
  })
})
