import { contractRecordId, dateText, propertyContractLink, recordField } from './contractTemplate'
import { downloadContract } from './contractDownload'

// 列表使用小驼峰字段，保留原记录供合同编辑、附件和会签组件使用。
export function contractListRow(record, companies, locations, rooms) {
  const get = (key) => recordField(record, key)
  const link = propertyContractLink(record)
  const elevator = get('elevatorContract')
  const company = companies?.get(String(get('relativePerson')))
  const location = ['building', 'region', 'floor'].map((key) => locations?.get(String(get(key)))).filter(Boolean)
  const room = rooms?.get(String(get('roomId')))
  if (room) location.push(room)
  return {
    record,
    id: contractRecordId(record),
    code: get('code') || get('contractCode'),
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
    location: get('gridName') || get('leaseLocation') || location.join(' '),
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
