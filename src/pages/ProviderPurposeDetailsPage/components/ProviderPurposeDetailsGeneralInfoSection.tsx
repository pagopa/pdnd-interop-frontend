import type { Purpose } from '@/api/api.generatedTypes'
import { SectionContainer, SectionContainerSkeleton } from '@/components/layout/containers'
import { Link, useGeneratePath } from '@/router'
import { Stack } from '@mui/material'
import { InformationContainer } from '@pagopa/interop-fe-commons'
import React from 'react'
import LinkIcon from '@mui/icons-material/Link'
import { PurposeDownloads } from '@/api/purpose'
import { useTranslation } from 'react-i18next'
import DownloadIcon from '@mui/icons-material/Download'
import { formatTenantHierarchy } from '@/utils/tenant.utils'
import { shouldShowRiskAnalysisDownload } from '@/utils/purpose.utils'

type ProviderPurposeDetailsGeneralInfoSectionProps = {
  purpose: Purpose
}

export const ProviderPurposeDetailsGeneralInfoSection: React.FC<
  ProviderPurposeDetailsGeneralInfoSectionProps
> = ({ purpose }) => {
  const { t } = useTranslation('purpose', {
    keyPrefix: 'providerView.sections.generalInformations',
  })

  const { t: tShared } = useTranslation('shared-components', { keyPrefix: 'documents' })

  const generatePath = useGeneratePath()

  const downloadSignedRiskAnalysis = PurposeDownloads.useDownloadSignedRiskAnalysis()
  const { currentVersion } = purpose
  const signedContractId = currentVersion?.signedContract?.id
  const canDownloadRiskAnalysis = purpose.isDocumentReady && Boolean(signedContractId)

  const handleDownloadSignedDocument = () => {
    if (!purpose.isDocumentReady || !currentVersion || !signedContractId) return
    downloadSignedRiskAnalysis(
      {
        purposeId: purpose.id,
        versionId: currentVersion.id,
        signedContractId,
      },
      `${t('riskAnalysis.fileName')}.pdf`
    )
  }

  const downloadRiskAnalysisDocumentAction = {
    label: t('riskAnalysis.link.label'),
    component: 'button',
    type: 'button',
    disabled: !canDownloadRiskAnalysis,
    onClick: handleDownloadSignedDocument,
    tooltip: !canDownloadRiskAnalysis ? tShared('notAvailableYet') : undefined,
    startIcon: <DownloadIcon fontSize="small" />,
  }

  return (
    <SectionContainer
      title={t('title')}
      bottomActions={[
        ...(shouldShowRiskAnalysisDownload(currentVersion)
          ? [downloadRiskAnalysisDocumentAction]
          : []),
        {
          label: t('agreementLink.label'),
          href:
            '/ui' + generatePath('PROVIDE_AGREEMENT_READ', { agreementId: purpose.agreement.id }),
          startIcon: <LinkIcon fontSize="small" />,
        },
      ]}
    >
      <Stack spacing={2}>
        <InformationContainer
          label={t('eServiceField.label')}
          content={
            <Link
              to="PROVIDE_ESERVICE_MANAGE"
              params={{
                eserviceId: purpose.eservice.id,
                descriptorId: purpose.eservice.descriptor.id,
              }}
            >
              {t('eServiceField.value', {
                name: purpose.eservice.name,
                version: purpose.eservice.descriptor.version,
              })}
            </Link>
          }
        />
        {purpose.purposeTemplate && (
          <InformationContainer
            label={t('purposeTemplateField.label')}
            content={
              <Link
                to="SUBSCRIBE_PURPOSE_TEMPLATE_CATALOG_DETAILS"
                params={{
                  purposeTemplateId: purpose.purposeTemplate.id,
                }}
              >
                {purpose.purposeTemplate.purposeTitle}
              </Link>
            }
          />
        )}
        <InformationContainer
          label={t('consumerField.label')}
          content={formatTenantHierarchy(purpose.consumer.name, purpose.consumer.parentTenants)}
        />
        <InformationContainer
          label={t('descriptionField.label')}
          direction="column"
          content={purpose.description}
        />
      </Stack>
    </SectionContainer>
  )
}

export const ProviderPurposeDetailsGeneralInfoSectionSkeleton: React.FC = () => {
  return <SectionContainerSkeleton height={317} />
}
