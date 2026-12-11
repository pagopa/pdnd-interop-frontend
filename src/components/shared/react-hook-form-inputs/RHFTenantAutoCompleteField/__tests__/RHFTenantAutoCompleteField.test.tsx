import React from 'react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import type { CompactOrganization, CompactTenant } from '@/api/api.generatedTypes'
import type { TenantAutocompleteFilterFieldOptions } from '@/types/filters.types'
import { FilterField } from '@/components/shared/Filters/FilterField'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import { RHFTenantAutoCompleteField } from '..'

type FormValues = {
  tenantIds: string[]
}

const tenants: CompactTenant[] = [
  {
    id: 'direzione-mobilita-id',
    name: 'Direzione Mobilità',
    logoUrl: 'https://example.test/milano.png',
    subUnitType: 'AOO',
    parentTenants: [{ id: 'comune-milano-id', name: 'Comune di Milano' }],
  },
  {
    id: 'ufficio-permessi-id',
    name: 'Ufficio permessi ZTL',
    subUnitType: 'UO',
    parentTenants: [
      {
        id: 'direzione-mobilita-id',
        name: 'Direzione Mobilità',
        subUnitType: 'AOO',
      },
      { id: 'comune-milano-id', name: 'Comune di Milano' },
    ],
  },
  {
    id: 'pagopa-id',
    name: 'PagoPA S.p.A.',
  },
]

const organization: CompactOrganization = {
  id: 'organization-id',
  name: 'Ufficio cultura',
  kind: 'PA',
  subUnitType: 'UO',
  parentTenants: [
    { id: 'area-id', name: 'Direzione cultura', subUnitType: 'AOO' },
    { id: 'root-id', name: 'Comune di Milano' },
  ],
}

function TestForm({
  children,
  defaultValues = { tenantIds: [] },
  onSubmit = vi.fn(),
}: {
  children: React.ReactNode
  defaultValues?: FormValues
  onSubmit?: (values: FormValues) => void
}) {
  const form = useForm<FormValues>({ defaultValues })

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {children}
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  )
}

function ResetActions() {
  const { reset } = useFormContext<FormValues>()

  return (
    <>
      <button type="button" onClick={() => reset({ tenantIds: [] })}>
        Clear tenants
      </button>
      <button type="button" onClick={() => reset({ tenantIds: ['ufficio-permessi-id'] })}>
        Replace tenant
      </button>
    </>
  )
}

