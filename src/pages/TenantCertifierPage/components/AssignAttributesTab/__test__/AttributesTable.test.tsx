import type { RequesterCertifiedAttribute } from '@/api/api.generatedTypes'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import { screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it } from 'vitest'
import { AttributesTable } from '../AttributesTable'

const mockAttributes: Array<RequesterCertifiedAttribute> = [
  {
    tenantId: 'tenant-id-1',
    tenantName: 'Comune di Test 1',
    attributeId: 'attribute-id-1',
    attributeName: 'Codice ATECO 1',
    kind: 'CERTIFIED_DISCRETE',
    discreteValue: 123,
  },
  {
    tenantId: 'tenant-id-2',
    tenantName: 'Comune di Test 2',
    attributeId: 'attribute-id-2',
    attributeName: 'Codice ATECO 2',
    kind: 'CERTIFIED_DISCRETE',
    discreteValue: 456,
  },
]

describe('AttributesTable', () => {
  it('should render all columns with the attributes data', () => {
    renderWithApplicationContext(<AttributesTable attributes={mockAttributes} />, {
      withRouterContext: true,
    })

    expect(screen.getByRole('columnheader', { name: 'assigneeTenant' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'certifiedAttribute' })).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: 'certifiedDiscreteAttributeValue' })
    ).toBeInTheDocument()
    expect(screen.getByText('Comune di Test 1')).toBeInTheDocument()
    expect(screen.getByText('Codice ATECO 1')).toBeInTheDocument()
    expect(screen.getByText('123')).toBeInTheDocument()
    expect(screen.getByText('Comune di Test 2')).toBeInTheDocument()
    expect(screen.getByText('Codice ATECO 2')).toBeInTheDocument()
    expect(screen.getByText('456')).toBeInTheDocument()
  })

  it('should link each row to the attribute details page', () => {
    renderWithApplicationContext(<AttributesTable attributes={mockAttributes} />, {
      withRouterContext: true,
    })

    const links = screen.getAllByRole('link', { name: 'inspect' })
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', expect.stringContaining('attribute-id-1'))
  })

  it('should render the empty state when there are no attributes', () => {
    renderWithApplicationContext(<AttributesTable attributes={[]} />, { withRouterContext: true })

    expect(screen.getByText('noDataLabel')).toBeInTheDocument()
  })

  it('should not render the empty state while loading', () => {
    renderWithApplicationContext(<AttributesTable attributes={[]} isLoading />, {
      withRouterContext: true,
    })

    expect(screen.queryByText('noDataLabel')).not.toBeInTheDocument()
  })
})
