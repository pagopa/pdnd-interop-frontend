import { isValidElement } from 'react'
import { routes } from '@/router'
import { describe, expect, it, vi } from 'vitest'
import NotFoundPage from '@/pages/NotFoundPage/NotFound.page'
import type * as Env from '@/config/env'

vi.mock('@/config/env', async (importOriginal) => ({
  ...(await importOriginal<typeof Env>()),
  FEATURE_FLAG_PRODUCER_DASHBOARD: false,
}))

describe('producer dashboard routes with the feature disabled', () => {
  it.each([
    'PROVIDE_DASHBOARD',
    'PROVIDE_DASHBOARD_CONSUMERS',
    'PROVIDE_DASHBOARD_CONSUMER_DETAIL',
    'PROVIDE_DASHBOARD_CONSUMER_DETAIL_LEGACY',
    'PROVIDE_DASHBOARD_CONSUMER_ESERVICE_DETAIL',
    'PROVIDE_SATURATION_RATE',
    'PROVIDE_ESERVICE_MONITORING_CONSUMER_DETAIL',
    'PROVIDE_ESERVICE_MONITORING_CONSUMERS',
    'PROVIDE_ESERVICE_MONITORING_ARCHIVING_VERSIONS_CONSUMERS',
  ] as const)('shows a 404 for %s', (key) => {
    const route = routes[key]
    if (!('element' in route) || !route.element) {
      throw new Error(`Expected ${key} to render the 404 page when the feature is disabled`)
    }

    if (!isValidElement(route.element)) {
      throw new Error(`Expected ${key} to render a React element when the feature is disabled`)
    }

    expect(route.element.type).toBe(NotFoundPage)
  })

  it('leaves the existing e-service details available', () => {
    expect(routes.PROVIDE_ESERVICE_MANAGE).toHaveProperty('element')
  })
})