describe('RHFTenantAutoCompleteField', () => {
  it('shows only the tenant name when subUnitType is undefined', async () => {
    const user = userEvent.setup()

    renderWithApplicationContext(
      <TestForm>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={[tenants[2]]}
          multiple
        />
      </TestForm>,
      {}
    )

    await user.click(screen.getByRole('combobox', { name: 'Cerca per erogatore' }))

    const option = screen.getByRole('option', { name: 'PagoPA S.p.A.' })
    expect(within(option).getAllByText('PagoPA S.p.A.', { selector: 'span' })).toHaveLength(1)
  })

  it('shows the UO with its AOO (separated by a dash) in the title and the rootTenant in the caption', async () => {
    const user = userEvent.setup()

    renderWithApplicationContext(
      <TestForm>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={[tenants[1]]}
          multiple
        />
      </TestForm>,
      {}
    )

    await user.click(screen.getByRole('combobox', { name: 'Cerca per erogatore' }))

    const option = screen.getByRole('option', {
      name: 'Ufficio permessi ZTL - Direzione Mobilità Comune di Milano',
    })
    expect(
      within(option).getByText('Ufficio permessi ZTL - Direzione Mobilità', {
        selector: 'span',
      })
    ).toBeInTheDocument()
    expect(within(option).getByText('Comune di Milano')).toBeInTheDocument()
  })

  it('renders tenant options with hierarchy and a tenant logo', async () => {
    const user = userEvent.setup()

    renderWithApplicationContext(
      <TestForm>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={tenants}
          multiple
        />
      </TestForm>,
      {}
    )

    await user.click(screen.getByRole('combobox', { name: 'Cerca per erogatore' }))

    expect(
      screen.getByRole('option', {
        name: 'Direzione Mobilità Comune di Milano',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('option', {
        name: 'Ufficio permessi ZTL - Direzione Mobilità Comune di Milano',
      })
    ).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'PagoPA S.p.A.' })).toBeInTheDocument()
  })

  it('selects multiple tenants and submits their ids', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const onValueChange = vi.fn()

    renderWithApplicationContext(
      <TestForm onSubmit={onSubmit}>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={tenants}
          multiple
          onValueChange={onValueChange}
        />
      </TestForm>,
      {}
    )

    const input = screen.getByRole('combobox', { name: 'Cerca per erogatore' })
    await user.click(input)
    await user.click(
      screen.getByRole('option', {
        name: 'Direzione Mobilità Comune di Milano',
      })
    )
    await user.keyboard('{ArrowDown}')
    await user.click(screen.getByRole('option', { name: 'PagoPA S.p.A.' }))

    expect(screen.getByRole('button', { name: 'Delete 2' })).toBeInTheDocument()
    expect(onValueChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: 'direzione-mobilita-id', name: 'Direzione Mobilità' }),
      expect.objectContaining({ id: 'pagopa-id', name: 'PagoPA S.p.A.' }),
    ])

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled()
    })
    expect(onSubmit.mock.calls[0][0]).toEqual({
      tenantIds: ['direzione-mobilita-id', 'pagopa-id'],
    })
  })

  it('accepts organizations and tenants together in filter fields', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const field: TenantAutocompleteFilterFieldOptions = {
      type: 'autocomplete-tenant-multiple',
      name: 'tenantIds',
      label: 'Cerca per erogatore',
      options: [organization, tenants[2]],
    }

    renderWithApplicationContext(
      <TestForm onSubmit={onSubmit}>
        <FilterField field={field} />
      </TestForm>,
      {}
    )

    await user.click(screen.getByRole('combobox', { name: field.label }))
    await user.click(
      screen.getByRole('option', { name: 'Ufficio cultura - Direzione cultura Comune di Milano' })
    )
    await user.keyboard('{ArrowDown}')
    await user.click(screen.getByRole('option', { name: 'PagoPA S.p.A.' }))
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() =>
      expect(onSubmit.mock.calls[0][0]).toEqual({
        tenantIds: ['organization-id', 'pagopa-id'],
      })
    )
  })

  it('reconciles a preselected tenant when its option arrives asynchronously', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const { rerender } = renderWithApplicationContext(
      <TestForm defaultValues={{ tenantIds: ['pagopa-id'] }} onSubmit={onSubmit}>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={[]}
          multiple
        />
      </TestForm>,
      {}
    )

    expect(screen.getByRole('button', { name: 'Delete 1' })).toBeInTheDocument()

    rerender(
      <TestForm defaultValues={{ tenantIds: ['pagopa-id'] }} onSubmit={onSubmit}>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={[tenants[2]]}
          multiple
        />
      </TestForm>
    )

    const input = screen.getByRole('combobox', { name: 'Cerca per erogatore' })
    await user.click(input)

    const option = await screen.findByRole('option', { name: 'PagoPA S.p.A.' })
    expect(option).toHaveAttribute('aria-selected', 'true')

    await user.click(option)
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    // After clicking submit, the form should have cleared the tenantIds because the selected option was removed.
    await waitFor(() => expect(onSubmit.mock.calls.at(-1)?.[0]).toEqual({ tenantIds: [] }))
  })

  it('keeps selected tenants when search options change', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const onValueChange = vi.fn()
    const { rerender } = renderWithApplicationContext(
      <TestForm defaultValues={{ tenantIds: ['direzione-mobilita-id'] }} onSubmit={onSubmit}>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={[tenants[0]]}
          multiple
          onValueChange={onValueChange}
        />
      </TestForm>,
      {}
    )

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Delete 1' })).toBeInTheDocument()
    )

    rerender(
      <TestForm defaultValues={{ tenantIds: ['direzione-mobilita-id'] }} onSubmit={onSubmit}>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={[tenants[2]]}
          multiple
          onValueChange={onValueChange}
        />
      </TestForm>
    )

    const input = screen.getByRole('combobox', { name: 'Cerca per erogatore' })
    await user.click(input)
    await user.click(await screen.findByRole('option', { name: 'PagoPA S.p.A.' }))

    expect(screen.getByRole('button', { name: 'Delete 2' })).toBeInTheDocument()
    expect(onValueChange).toHaveBeenLastCalledWith([tenants[0], tenants[2]])

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() =>
      expect(onSubmit.mock.calls.at(-1)?.[0]).toEqual({
        tenantIds: ['direzione-mobilita-id', 'pagopa-id'],
      })
    )
  })

  it('synchronizes clearing and same-length replacements from form.reset', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    renderWithApplicationContext(
      <TestForm defaultValues={{ tenantIds: ['pagopa-id'] }} onSubmit={onSubmit}>
        <RHFTenantAutoCompleteField
          name="tenantIds"
          label="Cerca per erogatore"
          options={tenants}
          multiple
        />
        <ResetActions />
      </TestForm>,
      {}
    )

    await user.click(screen.getByRole('button', { name: 'Replace tenant' }))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Delete 1' })).toBeInTheDocument()
    )
    const input = screen.getByRole('combobox', { name: 'Cerca per erogatore' })
    await user.click(input)
    expect(
      screen.getByRole('option', {
        name: 'Ufficio permessi ZTL - Direzione Mobilità Comune di Milano',
      })
    ).toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() =>
      expect(onSubmit.mock.calls.at(-1)?.[0]).toEqual({ tenantIds: ['ufficio-permessi-id'] })
    )

    await user.click(screen.getByRole('button', { name: 'Clear tenants' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Delete 1' })).not.toBeInTheDocument()
    )
    await user.click(input)
    expect(
      screen.getByRole('option', {
        name: 'Ufficio permessi ZTL - Direzione Mobilità Comune di Milano',
      })
    ).toHaveAttribute('aria-selected', 'false')

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(onSubmit.mock.calls.at(-1)?.[0]).toEqual({ tenantIds: [] }))
  })

  describe('single selection', () => {
    function SingleForm({
      defaultValue = null,
      onSubmit = vi.fn(),
      handleFiltering,
      options = tenants,
      onValueChange,
    }: {
      defaultValue?: string | null
      onSubmit?: (values: { tenantId: string | null }) => void
      handleFiltering?: React.ComponentProps<typeof RHFTenantAutoCompleteField>['handleFiltering']
      options?: Array<CompactTenant | CompactOrganization>
      onValueChange?: React.ComponentProps<typeof RHFTenantAutoCompleteField>['onValueChange']
    }) {
      const form = useForm<{ tenantId: string | null }>({
        defaultValues: { tenantId: defaultValue },
      })
      return (
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <RHFTenantAutoCompleteField
              name="tenantId"
              label="Cerca per erogatore"
              options={options}
              multiple={false}
              handleFiltering={handleFiltering}
              onValueChange={onValueChange}
            />
            <button type="submit">Submit</button>
            <button type="button" onClick={() => form.reset({ tenantId: 'direzione-mobilita-id' })}>
              Reset tenant
            </button>
          </form>
        </FormProvider>
      )
    }

    it('selects a single tenant and submits its id', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      renderWithApplicationContext(<SingleForm onSubmit={onSubmit} />, {})

      await user.click(screen.getByRole('combobox', { name: 'Cerca per erogatore' }))
      await user.click(screen.getByRole('option', { name: 'PagoPA S.p.A.' }))

      expect(screen.getByRole('combobox', { name: 'Cerca per erogatore' })).toHaveValue(
        'PagoPA S.p.A.'
      )

      await user.click(screen.getByRole('button', { name: 'Submit' }))
      await waitFor(() => expect(onSubmit.mock.calls[0][0]).toEqual({ tenantId: 'pagopa-id' }))
    })

    it('selects a compact organization and preserves its data', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      const onValueChange = vi.fn()
      renderWithApplicationContext(
        <SingleForm options={[organization]} onSubmit={onSubmit} onValueChange={onValueChange} />,
        {}
      )

      const input = screen.getByRole('combobox', { name: 'Cerca per erogatore' })
      await user.click(input)
      await user.click(
        screen.getByRole('option', { name: 'Ufficio cultura - Direzione cultura Comune di Milano' })
      )
      expect(input).toHaveValue('Ufficio cultura - Direzione cultura - Comune di Milano')
      expect(onValueChange).toHaveBeenCalledWith(organization)

      await user.click(screen.getByRole('button', { name: 'Submit' }))
      await waitFor(() =>
        expect(onSubmit.mock.calls[0][0]).toEqual({ tenantId: 'organization-id' })
      )
    })

    it('displays an organization logo when provided', async () => {
      const user = userEvent.setup()
      const organizationWithLogo = {
        ...organization,
        selfcareId: 'selfcare-id',
      }
      renderWithApplicationContext(<SingleForm options={[organizationWithLogo]} />, {})

      await user.click(screen.getByRole('combobox', { name: 'Cerca per erogatore' }))
      const option = screen.getByRole('option', {
        name: 'Ufficio cultura - Direzione cultura Comune di Milano',
      })
      expect(within(option).getByRole('img', { hidden: true })).toHaveAttribute(
        'src',
        expect.stringContaining('/institutions/selfcare-id/logo.png')
      )
    })

    it('replaces the previous selection instead of adding to it', async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()
      renderWithApplicationContext(<SingleForm defaultValue="pagopa-id" onSubmit={onSubmit} />, {})

      await waitFor(() =>
        expect(screen.getByRole('combobox', { name: 'Cerca per erogatore' })).toHaveValue(
          'PagoPA S.p.A.'
        )
      )

      await user.clear(screen.getByRole('combobox', { name: 'Cerca per erogatore' }))
      await user.click(screen.getByRole('option', { name: 'Direzione Mobilità Comune di Milano' }))
      expect(screen.queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Submit' }))
      await waitFor(() =>
        expect(onSubmit.mock.calls.at(-1)?.[0]).toEqual({ tenantId: 'direzione-mobilita-id' })
      )
    })

    it('shows all options after selection but filters text typed by the user', async () => {
      const user = userEvent.setup()
      renderWithApplicationContext(<SingleForm />, {})

      const input = screen.getByRole('combobox', { name: 'Cerca per erogatore' })
      await user.click(input)
      await user.click(screen.getByRole('option', { name: 'PagoPA S.p.A.' }))
      await user.click(input)
      expect(screen.getAllByRole('option')).toHaveLength(3)

      await user.clear(input)
      await user.type(input, 'PagoPA S.p.A.')
      expect(screen.getAllByRole('option')).toHaveLength(1)
      expect(screen.getByRole('option', { name: 'PagoPA S.p.A.' })).toBeVisible()

      await user.clear(input)
      await user.type(input, 'MOBILITA')
      expect(screen.queryAllByRole('option')).toHaveLength(0)

      await user.clear(input)
      await user.type(input, 'MOBILITÀ')
      expect(screen.getAllByRole('option')).toHaveLength(2)
      expect(
        screen.getByRole('option', { name: 'Direzione Mobilità Comune di Milano' })
      ).toBeVisible()
      expect(
        screen.getByRole('option', {
          name: 'Ufficio permessi ZTL - Direzione Mobilità Comune di Milano',
        })
      ).toBeVisible()

      await user.clear(input)
      await user.type(input, 'nessun risultato')
      expect(screen.queryAllByRole('option')).toHaveLength(0)
    })

    it('shows all options after a form reset selects another tenant', async () => {
      const user = userEvent.setup()
      renderWithApplicationContext(<SingleForm defaultValue="pagopa-id" />, {})

      await user.click(screen.getByRole('button', { name: 'Reset tenant' }))
      const input = screen.getByRole('combobox', { name: 'Cerca per erogatore' })
      await waitFor(() => expect(input).toHaveValue('Direzione Mobilità - Comune di Milano'))
      await user.click(input)
      expect(screen.getAllByRole('option')).toHaveLength(3)
    })

    it('respects a caller-provided filtering function', async () => {
      const user = userEvent.setup()
      renderWithApplicationContext(
        <SingleForm
          handleFiltering={(options) => options.filter((tenant) => tenant.id === 'pagopa-id')}
        />,
        {}
      )

      await user.click(screen.getByRole('combobox', { name: 'Cerca per erogatore' }))
      expect(screen.getAllByRole('option')).toHaveLength(1)
      expect(screen.getByRole('option', { name: 'PagoPA S.p.A.' })).toBeVisible()
    })
  })
})
