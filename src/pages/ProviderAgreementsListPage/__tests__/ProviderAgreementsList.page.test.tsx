import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v6'
import { AgreementQueries, AgreementServices } from '@/api/agreement'
import { queryClient } from '@/config/query-client'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { createMockAgreementListingItem } from '@/../__mocks__/data/agreement.mocks'
import ProviderAgreementsListPage from '../ProviderAgreementsList.page'

const defaultStates = ['ACTIVE', 'ARCHIVED', 'PENDING', 'SUSPENDED', 'REJECTED']
const originalUrl = window.location.href
const filteredSearchParams = new URLSearchParams({
  eservicesIds: 'eservice-id',
  consumersIds: 'consumer-id,second-consumer-id',
  states: 'ACTIVE,SUSPENDED',
  offset: '20',
}).toString()

const lastAgreementsQuery = () => {
  const calls = vi.mocked(AgreementQueries.getProducerAgreementsList).mock.calls
  return calls[calls.length - 1][0]
}

const renderPage = (searchParams = '') => {
  window.history.replaceState(null, '', `/it/erogazione/richieste?${searchParams}`)
  return renderWithApplicationContext(
    <BrowserRouter>
      <NuqsAdapter>
        <ProviderAgreementsListPage />
      </NuqsAdapter>
    </BrowserRouter>,
    { withReactQueryContext: true }
  )
}

