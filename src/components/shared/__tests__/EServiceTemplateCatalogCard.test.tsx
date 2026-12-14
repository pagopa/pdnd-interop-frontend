import React from 'react'
import { EServiceTemplateCatalogCard } from '../EServiceTemplateCatalogCard'
import { createMockCatalogEServiceTemplate } from '@/../__mocks__/data/eserviceTemplate.mocks'
import { mockUseJwt, renderWithApplicationContext } from '@/utils/testing.utils'
import userEvent from '@testing-library/user-event'
import { AVATAR_BASEPATH } from '@/config/env'

mockUseJwt()

describe('Checks CatalogCard button', () => {
  it('navigate correctly when click on button inspect', async () => {
    const user = userEvent.setup()
    const eserviceTemplateMock = createMockCatalogEServiceTemplate()
    const { history, ...screen } = renderWithApplicationContext(
      <EServiceTemplateCatalogCard
        template={eserviceTemplateMock}
        prefetchFn={() => {}}
        avatarURL={`${AVATAR_BASEPATH}/institutions/${eserviceTemplateMock.creator.selfcareId}/logo.png`}
      />,
      {
        withRouterContext: true,
        withReactQueryContext: true,
      }
    )
    const inspectLink = screen.getByRole('link', { name: 'list.actions.goToTemplate' })
    expect(history.location.pathname).toEqual('/')
    await user.click(inspectLink)
    expect(history.location.pathname).toBe(
      `/it/erogazione/catalogo-template/${eserviceTemplateMock.id}/${eserviceTemplateMock.publishedVersion.id}`
    )
  })
})
