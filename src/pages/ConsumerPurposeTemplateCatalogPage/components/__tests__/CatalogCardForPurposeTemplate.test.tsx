import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { CatalogTenant, TenantKind } from '@/api/api.generatedTypes'
import { createMockCompactTenant } from '@/../__mocks__/data/tenant.mocks'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { CatalogCardForPurposeTemplate } from '../CatalogCardForPurposeTemplate'

const creator = createMockCompactTenant({ name: 'Template creator' })
const root = { id: 'root-id', name: 'Root organization' }
const aoo = { id: 'aoo-id', name: 'Parent AOO', subUnitType: 'AOO' as const }
const detailsPath = '/it/fruizione/catalogo-template-finalita/template-id'

const renderCard = (
  cardCreator: CatalogTenant = creator,
  targetTenantKind: TenantKind = 'PA',
  prefetchFn = vi.fn()
) =>
  renderWithApplicationContext(
    <CatalogCardForPurposeTemplate
      title="Template title"
      description="Template description"
      creator={cardCreator}
      targetTenantKind={targetTenantKind}
      prefetchFn={prefetchFn}
      to="SUBSCRIBE_PURPOSE_TEMPLATE_CATALOG_DETAILS"
      params={{ purposeTemplateId: 'template-id' }}
    />,
    { withRouterContext: true }
  )

describe('CatalogCardForPurposeTemplate', () => {
  beforeEach(() => {
    mockUseJwt()
  })

  it.each([
    {
      kind: 'PA',
      label: 'labelPA',
      creator,
      creatorLabel: creator.name,
      creatorVariant: 'caption-semibold',
      rootLabel: undefined,
    },
    {
      kind: 'PRIVATE',
      label: 'labelNotPA',
      creator,
      creatorLabel: creator.name,
      creatorVariant: 'caption-semibold',
      rootLabel: undefined,
    },
    {
      kind: 'GSP',
      label: 'labelNotPA',
      creator: { ...creator, subUnitType: 'AOO', parentTenants: [root] },
      creatorLabel: creator.name,
      creatorVariant: 'caption',
      rootLabel: root.name,
    },
    {
      kind: 'SCP',
      label: 'labelNotPA',
      creator: { ...creator, subUnitType: 'UO', parentTenants: [aoo, root] },
      creatorLabel: `${creator.name} - ${aoo.name}`,
      creatorVariant: 'caption',
      rootLabel: root.name,
    },
  ] satisfies Array<{
    kind: TenantKind
    label: string
    creator: CatalogTenant
    creatorLabel: string
    creatorVariant: 'caption' | 'caption-semibold'
    rootLabel: string | undefined
  }>)('renders the template and creator hierarchy for $kind', (testCase) => {
    renderCard(testCase.creator, testCase.kind)

    expect(screen.getByText('Template title')).toBeInTheDocument()
    expect(screen.getByText('Template description')).toBeInTheDocument()
    expect(screen.getByText(`targetTenantKind.${testCase.label}`)).toBeInTheDocument()
    expect(screen.getByText(testCase.creatorLabel)).toHaveClass(
      `MuiTypography-${testCase.creatorVariant}`
    )
    if (testCase.rootLabel) {
      expect(screen.getByText(testCase.rootLabel)).toHaveClass('MuiTypography-caption-semibold')
    } else {
      expect(screen.queryByText(root.name)).not.toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: 'actions.inspect' })).toHaveAttribute(
      'href',
      detailsPath
    )
  })

  it('prefetches on keyboard focus and opens the template details with Enter', async () => {
    const user = userEvent.setup()
    const prefetchFn = vi.fn()
    const { history } = renderCard(creator, 'PA', prefetchFn)
    const inspectLink = screen.getByRole('link', { name: 'actions.inspect' })

    expect(prefetchFn).not.toHaveBeenCalled()
    await user.tab()

    expect(inspectLink).toHaveFocus()
    expect(prefetchFn).toHaveBeenCalledTimes(1)
    await user.keyboard('{Enter}')

    expect(history.location.pathname).toBe(detailsPath)
  })
})
