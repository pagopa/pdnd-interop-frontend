import { parseAsArrayOf, parseAsString } from 'nuqs'
import {
  buildWaitingPurposesListSearch,
  getPercentageChipColor,
} from '../consumerEServiceDetail.utils'

describe('getPercentageChipColor', () => {
  it.each([
    { percentage: 0, color: 'success' },
    { percentage: 69.99, color: 'success' },
    { percentage: 70, color: 'warning' },
    { percentage: 89.99, color: 'warning' },
    { percentage: 90, color: 'error' },
    { percentage: 100, color: 'error' },
    { percentage: 150, color: 'error' },
  ])('returns $color for $percentage% of the threshold', ({ percentage, color }) => {
    expect(getPercentageChipColor(percentage)).toBe(color)
  })
})

describe('buildWaitingPurposesListSearch', () => {
  it('serializes only ids/state values in the purposes list nuqs array format', () => {
    const eserviceId = '6b616459-5408-4903-b5cf-39cf4757406b'
    const consumerId = 'e79a24cd-8edc-441e-ae8d-e87c3aea0059'
    const idListParser = parseAsArrayOf(parseAsString)

    const params = new URLSearchParams(buildWaitingPurposesListSearch({ eserviceId, consumerId }))

    expect([...params.keys()]).toEqual(['eservicesIds', 'consumersIds', 'states'])
    expect(params.get('eservicesIds')).toBe(eserviceId)
    expect(params.get('consumersIds')).toBe(consumerId)
    expect(params.get('states')).toBe('WAITING_FOR_APPROVAL')
    expect(idListParser.parse(params.get('eservicesIds')!)).toEqual([eserviceId])
    expect(idListParser.parse(params.get('consumersIds')!)).toEqual([consumerId])
    expect(idListParser.parse(params.get('states')!)).toEqual(['WAITING_FOR_APPROVAL'])
  })
})
