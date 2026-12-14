import { describe, expect, it } from 'vitest'
import type { ProducerEServiceDescriptor } from '@/api/api.generatedTypes'
import {
  mockProducerDashboardConsumerEServices,
  mockProducerDashboardConsumers,
} from '../../../../../../__mocks__/data/producer.mocks'
import { getMockProducerEServiceMonitoring } from '../../../../../../__mocks__/data/producer-monitoring.mocks'

describe('shared monitoring fixture contract', () => {
  it('returns at most two versions with the older count in the offline fixture', () => {
    const selected =
      mockProducerDashboardConsumerEServices[mockProducerDashboardConsumers[0].consumer.id][0]
    const params = { eserviceId: selected.eservice.id, descriptorId: selected.descriptorId }
    const first = getMockProducerEServiceMonitoring(params)

    expect(first.consumersByVersion).toMatchObject({
      total: 40,
      versions: [
        { descriptorId: selected.descriptorId, consumersCount: 25 },
        { consumersCount: 10 },
      ],
      olderVersionsConsumersCount: 5,
    })
    first.consumersByVersion.versions[0].consumersCount = 0
    expect(
      getMockProducerEServiceMonitoring(params).consumersByVersion.versions[0].consumersCount
    ).toBe(25)
  })

  it.each([0, 1, 2, 3, 4])('preserves all %i descriptor counts within the contract', (count) => {
    const descriptors = Array.from({ length: count }, (_, index) => ({
      id: `descriptor-${index}`,
      version: String(count - index),
    }))
    const descriptor = {
      id: 'selected',
      eservice: { id: 'eservice', name: 'Service', descriptors },
    } as unknown as ProducerEServiceDescriptor
    const result = getMockProducerEServiceMonitoring(
      { eserviceId: 'eservice', descriptorId: 'selected' },
      descriptor
    )

    expect(result.consumersByVersion).toEqual({
      total: count * 25,
      versions: descriptors.slice(0, 2).map(({ id, version }) => ({
        descriptorId: id,
        version,
        consumersCount: 25,
      })),
      ...(count > 2 ? { olderVersionsConsumersCount: (count - 2) * 25 } : {}),
    })
    expect(result.consumersByKind.total).toBe(count * 25)
  })

  it('rejects a descriptor belonging to another e-service', () => {
    const descriptor = {
      id: 'selected',
      eservice: { id: 'different', name: 'Service', descriptors: [] },
    } as unknown as ProducerEServiceDescriptor
    expect(() =>
      getMockProducerEServiceMonitoring(
        { eserviceId: 'eservice', descriptorId: 'selected' },
        descriptor
      )
    ).toThrow()
  })
})
