export const columns = [
  { key: 'code', label: '合同编号', width: 218, secondary: 'createTime', combinedLabel: '合同编号 / 创建时间' },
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
  0: { label: '合同未审批', type: 'info' },
  1: { label: '合同审批中', type: 'warning' },
  2: { label: '合同审批通过', type: 'success' },
  3: { label: '合同审批驳回', type: 'danger' },
  5: { label: '物业合同未绑定', type: 'info' },
  6: { label: '入驻审批中', type: 'warning' },
  7: { label: '入驻审批通过', type: 'success' },
  8: { label: '入驻审批驳回', type: 'danger' },
  9: { label: '退租审批中', type: 'warning' },
  10: { label: '退租审批通过', type: 'success' },
  11: { label: '退租审批驳回', type: 'danger' }
}

const entryStates = ['6', '7', '8']
const terminationStates = ['9', '10', '11']
const lockedStates = ['1', '2', ...entryStates, ...terminationStates]
export const progressKeys = {
  progress: 'leaseContractCountersign',
  progressEntry: 'entryApproval',
  progressTermination: 'leaseTerminationApproval',
  progressElevator: 'elevatorContractApproval'
}

export function canApply(processKey, status) {
  if (processKey === 'elevatorContractApproval') return ['2', ...entryStates, '11'].includes(String(status))
  if (processKey === 'entryApproval') return ['2', '8'].includes(String(status))
  return processKey === 'leaseTerminationApproval' && ['7', '11'].includes(String(status))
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
  { key: 'attachments', label: '附件', title: '合同附件', disabled: ['1', '6', '9'] },
  { key: 'entry', group: '租赁业务', label: '入驻', title: '提交入驻审批' },
  { key: 'renew', group: '租赁业务', label: '续租', title: '续租 · 新建租赁合同' },
  { key: 'expand', group: '租赁业务', label: '扩租', title: '扩租 · 新建租赁合同' },
  { key: 'terminate', group: '租赁业务', label: '退租', title: '提交退租审批' },
  { key: 'viewLease', group: '租赁合同', label: '查看', title: '查看租赁合同' },
  { key: 'editLease', group: '租赁合同', label: '修改', title: '修改租赁合同', disabled: lockedStates },
  { key: 'downloadLease', group: '租赁合同', label: '下载' },
  { key: 'bindProperty', group: '物业合同', label: '绑定', title: '绑定物业合同', bound: false },
  { key: 'viewProperty', group: '物业合同', label: '查看', title: '查看物业合同', bound: true },
  { key: 'editProperty', group: '物业合同', label: '修改', title: '修改物业合同', bound: true, disabled: lockedStates },
  { key: 'downloadProperty', group: '物业合同', label: '下载', bound: true },
  { key: 'bindElevator', group: '电梯协议', label: '绑定', title: '绑定电梯租赁协议', elevatorBound: false, disabled: ['10'] },
  { key: 'viewElevator', group: '电梯协议', label: '查看', title: '查看电梯租赁协议', elevatorBound: true },
  { key: 'editElevator', group: '电梯协议', label: '修改', title: '修改电梯租赁协议', elevatorBound: true },
  { key: 'downloadElevator', group: '电梯协议', label: '下载', elevatorBound: true },
  { key: 'submitElevator', group: '电梯协议', label: '提交审批', title: '提交电梯协议审批', elevatorBound: true },
  { key: 'submit', group: '合同审批', label: '提交', title: '合同审批' },
  { key: 'progress', group: '审批流程', label: '合同流程' },
  { key: 'progressEntry', group: '审批流程', label: '入驻流程' },
  { key: 'progressTermination', group: '审批流程', label: '退租流程' },
  { key: 'progressElevator', group: '审批流程', label: '电梯流程', title: '电梯审批流程' },
  { key: 'rentPlan', group: '应收租金', label: '生成收款计划', title: '收款计划' }
]

export function primaryAction(row) {
  if (row.sourceLabels?.length || lockedStates.includes(row.status)) return null
  if (!row.bound || row.status === '5') return { key: 'bindProperty', label: '绑定物业' }
  return { key: 'submit', label: row.status === '3' ? '重新提交' : '合同审批' }
}

