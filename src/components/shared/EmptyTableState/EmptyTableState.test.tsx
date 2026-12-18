import { render, screen } from '@testing-library/react'
import { EmptyTableState } from './EmptyTableState'

it('renders the empty message with the specified border and circled exclamation icon', () => {
  render(<EmptyTableState message="No results" />)

  const statusRegion = screen.getByRole('status')
  const icon = screen.getByTestId('ErrorOutlineIcon')
  const iconContainer = icon.parentElement

  expect(statusRegion.tagName).toBe('DIV')
  expect(statusRegion).toHaveTextContent('No results')
  expect(statusRegion).toHaveAttribute('aria-live', 'polite')
  expect(icon).toHaveStyle({ width: '1.25rem', height: '1.25rem' })
  expect(iconContainer).toHaveStyle({ color: '#BCC2D6' })
})
