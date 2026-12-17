import React from 'react'
import { useNavigate } from '@/router'
import { assistanceLink, pagoPaLink } from '@/config/constants'
import { HeaderAccount, HeaderProduct, type ProductSwitchItem } from '@pagopa/mui-italia'
import {
  FE_LOGIN_URL,
  SELFCARE_BASE_URL,
  STAGE,
  AVATAR_BASEPATH,
  SELFCARE_PRODUCT_ID,
  DOCUMENTATION_URL,
} from '@/config/env'
import type { PartySwitchItem } from '@pagopa/mui-italia/components/PartySwitch'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import type { SelfcareInstitution } from '@/api/api.generatedTypes'
import type { JwtUser, UserProductRole } from '@/types/party.types'
import { useQuery } from '@tanstack/react-query'
import { SelfcareQueries } from '@/api/selfcare'
import { useErrorData } from '@/stores/error-data.store'
import useCurrentLanguage from '@/hooks/useCurrentLanguage'
import { isLocalIdentitySelectionEnabled } from '@/config/local-development'
import { formatHierarchyWithoutParentRoot, getRootTenantFromHierarchy } from '@/utils/tenant.utils'

/**
 * Generate the party list to be used in the HeaderProduct component to show the party switcher
 * If the parties list is not available, it will use the jwt to generate the party list containing only the active party
 */
export const getPartyList = (
  parties: Array<SelfcareInstitution> | undefined,
  jwt: JwtUser | undefined,
  t: TFunction<'common'>
): PartySwitchItem[] => {
  const generatePartyItem = (party: SelfcareInstitution) => ({
    id: party.id,
    name: formatHierarchyWithoutParentRoot(
      { name: party.description, subUnitType: party.subUnitType },
      party.parentTenants
    ),
    logoUrl: `${AVATAR_BASEPATH}/institutions/${party.id}/logo.png`,
    productRole: (party.userProductRoles as Array<UserProductRole>)
      .map((role) => t(`userProductRole.${role}`))
      .join(', '),
    parentName:
      'parentTenants' in party ? getRootTenantFromHierarchy(party.parentTenants) : party.parent,
  })

  if (parties && parties.length > 0) {
    /**
     * Since mui-italia's HeaderProduct component can't handle the case where the active party is not in the party list,
     * we add it manually to the list if it's not already there.
     * This is a workaround to avoid the crash, waiting for a proper solution from the api.
     */
    const doesIncludeActiveParty = parties?.some((party) => party.id === jwt?.selfcareId)
    if (!doesIncludeActiveParty && jwt) {
      return [
        ...parties.map(generatePartyItem),
        generatePartyItem({
          id: jwt.selfcareId,
          description: jwt.organization.name,
          userProductRoles: jwt.organization.roles.map((r) => r.role),
          parent: jwt.rootParent?.description,
        }),
      ]
    }
    return parties.map(generatePartyItem)
  }

  // If the parties list is not available, generate the party list using the jwt
  if (jwt) {
    return [
      generatePartyItem({
        id: jwt.selfcareId,
        description: jwt.organization.name,
        userProductRoles: jwt.organization.roles.map((r) => r.role),
        parent: jwt.rootParent?.description,
      }),
    ]
  }

  return []
}

/**
 * Generate the product list to be used in the HeaderProduct component to show the product switcher
 * If the products list is not available, it will return the default product list containing only
 * selfcare's Aria Riservata and interoperability products
 */
export const getProductList = (
  products?: Array<{ id: string; name: string }>
): ProductSwitchItem[] => {
  const selfcareProduct: ProductSwitchItem = {
    id: 'selfcare',
    title: 'Area Riservata',
    productUrl: '',
    linkType: 'internal',
  }

  const interopProduct: ProductSwitchItem = {
    id: SELFCARE_PRODUCT_ID,
    title: `Interoperabilità${STAGE === 'UAT' ? ' Collaudo' : ''}`,
    productUrl: '',
    linkType: 'internal',
  }

  if (!products || products.length === 0) return [selfcareProduct, interopProduct]

  const productsFromBE: ProductSwitchItem[] = products.map((product) => ({
    id: product.id,
    title: product.name,
    productUrl: '',
    linkType: 'internal',
  }))

  return [selfcareProduct, ...productsFromBE]
}

type HeaderProps = {
  jwt?: JwtUser
  isSupport?: boolean
}

export const Header: React.FC<HeaderProps> = ({ jwt, isSupport }) => {
  const navigate = useNavigate()
  const lang = useCurrentLanguage()
  const { t } = useTranslation('shared-components', { keyPrefix: 'header' })
  const { t: tCommon } = useTranslation('common')

  const { data: parties } = useQuery({ ...SelfcareQueries.getPartyList(), enabled: Boolean(jwt) })
  const { data: products } = useQuery({ ...SelfcareQueries.getProducts(), enabled: Boolean(jwt) })

  const { correlationId, errorCode } = useErrorData()

  const partyList = getPartyList(parties, jwt, tCommon)
  const productList = getProductList(products)

  const headerAccountLoggedUser = jwt
    ? { id: jwt.uid, name: jwt.name, surname: jwt.family_name, email: '' }
    : undefined

  const goToLoginPage = () => {
    window.location.assign(FE_LOGIN_URL)
  }

  const goToAssistance = () => {
    const errorData = {
      traceId: correlationId,
      errorCode: errorCode,
    }

    window.open(
      `${assistanceLink}${correlationId ? `&data=${JSON.stringify(errorData)}` : ''}`,
      '_blank'
    )
  }

  const handleSelectParty = (party: PartySwitchItem) => {
    if (isLocalIdentitySelectionEnabled) {
      window.location.assign(FE_LOGIN_URL)
      return
    }

    window.location.assign(
      `${SELFCARE_BASE_URL}/token-exchange?institutionId=${party.id}&productId=${SELFCARE_PRODUCT_ID}&lang=${lang}`
    )
  }

  const selfcareId = jwt?.selfcareId

  const handleSelectProduct = (product: ProductSwitchItem) => {
    if (!selfcareId) return

    if (product.id === 'selfcare') {
      window.location.assign(`${SELFCARE_BASE_URL}/dashboard/${selfcareId}?lang=${lang}`)
      return
    }

    window.location.assign(
      `${SELFCARE_BASE_URL}/token-exchange?institutionId=${selfcareId}&productId=${product.id}&lang=${lang}`
    )
  }

  const headerChipProps = isSupport
    ? ({ chipLabel: t('supportChipLabel'), chipColor: 'primary' } as const)
    : undefined

  return (
    <header style={{ position: 'sticky', zIndex: 0 }}>
      <HeaderAccount
        rootLink={pagoPaLink}
        loggedUser={headerAccountLoggedUser}
        onLogin={goToLoginPage}
        onLogout={() => {
          navigate('LOGOUT')
        }}
        onAssistanceClick={goToAssistance}
        onDocumentationClick={() => {
          window.open(DOCUMENTATION_URL, '_blank')
        }}
        // enableAssistanceButton={STAGE === 'UAT' || STAGE === 'PROD'}
      />

      <HeaderProduct
        // force re-render when selfcareId changes to solve a bug with the ProductSwitch component from mui-italia
        // must be removed when the bug is fixed
        key={`${jwt?.selfcareId}${lang}`}
        onSelectedParty={handleSelectParty}
        onSelectedProduct={handleSelectProduct}
        partyId={selfcareId}
        productId={SELFCARE_PRODUCT_ID}
        productsList={productList}
        partyList={partyList}
        {...headerChipProps}
      />
    </header>
  )
}
