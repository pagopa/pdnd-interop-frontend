import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import { routes } from '@/router'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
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
  ] as const)('redirects %s to the localized e-service list', async (key) => {
    const route = routes[key]
    for (const language of ['it', 'en'] as const) {
      if (!('element' in route)) {
        throw new Error(`Expected ${key} to render a redirect element when the feature is disabled`)
      }

      const path = `/${language}${route.path.replace(/:[^/]+/g, 'test-id')}`

      const { unmount } = render(
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(
            Routes,
            null,
            createElement(Route, { path: `/${language}${route.path}`, element: route.element }),
            createElement(Route, {
              path: `/${language}/erogazione/e-service`,
              element: createElement('div', { role: 'status' }, `${language} e-service list`),
            })
          )
        )
      )

      expect(await screen.findByRole('status')).toHaveTextContent(`${language} e-service list`)
      unmount()
    }
  })

  it('leaves the existing e-service details available', () => {
    expect(routes.PROVIDE_ESERVICE_MANAGE).toHaveProperty('element')
  })
})
