import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import type { DelegationKind } from '@/api/api.generatedTypes'
import { EServiceQueries, EServiceServices } from '@/api/eservice'
import { queryClient } from '@/config/query-client'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import {
  createMockCompactEServiceCatalog,
  createMockEServiceProvider,
} from '../../../../../__mocks__/data/eservice.mocks'
import { DelegationCreateEServiceAutocomplete } from '../DelegationCreateEServiceAutocomplete'

function TestForm({
  delegationKind,
  onSubmit,
}: {
  delegationKind: DelegationKind
  onSubmit: (values: { eserviceId: string }) => void
}) {
  const form = useForm({ defaultValues: { eserviceId: '' } })

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <DelegationCreateEServiceAutocomplete delegationKind={delegationKind} />
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  )
}

describe('DelegationCreateEServiceAutocomplete', () => {
  beforeEach(() => {
    queryClient.clear()
    vi.spyOn(EServiceQueries, 'getProviderList')
    vi.spyOn(EServiceQueries, 'getCompactCatalogList')
    vi.spyOn(EServiceServices, 'getProviderList').mockResolvedValue({
      results: [
        createMockEServiceProvider({ id: 'e-1', name: 'E-service Alpha' }),
        createMockEServiceProvider({ id: 'e-2', name: 'E-service Beta' }),
      ],
      pagination: { offset: 0, limit: 50, totalCount: 2 },
    })
    vi.spyOn(EServiceServices, 'getCompactCatalogList').mockResolvedValue({
      results: [
        createMockCompactEServiceCatalog({
          id: 'e-1',
          name: 'E-service Alpha',
          producer: { id: 'p-1', name: 'Org 1' },
        }),
        createMockCompactEServiceCatalog({
          id: 'e-2',
          name: 'E-service Beta',
          producer: { id: 'p-2', name: 'Org 2' },
        }),
      ],
      pagination: { offset: 0, limit: 50, totalCount: 2 },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    queryClient.clear()
  })

  it.each([
    ['DELEGATED_PRODUCER', 'E-service Alpha', 'E-service Beta'],
    [
      'DELEGATED_CONSUMER',
      'E-service Alpha delegations.create.eserviceField.eserviceNameLabel Org 1',
      'E-service Beta delegations.create.eserviceField.eserviceNameLabel Org 2',
    ],
  ] as const)(
    'searches, selects and clears an e-service for %s',
    async (delegationKind, optionLabel, otherOptionLabel) => {
      const onSubmit = vi.fn()
      const user = userEvent.setup()
      renderWithApplicationContext(
        <TestForm delegationKind={delegationKind} onSubmit={onSubmit} />,
        { withReactQueryContext: true }
      )

      const query =
        delegationKind === 'DELEGATED_PRODUCER'
          ? EServiceQueries.getProviderList
          : EServiceQueries.getCompactCatalogList
      const input = screen.getByRole('combobox', {
        name: 'delegations.create.eserviceField.label',
      })

      await user.click(input)
      expect(await screen.findByRole('option', { name: optionLabel })).toBeVisible()
      expect(screen.getByRole('option', { name: otherOptionLabel })).toBeVisible()
      await user.type(input, 'Alpha')
      await waitFor(() =>
        expect(query).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'Alpha' }))
      )
      expect(screen.queryByRole('option', { name: otherOptionLabel })).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Clear the entered text' }))
      await waitFor(() =>
        expect(query).toHaveBeenLastCalledWith(expect.objectContaining({ q: '' }))
      )
      expect(await screen.findByRole('option', { name: otherOptionLabel })).toBeVisible()
      await user.type(input, 'Alpha')
      await waitFor(() =>
        expect(query).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'Alpha' }))
      )

      await user.click(screen.getByRole('option', { name: optionLabel }))
      expect(input).toHaveValue(optionLabel)
      await waitFor(() =>
        expect(query).toHaveBeenLastCalledWith(expect.objectContaining({ q: '' }))
      )
      await user.click(input)
      expect(await screen.findByRole('option', { name: otherOptionLabel })).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'Submit' }))
      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith({ eserviceId: 'e-1' }, expect.anything())
      )

      await user.click(screen.getByRole('button', { name: 'Clear the entered text' }))
      expect(input).toHaveValue('')
      await waitFor(() =>
        expect(query).toHaveBeenLastCalledWith(expect.objectContaining({ q: '' }))
      )
      await user.click(screen.getByRole('button', { name: 'Submit' }))
      await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
      expect(onSubmit).toHaveBeenCalledTimes(1)
    }
  )

  it('requests only eligible producer and consumer e-services', async () => {
    renderWithApplicationContext(
      <TestForm delegationKind="DELEGATED_PRODUCER" onSubmit={vi.fn()} />,
      { withReactQueryContext: true }
    )

    await waitFor(() =>
      expect(EServiceServices.getProviderList).toHaveBeenCalledWith({
        q: '',
        limit: 50,
        offset: 0,
        delegated: false,
        personalData: 'DEFINED',
        states: [
          'PUBLISHED',
          'DEPRECATED',
          'DRAFT',
          'SUSPENDED',
          'WAITING_FOR_APPROVAL',
          'ARCHIVING',
          'ARCHIVING_SUSPENDED',
        ],
      })
    )
    expect(EServiceServices.getCompactCatalogList).not.toHaveBeenCalled()
    expect(EServiceQueries.getCompactCatalogList).toHaveBeenCalledWith({
      q: '',
      limit: 50,
      offset: 0,
      states: ['PUBLISHED'],
      isConsumerDelegable: true,
    })
  })
})