function matchesBinding(action, row) {
  if (action.elevatorBound !== undefined) return action.elevatorBound === Boolean(row.elevatorId)
  return action.bound === undefined || action.bound === row.bound
}

export function actionGroups(row) {
  const groups = new Map()
  const primary = primaryAction(row)?.key
  for (const action of actions) {
    if (!action.group || action.key === primary) continue
    // 未绑定时保留两类子合同的操作行，由 actionDisabled 控制可用性。
    if (!matchesBinding(action, row) && !action.bound && !['viewElevator', 'editElevator', 'downloadElevator'].includes(action.key)) continue
    if (action.group === '合同审批' && actionDisabled(action, row)) continue
    if (!groups.has(action.group)) groups.set(action.group, [])
    groups.get(action.group).push(action.key === 'rentPlan' && row.hasRent ? { ...action, label: '查看收款计划' } : action)
  }
  return Array.from(groups, ([label, items]) => ({ label, items }))
}

export function actionDisabled(action, row) {
  return Boolean(actionDisabledReason(action, row))
}

export function actionDisabledReason(action, row) {
  const key = action.key
  if (key === 'create') return ''
  const source = row?.sourceLabels?.length ? '原合同已' + row.sourceLabels.join('、') : ''
  const status = source ? '10' : row?.status
  const state = source || statuses[status]?.label || '当前合同状态不允许此操作'
  const missing = '缺少合同 ID，请刷新列表'
  const noElevator = '请先绑定电梯协议'
  if (key === 'progressElevator') {
    if (!row?.elevatorId) return noElevator
    return ['1', '2', '3'].includes(row.elevatorStatus) ? '' : '电梯协议尚未发起审批'
  }
  if (key === 'editElevator' || key === 'submitElevator') {
    if (!row?.elevatorId) return noElevator
    if (row.elevatorStatus === '1') return '电梯协议正在审批中'
    if (row.elevatorStatus === '2') return '电梯协议已审批通过'
    if (key === 'submitElevator' && !canApply('elevatorContractApproval', status)) {
      return ['9', '10'].includes(status) ? state + '，不能提交电梯协议' : '主合同审批通过后才能提交电梯协议'
    }
    return ''
  }
  if (!row?.id) return missing
  // 流程入口使用真实审批状态，原合同仍可查看已有流程。
  if (key === 'progress') return lockedStates.includes(row.status) || row.status === '3' ? '' : '尚未发起合同审批'
  if (key === 'progressEntry') return entryStates.includes(row.status) || terminationStates.includes(row.status) ? '' : '尚未发起入驻审批'
  if (key === 'progressTermination') return terminationStates.includes(row.status) ? '' : '尚未发起退租审批'
  if (key === 'rentPlan') {
    if (!row.code) return '缺少合同编号'
    if (row.hasRent) return ''
  }
  if (['renew', 'expand', 'rentPlan'].includes(key)) {
    if (String(status) === '7') return ''
    return terminationStates.includes(status) ? state + '，不能' + action.label : '入驻审批通过后才能' + action.label
  }
  if (key === 'entry') {
    if (canApply('entryApproval', status)) return ''
    return lockedStates.includes(status) && status !== '1' ? state + '，不能重复申请入驻' : '合同审批通过后才能申请入驻'
  }
  if (key === 'terminate') {
    if (canApply('leaseTerminationApproval', status)) return ''
    return terminationStates.includes(status) ? state + '，不能重复申请退租' : '入驻审批通过后才能申请退租'
  }
  if (key === 'submit') {
    if (!row.bound) return '请先绑定物业合同'
    return ['0', '3'].includes(status) ? '' : state + '，不能重复提交'
  }
  if (!matchesBinding(action, row)) {
    if (action.elevatorBound !== undefined) return action.elevatorBound ? noElevator : '已绑定电梯协议'
    return action.bound ? '请先绑定物业合同' : '已绑定物业合同'
  }
  if (action.disabled?.includes(status)) return state + '，暂不能' + (key === 'attachments' ? '管理附件' : action.label + action.group)
  return ''
}
