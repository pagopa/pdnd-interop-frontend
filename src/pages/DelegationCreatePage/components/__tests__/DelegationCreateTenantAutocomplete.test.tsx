import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { queryOptions } from '@tanstack/react-query'
import { FormProvider, useForm } from 'react-hook-form'
import type { DelegationKind, GetTenantsParams, Tenants } from '@/api/api.generatedTypes'
import { TenantQueries } from '@/api/tenant'
import { queryClient } from '@/config/query-client'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import { DelegationCreateTenantAutocomplete } from '../DelegationCreateTenantAutocomplete'

const tenants = [
  { id: 'organizationId', name: 'Current organization' },
  {
    id: 'delegate-id',
    name: 'Office',
    subUnitType: 'UO' as const,
    parentTenants: [
      { id: 'area-id', name: 'Area', subUnitType: 'AOO' as const },
      { id: 'root-id', name: 'Organization' },
    ],
  },
  { id: 'other-id', name: 'Other organization' },
]

function TestForm({
  delegationKind,
  onSubmit,
}: {
  delegationKind: DelegationKind
  onSubmit: (values: { delegateId: string }) => void
}) {
  const form = useForm({ defaultValues: { delegateId: '' } })

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <DelegationCreateTenantAutocomplete delegationKind={delegationKind} />
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  )
}

describe('DelegationCreateTenantAutocomplete', () => {
  beforeEach(() => {
    queryClient.clear()
    mockUseJwt()
    vi.spyOn(TenantQueries, 'getTenants').mockImplementation((params: GetTenantsParams) =>
      queryOptions({
        queryKey: ['test-tenants', params],
        queryFn: async (): Promise<Tenants> => ({
          results: tenants,
          pagination: { offset: 0, limit: 50, totalCount: tenants.length },
        }),
      })
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    queryClient.clear()
  })

  it.each([
    ['DELEGATED_CONSUMER', 'consumer'],
    ['DELEGATED_PRODUCER', 'provider'],
  ] as const)(
    'searches eligible tenants and submits the selected id for %s',
    async (delegationKind, labelKind) => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      renderWithApplicationContext(
        <TestForm delegationKind={delegationKind} onSubmit={onSubmit} />,
        { withReactQueryContext: true }
      )

      const input = screen.getByRole('combobox', {
        name: `delegations.create.delegateField.${labelKind}.label`,
      })
      await user.click(input)
      expect(await screen.findByRole('option', { name: 'Other organization' })).toBeVisible()
      expect(screen.queryByRole('option', { name: 'Current organization' })).not.toBeInTheDocument()

      await user.type(input, 'Office')
      await waitFor(() =>
        expect(TenantQueries.getTenants).toHaveBeenLastCalledWith({
          name: 'Office',
          limit: 50,
          features: [delegationKind],
        })
      )
      await user.click(screen.getByRole('option', { name: 'Office - Area Organization' }))
      expect(input).toHaveValue('Office - Area - Organization')

      await waitFor(() =>
        expect(TenantQueries.getTenants).toHaveBeenLastCalledWith({
          name: '',
          limit: 50,
          features: [delegationKind],
        })
      )
      await user.click(input)
      expect(screen.getByRole('option', { name: 'Other organization' })).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'Submit' }))
      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith({ delegateId: 'delegate-id' }, expect.anything())
      )
    }
  )

  it('requires a delegate before submitting', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    renderWithApplicationContext(
      <TestForm delegationKind="DELEGATED_CONSUMER" onSubmit={onSubmit} />,
      { withReactQueryContext: true }
    )

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(
        screen.getByRole('combobox', {
          name: 'delegations.create.delegateField.consumer.label',
        })
      ).toHaveAttribute('aria-invalid', 'true')
    )
  })
})
