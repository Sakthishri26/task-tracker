import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { ResetPasswordForm } from './reset-password-form'

const { navigateMock, postMock } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  postMock: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: { post: postMock },
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return { ...actual, useNavigate: () => navigateMock }
})

describe('ResetPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    postMock.mockResolvedValue({
      data: { message: 'Your password has been reset.' },
    })
  })

  it('requires matching passwords before submitting', async () => {
    const screen = await render(<ResetPasswordForm token='reset-token' />)

    await userEvent.fill(
      screen.getByLabelText(/^New password$/i),
      'password123'
    )
    await userEvent.fill(
      screen.getByLabelText(/^Confirm new password$/i),
      'different123'
    )
    await userEvent.click(screen.getByRole('button', { name: /Reset password/i }))

    await expect
      .element(screen.getByText('Passwords do not match'))
      .toBeInTheDocument()
    expect(postMock).not.toHaveBeenCalled()
  })

  it('submits the token and new password, then returns to sign in', async () => {
    const screen = await render(<ResetPasswordForm token='reset-token' />)

    await userEvent.fill(
      screen.getByLabelText(/^New password$/i),
      'password123'
    )
    await userEvent.fill(
      screen.getByLabelText(/^Confirm new password$/i),
      'password123'
    )
    await userEvent.click(screen.getByRole('button', { name: /Reset password/i }))

    await vi.waitFor(() =>
      expect(postMock).toHaveBeenCalledWith('/auth/reset-password', {
        token: 'reset-token',
        password: 'password123',
      })
    )
    await vi.waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/sign-in',
        replace: true,
      })
    )
  })
})
