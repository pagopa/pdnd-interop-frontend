import { screen } from '@testing-library/react'
import { PageContainer, PageContainerSkeleton } from '../PageContainer'
import { renderWithApplicationContext } from '@/utils/testing.utils'

describe('PageContainer header', () => {
  const title = 'UnbreakableTitle'.repeat(30)

  it.each([true, false])('lets long titles wrap (dashboardFlow=%s)', (dashboardFlow) => {
    renderWithApplicationContext(
      <PageContainer dashboardFlow={dashboardFlow} title={title} description="Description">
        Body
      </PageContainer>,
      { withRouterContext: true }
    )

    const heading = screen.getByRole('heading', { level: 1, name: title })
    const style = getComputedStyle(heading)
    expect(style.overflowWrap).toBe('anywhere')
    expect(screen.getByText('Description')).toBeVisible()
    expect(screen.getByText('Body')).toBeVisible()
  })

  it('keeps the description and body visible when the title is not yet available', () => {
    renderWithApplicationContext(
      <PageContainer description={<p>Pending description</p>}>Pending body</PageContainer>,
      { withRouterContext: true }
    )

    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(screen.getByText('Pending description')).toBeVisible()
    expect(screen.getByText('Pending body')).toBeVisible()
  })

  it('replaces only the intro while loading and restores it when loading finishes', () => {
    const { rerender } = renderWithApplicationContext(
      <PageContainer isLoading title={title}>
        Body
      </PageContainer>,
      { withRouterContext: true }
    )

    expect(screen.queryByText(title)).not.toBeInTheDocument()
    expect(screen.getByText('Body')).toBeVisible()

    rerender(<PageContainer title={title}>Body</PageContainer>)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible()
  })

  it('keeps body content visible in the standalone page skeleton', () => {
    renderWithApplicationContext(<PageContainerSkeleton>Loading body</PageContainerSkeleton>, {
      withRouterContext: true,
    })

    expect(screen.getByText('Loading body')).toBeVisible()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('')
  })
})
