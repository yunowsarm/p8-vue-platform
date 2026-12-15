import { contractRecordId, dateText, propertyContractLink, recordField } from './contractTemplate'
import { downloadContract } from './contractDownload'

// 列表使用小驼峰字段，保留原记录供合同编辑、附件和会签组件使用。
export function contractListRow(record) {
  const get = (key) => recordField(record, key)
  const link = propertyContractLink(record)
  return {
    record,
    id: contractRecordId(record),
    code: get('code') || get('contractCode'),
    templateKind: get('templateKind'),
    createTime: String(get('itemCreateTime') || get('createTime') || '')
      .replace('T', ' ')
      .slice(0, 19),
    enterpriseFullname: get('enterpriseFullname') || get('enterpriseFullName'),
    contactName: get('contactName') || get('conPerson'),
    contactPhone: get('contactPhone') || get('conPhone'),
    rentalArea: get('rentalArea'),
    startDate: dateText(get('startDateFormat') || get('startDate')),
    endDate: dateText(get('endDateFormat') || get('endDate')),
    location: get('gridName') || get('leaseLocation'),
    status: String(get('approveStatus') ?? '0'),
    propertyId: link.id,
    bound: Boolean(link.id || link.exists)
  }
}

export const contractListApi = {
  // 待接入：page(api, { current, size, code, enterpriseFullname, approveStatus }) => Promise<{ records, total }>
  page: null,

  // 待接入：remove(api, { id })，后端删除失败时抛出错误。
  remove: null,

  async download(api, row, property) {
    if (property) {
      if (!row.propertyId) throw new Error('缺少关联物业合同 ID')
      const templateKind = row.templateKind === 'office_lease' ? 'office_property' : row.templateKind === 'factory_lease' ? 'factory_property' : undefined
      return downloadContract(api, { id: row.propertyId, templateKind })
    }
    return downloadContract(api, { code: row.code, id: row.id, templateKind: row.templateKind })
  }
}
