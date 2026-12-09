import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import {
  SearchableTaskMultiSelect,
  SearchableTaskSelect,
  type TaskSelectOption,
} from './searchable-task-select'

const options: TaskSelectOption[] = [
  { value: 'user-1', label: 'Alex Morgan', keywords: 'alex@example.com' },
  { value: 'user-2', label: 'Jordan Lee', keywords: 'jordan@example.com' },
  { value: 'user-3', label: 'Casey Kim', keywords: 'casey@example.com' },
]

function MultiSelectHarness() {
  const [values, setValues] = useState<string[]>([])
  return (
    <SearchableTaskMultiSelect
      values={values}
      options={options}
      placeholder='Select team members...'
      searchPlaceholder='Search team members...'
      onValuesChange={setValues}
    />
  )
}

function SingleSelectHarness() {
  const [value, setValue] = useState('')
  return (
    <SearchableTaskSelect
      value={value}
      options={options}
      placeholder='Select a member...'
      searchPlaceholder='Search members...'
      onValueChange={setValue}
    />
  )
}

describe('Searchable task selects', () => {
  it('filters a single-select dropdown and applies the chosen option', async () => {
    const { getByRole, getByPlaceholder } = await render(
      <SingleSelectHarness />
    )

    await userEvent.click(getByRole('combobox'))
    await userEvent.fill(getByPlaceholder('Search members...'), 'Jordan')
    await userEvent.click(getByRole('option', { name: /Jordan Lee/ }))

    await expect.element(getByRole('combobox')).toHaveTextContent('Jordan Lee')
  })

  it('keeps the multi-select open while selecting multiple users', async () => {
    const { getByRole, getByPlaceholder, getByText } = await render(
      <MultiSelectHarness />
    )

    await userEvent.click(getByRole('combobox'))
    await userEvent.fill(getByPlaceholder('Search team members...'), 'Alex')
    await userEvent.click(getByRole('option', { name: /Alex Morgan/ }))

    await userEvent.fill(getByPlaceholder('Search team members...'), 'Jordan')
    await userEvent.click(getByRole('option', { name: /Jordan Lee/ }))

    await userEvent.fill(getByPlaceholder('Search team members...'), 'Casey')
    await userEvent.click(getByRole('option', { name: /Casey Kim/ }))

    await expect.element(getByText('3 selected')).toBeInTheDocument()
    await expect
      .element(getByPlaceholder('Search team members...'))
      .toBeInTheDocument()
  })
})
