import React from 'react'
import type * as ReactI18next from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MIPaginationProps } from '@pagopa/mui-italia'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import {
  createMockAgreement,
  createMockAgreementListingItem,
} from '@/../__mocks__/data/agreement.mocks'
import { AgreementServices } from '@/api/agreement'
import { ProviderAgreementsTable } from '../ProviderAgreementsTable'

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactI18next>()),
  useTranslation: () => ({
    t: (key: string, options?: { name?: string; version?: string }) =>
      options?.name ? `${key} ${options.name} ${options.version}` : key,
    i18n: { language: 'it' },
  }),
}))

const agreement = createMockAgreementListingItem({
  eservice: { name: 'Registry service' },
  descriptor: { version: '2' },
  consumer: { name: 'Registry consumer' },
})

const renderTable = (agreements = [agreement], isLoading = false, pagination?: MIPaginationProps) =>
  renderWithApplicationContext(
    <>
      <h1 id="page-title">title</h1>
      <ProviderAgreementsTable
        agreements={agreements}
        isLoading={isLoading}
        pagination={pagination}
      />
    </>,
    { withRouterContext: true, withReactQueryContext: true }
  )

describe('ProviderAgreementsTable', () => {
  beforeEach(() => {
    mockUseJwt({ isAdmin: false })
  })

  it('renders every column and the corresponding agreement content', () => {
    renderTable()
    const table = within(screen.getByRole('table'))

    expect(table.getByRole('columnheader', { name: 'eserviceName' })).toBeInTheDocument()
    expect(table.getByRole('columnheader', { name: 'subscriberName' })).toBeInTheDocument()
    expect(table.getByRole('columnheader', { name: 'agreementStatus' })).toBeInTheDocument()
    expect(table.getByRole('cell', { name: 'eserviceName Registry service 2' })).toBeInTheDocument()
    expect(table.getByRole('cell', { name: 'Registry consumer' })).toBeInTheDocument()
    expect(table.getByRole('cell', { name: 'status.agreement.ACTIVE' })).toBeInTheDocument()
  })

  it.each([true, false])(
    'shows the consumer tooltip only when text is truncated (overflow: %s)',
    async (overflow) => {
      renderTable()
      const user = userEvent.setup()
      const consumer = screen.getByText('Registry consumer')
      Object.defineProperties(consumer, {
        scrollWidth: { value: overflow ? 200 : 100 },
        clientWidth: { value: 100 },
      })

      await user.hover(consumer)

      if (overflow) {
        expect(await screen.findByRole('tooltip')).toHaveTextContent('Registry consumer')
      } else {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
      }
    }
  )

  it('makes the truncated root tenant available through keyboard focus', async () => {
    renderTable([
      createMockAgreementListingItem({
        consumer: {
          name: 'Registry area',
          subUnitType: 'AOO',
          parentTenants: [{ id: 'root-id', name: 'Root administration' }],
        },
      }),
    ])
    const user = userEvent.setup()
    const root = screen.getByText('Root administration')
    Object.defineProperties(root, {
      scrollWidth: { value: 200 },
      clientWidth: { value: 100 },
    })

    await user.tab()
    expect(screen.getByText('Registry area')).toHaveFocus()
    await user.tab()
    expect(root).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Root administration')
  })
})

