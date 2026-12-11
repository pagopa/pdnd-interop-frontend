import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { AxiosHeaders } from 'axios'
import { PurposeTemplateServices } from '@/api/purposeTemplate/purposeTemplate.services'
import { EServiceServices } from '@/api/eservice'
import { queryClient } from '@/config/query-client'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import ConsumerPurposeTemplateCatalogPage from '../ConsumerPurposeTemplateCatalog.page'

const initialFilters = {
  q: 'Registry',
  creatorIds: 'creator-1',
  eserviceIds: 'eservice-1',
  targetTenantKind: 'PA',
}

const initialPayload = {
  q: 'Registry',
  creatorIds: ['creator-1'],
  eserviceIds: ['eservice-1'],
  targetTenantKind: 'PA',
}

const renderPage = (searchParams = '') => {
  window.history.replaceState(null, '', `/it/fruizione/catalogo-template-finalita?${searchParams}`)
  return renderWithApplicationContext(
    <BrowserRouter>
      <NuqsAdapter>
        <ConsumerPurposeTemplateCatalogPage />
      </NuqsAdapter>
    </BrowserRouter>,
    { withReactQueryContext: true }
  )
}

describe('ConsumerPurposeTemplateCatalogPage filters and pagination', () => {
  beforeEach(() => {
    queryClient.clear()
    mockUseJwt()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    const pagination = { offset: 0, limit: 50, totalCount: 1 }
    vi.spyOn(PurposeTemplateServices, 'getPublishedPurposeTemplateCreators').mockResolvedValue({
      data: { results: [{ id: 'creator-1', name: 'Registry creator' }], pagination },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: { headers: new AxiosHeaders() },
    })
    vi.spyOn(EServiceServices, 'getCompactCatalogList').mockResolvedValue({
      results: [
        {
          id: 'eservice-1',
          name: 'Registry service',
          producer: { id: 'producer-1', name: 'Registry provider' },
        },
      ],
      pagination,
    })
    vi.spyOn(PurposeTemplateServices, 'getCatalogPurposeTemplates').mockImplementation(
      async (params) => ({
        results: [
          {
            id: 'template-1',
            purposeTitle: `Template ${params.offset}/${params.limit}`,
            purposeDescription: 'Template description',
            targetTenantKind: 'PA',
            creator: { id: 'creator-1', name: 'Registry creator' },
          },
        ],
        pagination: { ...params, totalCount: 48 },
      })
    )
  })

  afterEach(() => {
    queryClient.clear()
    window.history.replaceState(null, '', '/')
    vi.restoreAllMocks()
  })

  it('omits empty filters and loads the initial page with 6 results per page', async () => {
    renderPage()

    expect(await screen.findByText('Template 0/6')).toBeInTheDocument()
    expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
      limit: 6,
      offset: 0,
    })
  })

  it('reads pre-populated filters and maps option labels to IDs', async () => {
    renderPage(new URLSearchParams(initialFilters).toString())

    await waitFor(() =>
      expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
        ...initialPayload,
        limit: 6,
        offset: 0,
      })
    )
    expect(screen.getByRole('textbox', { name: 'nameField.label' })).toHaveValue('Registry')
    expect(screen.getByLabelText('targetTenantKindField.label')).toHaveValue(
      'targetTenantKindField.values.labelPA'
    )
  })

  it.each([
    {
      field: 'creatorField.label',
      option: 'Registry creator',
      payload: { creatorIds: ['creator-1'] },
    },
    {
      field: 'eserviceField.label',
      option: 'Registry service',
      payload: { eserviceIds: ['eservice-1'] },
    },
    {
      field: 'targetTenantKindField.label',
      option: 'targetTenantKindField.values.labelNotPA',
      payload: { targetTenantKind: 'PRIVATE' },
    },
  ])('applies $field and returns to the first page', async ({ field, option, payload }) => {
    renderPage('offset=24')
    const user = userEvent.setup()
    expect(await screen.findByText('Template 24/6')).toBeInTheDocument()

    await user.click(screen.getByLabelText(field))
    await user.click(await screen.findByRole('option', { name: option }))
    await user.keyboard('{Escape}')
    expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
      limit: 6,
      offset: 24,
    })
    await user.click(screen.getByRole('button', { name: 'button' }))

    await waitFor(() =>
      expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
        ...payload,
        limit: 6,
        offset: 0,
      })
    )
    await waitFor(() => {
      const searchParams = new URLSearchParams(window.location.search)
      expect(searchParams.has('offset')).toBe(false)
      expect(searchParams.get(Object.keys(payload)[0])).toBe(Object.values(payload)[0].toString())
    })
  })

  it('applies a title search with Enter and returns to the first page', async () => {
    renderPage('offset=24')
    const user = userEvent.setup()
    await user.type(screen.getByRole('textbox', { name: 'nameField.label' }), 'Registry')
    await user.keyboard('{Enter}')

    await waitFor(() =>
      expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
        q: 'Registry',
        limit: 6,
        offset: 0,
      })
    )
  })

  it('omits a cleared multi-value filter while retaining the others', async () => {
    renderPage(new URLSearchParams(initialFilters).toString())
    const user = userEvent.setup()
    await user.click(screen.getByLabelText('eserviceField.label'))
    await user.click(
      await screen.findByRole('option', { name: 'Registry service', selected: true })
    )
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'button' }))

    await waitFor(() =>
      expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
        q: 'Registry',
        creatorIds: ['creator-1'],
        targetTenantKind: 'PA',
        limit: 6,
        offset: 0,
      })
    )
  })

  it.each([0, 24])('resets filters from offset %s', async (offset) => {
    renderPage(new URLSearchParams({ ...initialFilters, offset: String(offset) }).toString())
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'remove' }))

    await waitFor(() =>
      expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
        limit: 6,
        offset: 0,
      })
    )
  })

  it.each([
    { field: 'creatorField.label', isCreator: true, extra: {} },
    { field: 'eserviceField.label', isCreator: false, extra: { states: ['PUBLISHED'] } },
  ])(
    'searches dynamic options for $field without applying a filter',
    async ({ field, isCreator, extra }) => {
      renderPage()
      const user = userEvent.setup()
      await user.type(screen.getByLabelText(field), 'Registry')

      await waitFor(() =>
        expect(
          isCreator
            ? PurposeTemplateServices.getPublishedPurposeTemplateCreators
            : EServiceServices.getCompactCatalogList
        ).toHaveBeenLastCalledWith({ q: 'Registry', offset: 0, limit: 50, ...extra })
      )
      expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
        limit: 6,
        offset: 0,
      })
    }
  )

  it('changes page through the paginator', async () => {
    renderPage()
    const user = userEvent.setup()
    const pagination = await screen.findByRole('navigation', { name: 'pagination navigation' })

    await user.click(within(pagination).getByRole('button', { name: /2/ }))

    expect(await screen.findByText('Template 6/6')).toBeInTheDocument()
  })

  it('offers 6, 9, 12, 15, 18, and 21 results per page and resets the page when changing size', async () => {
    renderPage('offset=24')
    const user = userEvent.setup()
    expect(await screen.findByText('Template 24/6')).toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'Risultati per pagina' }))
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      '6',
      '9',
      '12',
      '15',
      '18',
      '21',
    ])
    await user.click(screen.getByRole('option', { name: '15' }))

    expect(await screen.findByText('Template 0/15')).toBeInTheDocument()
    expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
      limit: 15,
      offset: 0,
    })
  })

  it('omits a cleared title while retaining the other filters', async () => {
    renderPage(new URLSearchParams(initialFilters).toString())
    const user = userEvent.setup()
    await user.clear(screen.getByRole('textbox', { name: 'nameField.label' }))
    await user.click(screen.getByRole('button', { name: 'button' }))

    await waitFor(() =>
      expect(PurposeTemplateServices.getCatalogPurposeTemplates).toHaveBeenLastCalledWith({
        creatorIds: ['creator-1'],
        eserviceIds: ['eservice-1'],
        targetTenantKind: 'PA',
        limit: 6,
        offset: 0,
      })
    )
  })

  it('renders the empty catalog without page navigation', async () => {
    vi.mocked(PurposeTemplateServices.getCatalogPurposeTemplates).mockResolvedValue({
      results: [],
      pagination: { offset: 0, limit: 6, totalCount: 0 },
    })
    renderPage()

    expect(await screen.findByText('noDataLabel')).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'pagination navigation' })
    ).not.toBeInTheDocument()
  })
})
