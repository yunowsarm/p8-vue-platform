import { recordField } from './contractTemplate'

export const approvalFields = [
  { key: 'type', label: '合同类型', options: ['标准合同', '少许改动', '详见协议'] },
  { key: 'lease_type', label: '租赁类型', options: ['新租', '续租', '扩租', '退租'] },
  { key: 'channels', label: '渠道来源', options: ['自主', '代理', '渠道'] },
  { key: 'dep_approval_timeliness', label: '各部门审批时效', options: ['正常（四小时内）', '加急（两小时内）', '特急（一小时内）', '其他'] }
]

export function approvalValues(record, row = {}) {
  const values = { CONTENT1: String(recordField(record, 'content1') ?? recordField(row, 'content1') ?? '') }
  approvalFields.forEach(({ key }) => {
    const name = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
    values[key] = recordField(record, name) ?? recordField(row, name) ?? ''
  })
  return values
}