describe.each(['desktop', 'mobile'])('ProviderAgreementsTable on %s', (layout) => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    mockUseJwt()
    vi.spyOn(AgreementServices, 'getSingle').mockResolvedValue(createMockAgreement())
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: layout === 'mobile',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    )
  })

  afterEach(() => {
    vi.stubGlobal('matchMedia', originalMatchMedia)
    vi.restoreAllMocks()
  })

  it('exposes the named table and every column in the responsive layout', () => {
    renderTable()
    const table = within(
      screen.getByRole(layout === 'desktop' ? 'table' : 'group', { name: 'title' })
    )

    if (layout === 'desktop') {
      expect(
        table.getByRole('cell', { name: 'eserviceName Registry service 2' })
      ).toBeInTheDocument()
      expect(table.getByRole('cell', { name: 'Registry consumer' })).toBeInTheDocument()
      expect(table.getByRole('cell', { name: 'status.agreement.ACTIVE' })).toBeInTheDocument()
    } else {
      expect(table.getByRole('definition', { name: 'eserviceName' })).toHaveTextContent(
        'eserviceName Registry service 2'
      )
      expect(table.getByRole('definition', { name: 'subscriberName' })).toHaveTextContent(
        'Registry consumer'
      )
      expect(table.getByRole('definition', { name: 'agreementStatus' })).toHaveTextContent(
        'status.agreement.ACTIVE'
      )
    }
  })

  it.each([true, false])(
    'opens the correct agreement details by keyboard without row actions (admin: %s)',
    async (isAdmin) => {
      mockUseJwt({ isAdmin })
      const { history } = renderTable([
        createMockAgreementListingItem({
          id: 'agreement-to-inspect',
          consumer: { name: 'Registry consumer' },
        }),
      ])
      const user = userEvent.setup()
      const link = screen.getByRole('link', { name: 'inspect' })
      expect(link).toHaveAttribute('href', '/it/erogazione/richieste/agreement-to-inspect')
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'edit' })).not.toBeInTheDocument()
      await user.tab()
      expect(screen.getByText('Registry consumer')).toHaveFocus()
      await user.tab()
      expect(link).toHaveFocus()
      await user.keyboard('{Enter}')

      expect(history.location.pathname).toBe('/it/erogazione/richieste/agreement-to-inspect')
    }
  )

  it.each(['UO', 'AOO'] as const)(
    'renders the %s consumer hierarchy and its root tenant',
    (subUnitType) => {
      const parentTenants =
        subUnitType === 'UO'
          ? [
              { id: 'area-id', name: 'Registry area', subUnitType: 'AOO' as const },
              { id: 'root-id', name: 'Root administration' },
            ]
          : [{ id: 'root-id', name: 'Root administration' }]
      renderTable([
        createMockAgreementListingItem({
          consumer: { name: 'Registry unit', subUnitType, parentTenants },
        }),
      ])
      const consumer =
        layout === 'desktop'
          ? screen.getByRole('cell', {
              name:
                subUnitType === 'UO'
                  ? 'Registry unit - Registry area Root administration'
                  : 'Registry unit Root administration',
            })
          : screen.getByRole('definition', { name: 'subscriberName' })

      expect(
        within(consumer).getByText(
          subUnitType === 'UO' ? 'Registry unit - Registry area' : 'Registry unit'
        )
      ).toBeInTheDocument()
      expect(within(consumer).getByText('Root administration')).toBeInTheDocument()
    }
  )

  it('shows the entrusted-by-delegation label when the current organization is the delegator', () => {
    mockUseJwt({ jwt: { organizationId: 'delegator-id' } })
    renderTable([
      createMockAgreementListingItem({
        delegation: {
          id: 'delegation-id',
          delegator: { id: 'delegator-id', name: 'Delegator' },
          delegate: { id: 'delegate-id', name: 'Delegate' },
        },
      }),
    ])

    expect(screen.getByText('label.delegator')).toBeInTheDocument()
  })

  it('shows the received-by-delegation label when the current organization is the delegate', () => {
    mockUseJwt({ jwt: { organizationId: 'delegate-id' } })
    renderTable([
      createMockAgreementListingItem({
        delegation: {
          id: 'delegation-id',
          delegator: { id: 'delegator-id', name: 'Delegator' },
          delegate: { id: 'delegate-id', name: 'Delegate' },
        },
      }),
    ])

    expect(screen.getByText('label.delegate')).toBeInTheDocument()
  })

  it('uses the generic delegation label when the current organization matches neither party', () => {
    renderTable([
      createMockAgreementListingItem({
        delegation: {
          id: 'delegation-id',
          delegator: { id: 'delegator-id', name: 'Delegator' },
          delegate: { id: 'delegate-id', name: 'Delegate' },
        },
      }),
    ])

    expect(screen.getByText('label.default')).toBeInTheDocument()
  })

  it('renders the current page and forwards page navigation', async () => {
    const onChange = vi.fn()
    renderTable([agreement], false, {
      page: 2,
      count: 3,
      onChange,
      getItemAriaLabel: (type, page) => (type === 'page' ? `page ${page}` : type),
    })
    const user = userEvent.setup()
    const pagination = within(screen.getByRole('navigation'))

    expect(pagination.getByRole('button', { name: 'page 2', current: true })).toBeInTheDocument()
    await user.click(pagination.getByRole('button', { name: 'next' }))
    expect(onChange).toHaveBeenLastCalledWith(expect.anything(), 3)
    await user.click(pagination.getByRole('button', { name: 'previous' }))
    expect(onChange).toHaveBeenLastCalledWith(expect.anything(), 1)
  })

  it('renders the page-size choices and forwards the selected limit', async () => {
    const onLimitChange = vi.fn()
    renderTable([agreement], false, {
      page: 1,
      count: 3,
      itemsPerPageOptions: {
        label: 'itemsPerPage',
        limit: 10,
        options: [10, 24, 36],
        onLimitChange,
      },
    })
    const user = userEvent.setup()
    const select = screen.getByRole('combobox', { name: 'itemsPerPage' })

    expect(select).toHaveTextContent('10')
    await user.click(select)
    const options = within(screen.getByRole('listbox'))
    expect(options.getByRole('option', { name: '10' })).toBeInTheDocument()
    expect(options.getByRole('option', { name: '36' })).toBeInTheDocument()
    await user.click(options.getByRole('option', { name: '24' }))

    expect(onLimitChange).toHaveBeenCalledWith(24)
  })

  it('shows the shared no-results message without row navigation', () => {
    renderTable([], false, { page: 1, count: 3 })

    expect(screen.getByText('noDataLabel')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('announces loading without showing no-results or row navigation', () => {
    renderTable([], true, { page: 1, count: 3 })

    expect(
      screen.getByRole(layout === 'desktop' ? 'table' : 'group', { name: 'title' })
    ).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('noDataLabel')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})
