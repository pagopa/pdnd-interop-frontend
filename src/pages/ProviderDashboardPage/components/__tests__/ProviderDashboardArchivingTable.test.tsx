import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProducerServices } from '@/api/producer'
import type { MonitoringArchiving, MonitoringArchivingRow } from '@/api/api.generatedTypes'
import { queryClient } from '@/config/query-client'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { ProviderDashboardArchivingTable } from '../ProviderDashboardArchivingTable'

const archivingResponse = (results: MonitoringArchivingRow[]): MonitoringArchiving => ({
  results,
  pagination: { offset: 0, limit: 5, totalCount: results.length },
})

const renderTable = () =>
  renderWithApplicationContext(<ProviderDashboardArchivingTable />, {
    withRouterContext: true,
    withReactQueryContext: true,
  })

describe('ProviderDashboardArchivingTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryClient.clear()
    queryClient.setDefaultOptions({ queries: { retry: false } })
    mockUseJwt({ currentRoles: ['admin'] })
    vi.spyOn(ProducerServices, 'getDashboardArchiving')
  })

  it('shows loading status component and requests the first page', async () => {
    vi.mocked(ProducerServices.getDashboardArchiving).mockReturnValue(new Promise(() => undefined))

    renderTable()

    expect(screen.getByRole('status', { name: 'loading' })).toBeInTheDocument()
    expect(ProducerServices.getDashboardArchiving).toHaveBeenCalledWith({
      offset: 0,
      limit: 5,
    })
  })

  it('shows the empty state', async () => {
    vi.mocked(ProducerServices.getDashboardArchiving).mockResolvedValue(archivingResponse([]))

    renderTable()

    expect(await screen.findByText('empty')).toBeInTheDocument()
  })

  it('shows an error and retries the request', async () => {
    const user = userEvent.setup()
    vi.mocked(ProducerServices.getDashboardArchiving)
      .mockRejectedValueOnce(new Error('archiving unavailable'))
      .mockResolvedValueOnce(archivingResponse([]))

    renderTable()

    expect(await screen.findByText('loadError')).toBeInTheDocument()
    const retry = screen.getByRole('button', { name: 'retry' })
    await user.click(retry)

    expect(await screen.findByText('empty')).toBeInTheDocument()
    expect(ProducerServices.getDashboardArchiving).toHaveBeenCalledTimes(2)
  })
})
