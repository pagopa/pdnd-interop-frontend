import type { RequesterCertifiedAttribute } from '@/api/api.generatedTypes'
import { NoItemResults } from '@/components/shared/NoItemResults/NoItemResults'
import { Link } from '@/router'
import { formatThousands } from '@/utils/format.utils'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { MITable, type MITableColumn } from '@pagopa/mui-italia'
import React from 'react'
import { useTranslation } from 'react-i18next'

type AttributesTableProps = {
  attributes: Array<RequesterCertifiedAttribute>
  isLoading?: boolean
  pagination?: React.ComponentProps<typeof MITable<RequesterCertifiedAttribute>>['pagination']
}

export const AttributesTable: React.FC<AttributesTableProps> = ({
  attributes,
  isLoading,
  pagination,
}) => {
  const { t } = useTranslation('common', { keyPrefix: 'table.headData' })
  const { t: tActions } = useTranslation('common', { keyPrefix: 'actions' })
  const { t: tAssign } = useTranslation('party', { keyPrefix: 'tenantCertifier.assignTab' })

  const columns: Array<MITableColumn<RequesterCertifiedAttribute>> = [
    {
      id: 'tenant',
      header: t('assigneeTenant'),
      renderCell: (attribute) => attribute.tenantName,
    },
    {
      id: 'attribute',
      header: t('certifiedAttribute'),
      renderCell: (attribute) => attribute.attributeName,
    },
    {
      id: 'value',
      header: t('certifiedDiscreteAttributeValue'),
      renderCell: (attribute) =>
        attribute.discreteValue ? formatThousands(attribute.discreteValue) : '-',
    },
    {
      id: 'details',
      header: '',
      isAction: true,
      renderCell: (attribute) => (
        <Link
          as="button"
          variant="naked"
          size="small"
          to="TENANT_CERTIFIER_ATTRIBUTE_DETAILS"
          params={{ attributeId: attribute.attributeId }}
          aria-label={tActions('inspect')}
        >
          <ChevronRightIcon />
        </Link>
      ),
    },
  ]

  if (!isLoading && attributes.length === 0) {
    return <NoItemResults>{tAssign('noDataLabel')}</NoItemResults>
  }

  return (
    <MITable
      columns={columns}
      rows={attributes}
      getRowId={(attribute) => `${attribute.tenantId}-${attribute.attributeId}`}
      isLoading={isLoading}
      pagination={pagination}
      desktopTableProps={{ 'aria-label': tAssign('tableAriaLabel') }}
      mobileTableProps={{ 'aria-label': tAssign('tableAriaLabel') }}
    />
  )
}
