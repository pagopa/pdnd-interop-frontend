import { routes } from '@/router'
import { describe, expect, it, vi } from 'vitest'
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
  ] as const)('redirects %s to the existing e-service list', (key) => {
    expect(routes[key]).toHaveProperty('redirect', 'PROVIDE_ESERVICE_LIST')
    expect(routes[key]).not.toHaveProperty('element')
  })

  it('leaves the existing e-service details available', () => {
    expect(routes.PROVIDE_ESERVICE_MANAGE).toHaveProperty('element')
  })
})
