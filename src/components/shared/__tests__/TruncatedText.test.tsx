import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TruncatedText } from '../TruncatedText'

const text = 'A very long tenant name that does not fit its column'

const setLayout = (element: HTMLElement, { clipped }: { clipped: boolean }) => {
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: 100 })
  Object.defineProperty(element, 'scrollWidth', { configurable: true, value: clipped ? 101 : 100 })
}

describe('TruncatedText', () => {
  it('renders the text on a single, focusable line', () => {
    render(<TruncatedText variant="body2">{text}</TruncatedText>)

    const element = screen.getByText(text)

    expect(element).toHaveClass('MuiTypography-noWrap')
    expect(element).toHaveAttribute('tabindex', '0')
  })

  it('does not render a focus stop nor a tooltip when there is no text', async () => {
    const user = userEvent.setup()
    const { container } = render(<TruncatedText>{undefined}</TruncatedText>)

    await user.tab()

    expect(container.querySelector('[tabindex]')).toBeNull()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it.each(['hover', 'focus', 'touch'] as const)(
    'shows the full text in a tooltip on %s when the text is clipped',
    async (interaction) => {
      const user = userEvent.setup()
      render(<TruncatedText>{text}</TruncatedText>)
      const element = screen.getByText(text)
      setLayout(element, { clipped: true })

      if (interaction === 'hover') await user.hover(element)
      if (interaction === 'focus') await user.tab()
      if (interaction === 'touch') fireEvent.touchStart(element)

      expect(await screen.findByRole('tooltip')).toHaveTextContent(text)
    }
  )

  it.each(['hover', 'focus', 'touch'] as const)(
    'does not show any tooltip on %s when the text fits',
    async (interaction) => {
      const user = userEvent.setup()
      render(<TruncatedText>{text}</TruncatedText>)
      const element = screen.getByText(text)
      setLayout(element, { clipped: false })

      if (interaction === 'hover') await user.hover(element)
      if (interaction === 'focus') await user.tab()
      if (interaction === 'touch') fireEvent.touchStart(element)

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
      expect(element).not.toHaveAttribute('title', text)
    }
  )

  it('exposes the tooltip text as the element description', async () => {
    const user = userEvent.setup()
    render(<TruncatedText>{text}</TruncatedText>)
    const element = screen.getByText(text)
    setLayout(element, { clipped: true })

    await user.hover(element)
    await screen.findByRole('tooltip')

    expect(element).toHaveAccessibleDescription(text)
    expect(element).not.toHaveAttribute('aria-label')
  })
})
