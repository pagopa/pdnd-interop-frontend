import React from 'react'
import { screen } from '@testing-library/react'
import type { CatalogTemplateInstancesGroupQueryResult } from '@/api/api.generatedTypes'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import userEvent from '@testing-library/user-event'
import { EServiceStackedCatalogCard } from '../components/EServiceStackedCatalogCard'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { parseAsString, useQueryState } from 'nuqs'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { PARENT_QUERY_PARAMS_STATE_KEY } from '@/router'
import { waitFor } from '@testing-library/react'

mockUseJwt()

const templateInstancesGroup: CatalogTemplateInstancesGroupQueryResult = {
  resultType: 'template',
  id: 'template-id',
  name: 'Template group',
  description: 'Template group description',
  numInstances: 2,
}

const renderCard = (disabled: boolean, prefetchFn = vi.fn()) =>
  renderWithApplicationContext(
    <EServiceStackedCatalogCard
      templateInstancesGroup={templateInstancesGroup}
      disabled={disabled}
      disabledTooltip="Disabled tooltip"
      prefetchFn={prefetchFn}
    />,
    {
      withRouterContext: true,
      withReactQueryContext: true,
    }
  )

function CardWithFilter() {
  const [, setKeyword] = useQueryState('keyword', parseAsString)

  return (
    <>
      <button onClick={() => setKeyword('updated')}>update-filter</button>
      <EServiceStackedCatalogCard
        templateInstancesGroup={templateInstancesGroup}
        disabled={false}
        prefetchFn={() => {}}
      />
    </>
  )
}

describe('EServiceStackedCatalogCard', () => {
  it('renders the template group details and inspect action', () => {
    renderCard(false)

    expect(screen.getByRole('heading', { name: templateInstancesGroup.name })).toBeInTheDocument()
    expect(screen.getByText(templateInstancesGroup.description)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'list.inspectCollection' })).toBeInTheDocument()
  })

  it('navigates to the template instances group when the inspect action is clicked', async () => {
    const user = userEvent.setup()
    const { history } = renderCard(false)

    await user.click(screen.getByRole('link', { name: 'list.inspectCollection' }))

    expect(history.location.pathname).toBe(`/it/catalogo-e-service/${templateInstancesGroup.id}`)
  })

  it('renders a disabled tooltip wrapper when disabled', () => {
    renderCard(true)

    const disabledTooltipWrapper = screen.getByRole('button', { name: 'Disabled tooltip' })

    expect(disabledTooltipWrapper).toHaveAttribute('aria-disabled', 'true')
  })

  it('does not render the disabled tooltip wrapper when enabled', () => {
    renderCard(false)

    expect(screen.queryByRole('button', { name: 'Disabled tooltip' })).not.toBeInTheDocument()
  })

  it('prefetches the template group when the inspect action receives keyboard focus', async () => {
    const user = userEvent.setup()
    const prefetchFn = vi.fn()
    renderCard(false, prefetchFn)

    await user.tab()

    expect(prefetchFn).toHaveBeenCalledOnce()
  })

  it('passes the current shallow-updated query parameters to the collection page', async () => {
    window.history.replaceState(
      {},
      '',
      '/it/catalogo-e-service?tab=allEServices&keyword=initial&offset=9'
    )
    const router = createBrowserRouter([
      {
        path: '/it/catalogo-e-service',
        element: (
          <NuqsAdapter>
            <CardWithFilter />
          </NuqsAdapter>
        ),
      },
      { path: '/it/catalogo-e-service/:templateInstancesGroupId', element: <div>collection</div> },
    ])
    const user = userEvent.setup()
    const view = renderWithApplicationContext(<RouterProvider router={router} />, {})

    try {
      await user.click(screen.getByRole('button', { name: 'update-filter' }))
      await waitFor(() =>
        expect(window.location.search).toBe('?tab=allEServices&keyword=updated&offset=9')
      )
      await user.click(screen.getByRole('link', { name: 'list.inspectCollection' }))

      expect(await screen.findByText('collection')).toBeInTheDocument()
      expect(router.state.location.state).toEqual({
        [PARENT_QUERY_PARAMS_STATE_KEY]: 'tab=allEServices&keyword=updated&offset=9',
      })
    } finally {
      view.unmount()
      router.dispose()
      window.history.replaceState({}, '', '/')
    }
  })
})
