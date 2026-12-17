import { contractRecordId, dateText, propertyContractLink, queryContractRecord, recordField } from './contractTemplate'
import { downloadContract } from './contractDownload'

const businessLabels = { RENEW: '续租', EXPAND: '扩租' }
const sourceId = (record) => String(recordField(record, 'sourceContractId') || '').trim()
const contractCode = (record) => recordField(record, 'code') || recordField(record, 'contractCode')

// 单独按业务类型查询，避免翻页或筛选后漏掉原合同的续租、扩租记录。
async function loadSourceIds(api, businessType) {
  const ids = new Set()
  let count = 0
  for (let pageNo = 1; ; pageNo++) {
    const { records, total } = await api['yqRequestApi.getContractListApi']({ businessType, pageNo, pageSize: 100 })
    for (const record of records) {
      if (recordField(record, 'businessType') === businessType && sourceId(record)) ids.add(sourceId(record))
    }
    count += records.length
    if (!records.length || !total || count >= total) return ids
  }
}

export async function loadContractRelations(api, records) {
  const codes = new Map(records.map((record) => [contractRecordId(record), contractCode(record)]))
  const missing = new Set(
    records
      .filter((record) => businessLabels[recordField(record, 'businessType')])
      .map(sourceId)
      .filter((id) => id && !codes.has(id))
  )
  const types = Object.keys(businessLabels)
  const [sources] = await Promise.all([
    Promise.all(types.map((type) => loadSourceIds(api, type))),
    Promise.all(
      Array.from(missing, async (id) => {
        const record = await queryContractRecord(api, id).catch(() => null)
        if (record) codes.set(id, contractCode(record))
      })
    )
  ])
  return (record) => ({
    businessLabel: businessLabels[recordField(record, 'businessType')],
    sourceCode: codes.get(sourceId(record)),
    sourceLabels: types.filter((type, index) => sources[index].has(contractRecordId(record))).map((type) => businessLabels[type])
  })
}

function leaseLocation(get, locations, rooms) {
  const text = String(get('gridName') || get('leaseLocation') || '').trim()
  // 有些列表直接返回简写地址，保留已经写明的详细地址。
  const parts = text.match(/^(\d+)\s+([a-z]+)\s+([一二三四五六七八九十]+|\d+)$/i)
  if (text && !parts) return text
  const name = (id) => String(locations?.get(String(id)) || '').trim()
  const building = parts?.[1] || name(get('building')) || name(get('buildingNumber'))
  const buildingLabel = /^\d+$/.test(building) ? building + '号楼' : building
  const regionName = parts?.[2] || name(get('region'))
  const region = regionName.startsWith(buildingLabel) ? regionName.slice(buildingLabel.length).trim() : regionName
  const isRoom = get('roomId') || get('templateKind') === 'office_lease' || /^\d{3,4}$/.test(parts?.[3])
  const floor = parts && !isRoom ? parts[3] : name(get('floor'))
  const room = parts && isRoom ? parts[3] : rooms?.get(String(get('roomId')))
  return [buildingLabel, /^[a-z0-9]+$/i.test(region) ? region + '区' : region, /^[一二三四五六七八九十\d]+$/.test(floor) ? floor + '层' : floor, room && !room.endsWith('室') ? room + '室' : room]
    .filter(Boolean)
    .join(' ')
}

// 列表使用小驼峰字段，保留原记录供合同编辑、附件和会签组件使用。
export function contractListRow(record, companies, locations, rooms) {
  const get = (key) => recordField(record, key)
  const link = propertyContractLink(record)
  const elevator = get('elevatorContract')
  const company = companies?.get(String(get('relativePerson')))
  return {
    record,
    id: contractRecordId(record),
    code: contractCode(record),
    hasRent: [true, 1, '1', 'true'].includes(get('hasRent')),
    templateKind: get('templateKind'),
    createTime: String(get('itemCreateTime') || get('createTime') || '')
      .replace('T', ' ')
      .slice(0, 19),
    enterpriseFullname: get('enterpriseFullname') || get('enterpriseFullName') || company?.ENTERPRISE_FULLNAME,
    contactName: get('contactName') || get('conPerson') || company?.CON_PERSON,
    contactPhone: get('contactPhone') || get('conPhone') || company?.CON_PHONE,
    rentalArea: get('rentalArea'),
    startDate: dateText(get('startDateFormat') || get('startDate')),
    endDate: dateText(get('endDateFormat') || get('endDate')),
    location: leaseLocation(get, locations, rooms),
    status: String(get('approveStatus') ?? '0'),
    elevatorId: String(elevator?.id || get('elevatorContractId') || '').trim(),
    elevatorStatus: String(elevator?.elevatorApproveStatus ?? '').trim(),
    propertyId: link.id,
    bound: Boolean(link.id || link.exists)
  }
}

export const contractListApi = {
  page(api, { current, size, code, enterpriseFullname, approveStatus }) {
    const params = { pageNo: current, pageSize: size }
    if (code) params.code = code
    if (enterpriseFullname) params.enterpriseFullname = enterpriseFullname
    if (approveStatus !== '') params.approveStatus = approveStatus
    return api['yqRequestApi.getContractListApi'](params)
  },

  async download(api, row, key) {
    if (key === 'downloadElevator') {
      if (!row.elevatorId) throw new Error('缺少关联电梯协议 ID')
      return downloadContract(api, { id: row.elevatorId, templateKind: 'elevator_lease' })
    }
    if (key === 'downloadProperty') {
      if (!row.propertyId) throw new Error('缺少关联物业合同 ID')
      const templateKind = row.templateKind === 'office_lease' ? 'office_property' : row.templateKind === 'factory_lease' ? 'factory_property' : undefined
      return downloadContract(api, { id: row.propertyId, templateKind })
    }
    return downloadContract(api, { code: row.code, id: row.id, templateKind: row.templateKind })
  }
}
