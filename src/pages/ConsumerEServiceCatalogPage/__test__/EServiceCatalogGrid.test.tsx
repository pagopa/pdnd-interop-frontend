import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  CatalogEService,
  CatalogEServiceQueryResult,
  CatalogQueryResult,
  CatalogTemplateInstancesGroupQueryResult,
} from '@/api/api.generatedTypes'

const { getDescriptorCatalogMock, getTemplateByIdMock } = vi.hoisted(() => ({
  getDescriptorCatalogMock: vi.fn(),
  getTemplateByIdMock: vi.fn(),
}))

vi.mock('@/api/eservice', () => ({
  EServiceQueries: { getDescriptorCatalog: getDescriptorCatalogMock },
}))
vi.mock('@/api/eserviceTemplate', () => ({
  EServiceTemplateQueries: { getSingleByEServiceTemplateId: getTemplateByIdMock },
}))

import { EServiceQueries } from '@/api/eservice'
import { EServiceTemplateQueries } from '@/api/eserviceTemplate'
import { queryClient } from '@/config/query-client'
import { renderWithApplicationContext } from '@/utils/testing.utils'
import { createMockEServiceCatalog } from '@/../__mocks__/data/eservice.mocks'
import { EServiceCatalogGrid } from '../components/EServiceCatalogGrid'

const catalogEServiceQueryResult: CatalogEServiceQueryResult = {
  ...createMockEServiceCatalog(),
  resultType: 'eservice',
}

const catalogEService: CatalogEService = createMockEServiceCatalog({
  id: 'catalog-eservice',
  name: 'catalog e-service',
})

const templateGroup: CatalogTemplateInstancesGroupQueryResult = {
  resultType: 'template',
  id: 'template-id',
  name: 'Template group',
  description: 'Template group description',
  numInstances: 2,
}

const renderGrid = (catalog: Array<CatalogQueryResult | CatalogEService>) =>
  renderWithApplicationContext(<EServiceCatalogGrid catalog={catalog} />, {
    withRouterContext: true,
    withReactQueryContext: true,
  })

describe('EServiceCatalogGrid', () => {
  beforeEach(() => {
    getDescriptorCatalogMock.mockReset()
    getTemplateByIdMock.mockReset()
  })

  afterEach(() => {
    queryClient.clear()
  })

  it('renders the no-results status when the catalog is empty', () => {
    renderGrid([])

    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('renders the e-service and template group cards', () => {
    renderGrid([catalogEServiceQueryResult, templateGroup])

    expect(
      screen.getByRole('heading', { name: catalogEServiceQueryResult.name })
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: templateGroup.name })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'actions.inspectEService' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'list.inspectCollection' })).toBeInTheDocument()
  })

  it('renders an e-service without a result type as a regular card', () => {
    renderGrid([catalogEService])

    expect(screen.getByRole('heading', { name: catalogEService.name })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'actions.inspectEService' })).toBeInTheDocument()
  })

  it('prefetches the matching resource when its action receives keyboard focus', async () => {
    const user = userEvent.setup()
    const eserviceQueryFn = vi.fn().mockResolvedValue(undefined)
    const templateQueryFn = vi.fn().mockResolvedValue(undefined)

    vi.mocked(EServiceQueries.getDescriptorCatalog).mockReturnValue({
      queryKey: [
        'descriptor',
        catalogEServiceQueryResult.id,
        catalogEServiceQueryResult.activeDescriptor?.id,
      ],
      queryFn: eserviceQueryFn,
    } as never)
    vi.mocked(EServiceTemplateQueries.getSingleByEServiceTemplateId).mockReturnValue({
      queryKey: ['template', templateGroup.id],
      queryFn: templateQueryFn,
    } as never)

    renderGrid([catalogEServiceQueryResult, templateGroup])

    await user.tab()
    await user.tab()
    expect(screen.getByRole('link', { name: 'actions.inspectEService' })).toHaveFocus()
    await waitFor(() => expect(eserviceQueryFn).toHaveBeenCalledOnce())

    await user.tab()
    expect(screen.getByRole('link', { name: 'list.inspectCollection' })).toHaveFocus()
    await waitFor(() => expect(templateQueryFn).toHaveBeenCalledOnce())
  })

  it('does not prefetch an e-service without an active descriptor', async () => {
    const user = userEvent.setup()
    const eserviceWithoutActiveDescriptor: CatalogEServiceQueryResult = {
      ...catalogEServiceQueryResult,
      activeDescriptor: undefined,
    }

    renderGrid([eserviceWithoutActiveDescriptor])

    await user.tab()

    expect(EServiceQueries.getDescriptorCatalog).not.toHaveBeenCalled()
  })
})
