export const columns = [
  { key: 'code', label: '合同编号', width: 176, align: 'left', secondary: 'createTime', combinedLabel: '合同编号 / 创建时间' },
  { key: 'createTime', label: '创建时间', width: 168 },
  { key: 'enterpriseFullname', label: '企业全称', width: 210, align: 'left' },
  { key: 'contactName', label: '联系人', width: 135, align: 'left', secondary: 'contactPhone', combinedLabel: '联系人 / 电话' },
  { key: 'contactPhone', label: '联系电话', width: 132 },
  { key: 'location', label: '租赁地点', width: 145, align: 'left' },
  { key: 'rentalArea', label: '租赁面积（㎡）', width: 130, align: 'right' },
  { key: 'startDate', label: '租赁开始日期', width: 136, secondary: 'endDate', combinedLabel: '租赁起止日期' },
  { key: 'endDate', label: '租赁结束日期', width: 125 }
]

export const statuses = {
  0: { label: '未提交', type: 'info' },
  1: { label: '审批中', type: 'warning' },
  2: { label: '已通过', type: 'success' },
  3: { label: '未通过', type: 'danger' },
  5: { label: '物业合同未绑定', type: 'info' }
}

export function tableColumns(visibleKeys) {
  const result = []
  const visible = new Set(visibleKeys)
  for (const column of columns) {
    if (!visible.has(column.key)) continue
    if (column.secondary && visible.delete(column.secondary)) {
      result.push({ ...column, label: column.combinedLabel })
    } else {
      result.push({ ...column, secondary: null })
    }
  }
  return result
}

// 未指定分组的行操作直接显示在表格内。
export const actions = [
  { key: 'create', label: '新建租赁合同' },
  { key: 'attachments', label: '附件', title: '上传合同相关附件', disabled: ['1'] },
  { key: 'viewLease', group: '租赁合同', label: '查看', title: '查看租赁合同' },
  { key: 'editLease', group: '租赁合同', label: '修改', title: '修改租赁合同', disabled: ['1', '2'] },
  { key: 'downloadLease', group: '租赁合同', label: '下载' },
  { key: 'renew', group: '租赁业务', label: '续租', title: '续租 · 新建租赁合同' },
  { key: 'expand', group: '租赁业务', label: '扩租', title: '扩租 · 新建租赁合同' },
  { key: 'terminate', group: '租赁业务', label: '退租', title: '提交退租审批' },
  { key: 'bindProperty', group: '物业合同', label: '绑定', title: '绑定物业合同', bound: false },
  { key: 'viewProperty', group: '物业合同', label: '查看', title: '查看物业合同', bound: true },
  { key: 'editProperty', group: '物业合同', label: '修改', title: '修改物业合同', bound: true, disabled: ['1', '2'] },
  { key: 'downloadProperty', group: '物业合同', label: '下载', bound: true },
  { key: 'bindElevator', group: '电梯协议', label: '绑定', title: '绑定电梯租赁协议', elevatorBound: false },
  { key: 'viewElevator', group: '电梯协议', label: '查看', title: '查看电梯租赁协议', elevatorBound: true },
  { key: 'editElevator', group: '电梯协议', label: '修改', title: '修改电梯租赁协议', elevatorBound: true },
  { key: 'downloadElevator', group: '电梯协议', label: '下载', elevatorBound: true },
  { key: 'submitElevator', group: '电梯协议', label: '提交审批', title: '提交电梯协议审批', elevatorBound: true },
  { key: 'progressElevator', group: '电梯协议', label: '查看流程', title: '电梯审批流程', elevatorBound: true },
  { key: 'submit', group: '合同审批', label: '提交', title: '合同审批' },
  { key: 'progress', group: '合同审批', label: '查看流程' }
]

export function primaryAction(row) {
  if (!row.bound) return { key: 'bindProperty', label: '绑定物业' }
  if (['1', '2'].includes(row.status)) return { key: 'progress', label: '查看流程' }
  return { key: 'submit', label: row.status === '3' ? '重新提交' : '提交审批' }
}

function matchesBinding(action, row) {
  if (action.elevatorBound !== undefined) return action.elevatorBound === Boolean(row.elevatorId)
  return action.bound === undefined || action.bound === row.bound
}

export function actionGroups(row) {
  const groups = new Map()
  const primary = primaryAction(row).key
  for (const action of actions) {
    if (!action.group || action.key === primary) continue
    // 未绑定时保留两类子合同的操作行，由 actionDisabled 控制可用性。
    if (!matchesBinding(action, row) && !action.bound && !['viewElevator', 'editElevator', 'downloadElevator'].includes(action.key)) continue
    if (action.group === '合同审批' && actionDisabled(action, row)) continue
    if (!groups.has(action.group)) groups.set(action.group, [])
    groups.get(action.group).push(action)
  }
  return Array.from(groups, ([label, items]) => ({ label, items }))
}

export function actionDisabled(action, row) {
  if (action.key === 'create') return false
  if (action.key === 'progress') return !row?.id || !['1', '2', '3'].includes(row.status)
  if (action.key === 'progressElevator') return !row?.elevatorId || !['1', '2', '3'].includes(row.elevatorStatus)
  if (['editElevator', 'submitElevator'].includes(action.key)) return !row?.elevatorId || ['1', '2'].includes(row.elevatorStatus)
  if (action.key === 'submit') return !row?.id || !row.bound || !['0', '3'].includes(row.status)
  return !row?.id || !!action.disabled?.includes(row.status) || !matchesBinding(action, row)
}
