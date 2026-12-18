import { act, renderHook } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { useFilters } from '../useFilters'
import type { FilterFields, AdditionalFiltersSection } from '@/types/filters.types'

type TestFiltersParams = {
  keyword: string
  num: string
  isActive: string
  createdAt: string
  mode: string
  tags: string
  category: string
  status: string
  tenants: string
  tenant: string
}

const mainFields: FilterFields<keyof TestFiltersParams> = [
  { name: 'keyword', label: 'Keyword', type: 'freetext' },
  { name: 'num', label: 'Num', type: 'numeric' },
  { name: 'isActive', label: 'Is active', type: 'boolean' },
  { name: 'createdAt', label: 'Created at', type: 'datepicker' },
  {
    name: 'mode',
    label: 'Mode',
    type: 'autocomplete-single',
    options: [
      { label: 'MODE-1', value: 'mode-1' },
      { label: 'MODE-2', value: 'mode-2' },
    ],
  },
  {
    name: 'tags',
    label: 'Tags',
    type: 'autocomplete-multiple',
    options: [
      { label: 'TAG-1', value: 'tag-1' },
      { label: 'TAG-2', value: 'tag-2' },
    ],
  },
  {
    name: 'tenants',
    label: 'Tenants',
    type: 'autocomplete-tenant-multiple',
    options: [{ id: 'tenant-1', name: 'Tenant 1' }],
  },
  {
    name: 'tenant',
    label: 'Tenant',
    type: 'autocomplete-tenant-single',
    options: [{ id: 'tenant-1', name: 'Tenant 1' }],
  },
]

const additionalsSections: AdditionalFiltersSection<keyof TestFiltersParams>[] = [
  {
    title: 'Side section',
    fields: [
      {
        name: 'category',
        label: 'Category',
        type: 'select-single',
        options: [
          { label: 'CAT-1', value: 'cat-1' },
          { label: 'CAT-2', value: 'cat-2' },
        ],
      },
      {
        name: 'status',
        label: 'Status',
        type: 'select-multiple',
        options: [
          { label: 'STATE-1', value: 'state-1' },
          { label: 'STATE-2', value: 'state-2' },
        ],
      },
    ],
  },
]

const renderFiltersHook = (
  nuqsTestingAdapterProps: Omit<ComponentProps<typeof NuqsTestingAdapter>, 'children'>
) =>
  renderHook(() => useFilters(mainFields, additionalsSections), {
    wrapper: ({ children }) => (
      <NuqsTestingAdapter {...nuqsTestingAdapterProps}>{children}</NuqsTestingAdapter>
    ),
  })

describe('useFilters', () => {
  it('returns the main and side fields as passed in', () => {
    const { result } = renderFiltersHook({})

    expect(result.current.fields).toBe(mainFields)
    expect(result.current.additionals).toBe(additionalsSections)
  })

  it('returns empty/default filters values when there are no search params', () => {
    const { result } = renderFiltersHook({})

    expect(result.current.filters).toEqual({
      keyword: null,
      num: null,
      isActive: null,
      createdAt: null,
      mode: null,
      tags: null,
      tenants: null,
      tenant: null,
      category: null,
      status: null,
    })
  })

  it('parses filters values already present in the search params', () => {
    const { result } = renderFiltersHook({
      searchParams:
        '?keyword=keyword-1&num=42&isActive=true&status=state-1,state-2&tags=tag-1,tag-2&tenants=tenant-1,tenant-2&tenant=tenant-1&category=cat-1&mode=mode-1',
    })

    expect(result.current.filters).toMatchObject({
      keyword: 'keyword-1',
      num: 42,
      isActive: true,
      status: ['state-1', 'state-2'],
      tags: ['tag-1', 'tag-2'],
      category: 'cat-1',
      mode: 'mode-1',
      tenants: ['tenant-1', 'tenant-2'],
      tenant: 'tenant-1',
    })
  })

  it('parses autocomplete-tenant-single values as a single tenant ID', () => {
    const { result } = renderFiltersHook({ searchParams: '?tenant=tenant-1' })

    expect(result.current.filters.tenant).toBe('tenant-1')
  })

  it('updates the search params and the filters value when onChangeActiveFilters is called', async () => {
    const onUrlUpdate = vi.fn()
    const { result } = renderFiltersHook({ onUrlUpdate })

    await act(async () => {
      result.current.onChangeActiveFilters({ keyword: 'keyword-1', num: '30' })
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(result.current.filters).toMatchObject({ keyword: 'keyword-1', num: '30' })
    expect(onUrlUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        searchParams: expect.any(URLSearchParams),
      })
    )
  })

  it('merges new values with the existing filters when onChangeActiveFilters is called', () => {
    const { result } = renderFiltersHook({
      searchParams: '?keyword=keyword-1',
      hasMemory: true,
    })

    act(() => {
      result.current.onChangeActiveFilters({ num: '25' })
    })

    expect(result.current.filters).toMatchObject({ keyword: 'keyword-1', num: '25' })
  })

  it('resets all the filters to null when onResetActiveFilters is called', () => {
    const { result } = renderFiltersHook({
      searchParams: '?keyword=keyword-1&num=42&isActive=true',
      hasMemory: true,
    })

    act(() => {
      result.current.onResetActiveFilters()
    })

    expect(result.current.filters).toEqual({
      keyword: null,
      num: null,
      isActive: null,
      createdAt: null,
      status: null,
      tags: null,
      tenants: null,
      tenant: null,
      category: null,
      mode: null,
    })
  })

  it('works correctly when no side filters sections are passed', () => {
    const { result } = renderHook(() => useFilters(mainFields), {
      wrapper: ({ children }) => <NuqsTestingAdapter>{children}</NuqsTestingAdapter>,
    })

    expect(result.current.additionals).toBeUndefined()
    expect(result.current.filters).toEqual({
      keyword: null,
      num: null,
      isActive: null,
      createdAt: null,
      mode: null,
      tags: null,
      tenants: null,
      tenant: null,
    })
  })
})