describe('ProviderAgreementsListPage filters', () => {
  beforeEach(() => {
    queryClient.clear()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    mockUseJwt()
    vi.spyOn(AgreementQueries, 'getProducerAgreementsList')
    vi.spyOn(AgreementServices, 'getProducerAgreementsList').mockResolvedValue({
      results: [createMockAgreementListingItem()],
      pagination: { offset: 0, limit: 10, totalCount: 70 },
    })
    vi.spyOn(AgreementServices, 'getConsumers').mockResolvedValue({
      results: [
        { id: 'consumer-id', name: 'Registry consumer' },
        { id: 'second-consumer-id', name: 'Second consumer' },
      ],
      pagination: { offset: 0, limit: 50, totalCount: 2 },
    })
    vi.spyOn(AgreementServices, 'getProducerEServiceList').mockResolvedValue({
      results: [{ id: 'eservice-id', name: 'Registry service' }],
      pagination: { offset: 0, limit: 50, totalCount: 1 },
    })
  })

  afterEach(() => {
    queryClient.clear()
    vi.restoreAllMocks()
    window.history.replaceState(null, '', originalUrl)
  })

  it('uses the provider default states and pagination without filters', () => {
    renderPage()

    expect(screen.getByRole('combobox', { name: 'eserviceField.label' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'consumerField.label' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'statusField.label' })).toBeInTheDocument()
    expect(lastAgreementsQuery()).toEqual({ offset: 0, limit: 10, states: defaultStates })
  })

  it('reads multiple consumer IDs and states from the URL', async () => {
    renderPage(filteredSearchParams)

    await waitFor(() =>
      expect(AgreementServices.getProducerAgreementsList).toHaveBeenCalledWith({
        eservicesIds: ['eservice-id'],
        consumersIds: ['consumer-id', 'second-consumer-id'],
        states: ['ACTIVE', 'SUSPENDED'],
        offset: 20,
        limit: 10,
      })
    )
  })

  it('applies the selected e-service, consumer and state and resets pagination', async () => {
    const user = userEvent.setup()
    renderPage('offset=20')

    await user.click(screen.getByRole('combobox', { name: 'eserviceField.label' }))
    await user.click(await screen.findByRole('option', { name: 'Registry service' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('combobox', { name: 'consumerField.label' }))
    await user.click(await screen.findByRole('option', { name: 'Registry consumer' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('combobox', { name: 'statusField.label' }))
    await user.click(
      await screen.findByRole('option', { name: 'statusField.optionLabels.PENDING' })
    )
    await user.keyboard('{Escape}')

    expect(lastAgreementsQuery()).toEqual({ offset: 20, limit: 10, states: defaultStates })
    await user.click(screen.getByRole('button', { name: 'button' }))

    await waitFor(() =>
      expect(lastAgreementsQuery()).toEqual({
        eservicesIds: ['eservice-id'],
        consumersIds: ['consumer-id'],
        states: ['PENDING'],
        offset: 0,
        limit: 10,
      })
    )
    await waitFor(() => {
      const searchParams = new URLSearchParams(window.location.search)
      expect(searchParams.get('eservicesIds')).toBe('eservice-id')
      expect(searchParams.get('consumersIds')).toBe('consumer-id')
      expect(searchParams.get('states')).toBe('PENDING')
      expect(searchParams.has('offset')).toBe(false)
    })
  })

  it('uses default states and omits empty ID filters', () => {
    renderPage(new URLSearchParams({ eservicesIds: '', consumersIds: '', states: '' }).toString())

    expect(lastAgreementsQuery()).toEqual({ offset: 0, limit: 10, states: defaultStates })
  })

  it('restores the default states after clearing the state filter', async () => {
    const user = userEvent.setup()
    renderPage(
      new URLSearchParams({
        states: 'ACTIVE',
        offset: '20',
      }).toString()
    )
    expect(lastAgreementsQuery().states).toEqual(['ACTIVE'])

    await user.click(screen.getByRole('combobox', { name: 'statusField.label' }))
    await user.click(await screen.findByRole('option', { name: 'statusField.optionLabels.ACTIVE' }))
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'button' }))

    await waitFor(() =>
      expect(lastAgreementsQuery()).toEqual({ offset: 0, limit: 10, states: defaultStates })
    )
  })

  it('removes all filters and resets pagination when they are reset', async () => {
    const user = userEvent.setup()
    renderPage(filteredSearchParams)

    await user.click(screen.getByRole('button', { name: 'remove' }))

    await waitFor(() =>
      expect(lastAgreementsQuery()).toEqual({ offset: 0, limit: 10, states: defaultStates })
    )
    await waitFor(() => {
      const searchParams = new URLSearchParams(window.location.search)
      expect(searchParams.has('eservicesIds')).toBe(false)
      expect(searchParams.has('consumersIds')).toBe(false)
      expect(searchParams.has('states')).toBe(false)
      expect(searchParams.has('offset')).toBe(false)
    })
  })

  it.each([
    ['consumerField.label', 'getConsumers'],
    ['eserviceField.label', 'getProducerEServiceList'],
  ] as const)('searches %s options without applying a filter', async (label, service) => {
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByRole('combobox', { name: label }), 'Registry')

    await waitFor(() =>
      expect(AgreementServices[service]).toHaveBeenLastCalledWith({
        offset: 0,
        limit: 50,
        q: 'Registry',
      })
    )
    expect(lastAgreementsQuery()).toEqual({ offset: 0, limit: 10, states: defaultStates })
  })

  it('preserves filters when navigating pages and resets the offset when resizing', async () => {
    const user = userEvent.setup()
    renderPage(
      new URLSearchParams({
        consumersIds: 'consumer-id',
      }).toString()
    )

    const pagination = await screen.findByRole('navigation', { name: /pagination/i })
    await user.click(within(pagination).getByRole('button', { name: /next page/i }))
    await waitFor(() =>
      expect(lastAgreementsQuery()).toMatchObject({
        consumersIds: ['consumer-id'],
        offset: 10,
        limit: 10,
      })
    )
    await user.click(screen.getByRole('combobox', { name: 'Risultati per pagina' }))
    await user.click(await screen.findByRole('option', { name: '24' }))

    await waitFor(() =>
      expect(lastAgreementsQuery()).toMatchObject({
        consumersIds: ['consumer-id'],
        offset: 0,
        limit: 24,
      })
    )
  })
})
