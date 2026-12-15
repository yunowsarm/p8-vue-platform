export const columns = [
  { key: 'createTime', label: '创建时间', width: 168 },
  { key: 'code', label: '合同编号', width: 156 },
  { key: 'enterpriseFullname', label: '企业全称', width: 215 },
  { key: 'contactName', label: '联系人', width: 96 },
  { key: 'contactPhone', label: '联系电话', width: 132 },
  { key: 'rentalArea', label: '租赁面积（㎡）', width: 128, align: 'right' },
  { key: 'startDate', label: '租赁开始日期', width: 125 },
  { key: 'endDate', label: '租赁结束日期', width: 125 },
  { key: 'location', label: '租赁地点', width: 156 }
]

export const statuses = {
  0: { label: '未提交', type: 'info' },
  1: { label: '审批中', type: 'warning' },
  2: { label: '已通过', type: 'success' },
  3: { label: '未通过', type: 'danger' },
  5: { label: '物业合同未绑定', type: 'info' }
}

// 按钮顺序、显隐及禁用条件只在这里维护。
export const actions = [
  { key: 'create', label: '新建租赁合同' },
  { key: 'submit', label: '提交', title: '合同审批', disabled: ['1', '5'] },
  { key: 'progress', label: '查看流程图', disabled: ['0', '5'] },
  { key: 'attachments', label: '上传附件', title: '上传合同相关附件', disabled: ['1'] },
  { key: 'viewLease', label: '查看租赁合同', divided: true },
  { key: 'editLease', label: '修改租赁合同', disabled: ['1', '2'] },
  { key: 'bindProperty', label: '绑定物业合同', bound: false },
  { key: 'editProperty', label: '修改物业合同', bound: true, disabled: ['1', '2'] },
  { key: 'viewProperty', label: '查看物业合同', bound: true },
  { key: 'elevator', label: '电梯租赁协议' },
  { key: 'downloadLease', label: '下载租赁合同', divided: true },
  { key: 'downloadProperty', label: '下载物业合同', bound: true },
  { key: 'remove', label: '删除', divided: true, disabled: ['1', '2', '3'] }
]

export function availableActions(row) {
  return actions.filter((action) => !['create', 'submit'].includes(action.key) && (action.bound === undefined || action.bound === row.bound))
}

export function actionDisabled(action, row) {
  if (action.key === 'create') return false
  return !row?.id || !!action.disabled?.includes(row.status) || (action.bound !== undefined && action.bound !== row.bound)
}
