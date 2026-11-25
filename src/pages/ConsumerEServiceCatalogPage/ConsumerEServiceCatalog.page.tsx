import React from 'react'
import { PageContainer } from '@/components/layout/containers'
import { useTranslation } from 'react-i18next'
import { ProductUpdatesBanner } from '@/components/shared/banners/ProductUpdatesBanner'
import { Tab, useTheme } from '@mui/material'
import { TabContext, TabList, TabPanel } from '@mui/lab'
import { useActiveTab } from '@/hooks/useActiveTab'
import AllEServicesTab from './AllEServicesTab'
import FeaturedEServicesTab from './FeaturedEServicesTab'

const ConsumerEServiceCatalogPage: React.FC = () => {
  const { t } = useTranslation('pages', { keyPrefix: 'consumerEServiceCatalog' })
  const theme = useTheme()

  const { activeTab, updateActiveTab } = useActiveTab('featuredEServices')

  return (
    <PageContainer title={t('title')} description={t('description')}>
      <ProductUpdatesBanner />
      <TabContext value={activeTab}>
        <TabList
          onChange={updateActiveTab}
          aria-label={t('tabs.ariaLabel')}
          variant="fullWidth"
          sx={{
            '& .MuiTab-root.Mui-selected': {
              color: theme.colors.blue[500],
              borderBottomColor: theme.colors.blue[500],
            },
          }}
        >
          <Tab label={t('tabs.featured')} value="featured" />
          <Tab label={t('tabs.allEServices')} value="allEServices" />
        </TabList>

        <TabPanel value="featured" sx={{ paddingTop: 6 }}>
          <FeaturedTab onGoToCatalog={() => updateActiveTab(null, 'allEServices')} />
        </TabPanel>

        <TabPanel value="allEServices" sx={{ paddingTop: 4 }}>
          <AllEServicesTab />
        </TabPanel>
      </TabContext>
    </PageContainer>
  )
}

export default ConsumerEServiceCatalogPage
