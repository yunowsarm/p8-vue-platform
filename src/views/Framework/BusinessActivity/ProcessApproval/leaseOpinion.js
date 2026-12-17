const fields = {
  entryApproval: {
    财务中心: ['租赁保证金', '租金', '物业费', '预买电', '电梯费', '排污费', '排污保证金'],
    物业部: ['电表底度', '水表底度']
  },
  leaseTerminationApproval: {
    财务中心: ['租赁押金', '预买电', '排污保证金', '应收租金', '应收物业费', '应收排污费', '应收供电设施费', '应收电梯费', '应收服务费', '应收电费', '应收水费', '提前退租违约金', '合计'],
    物业部: ['退场电表度数', '退场水表度数', '场地恢复情况（附客户搬迁验收表）']
  }
}

export function opinionFields(processKey, department) {
  return fields[processKey]?.[department] || []
}

export function opinionTemplate(processKey, department) {
  const labels = opinionFields(processKey, department)
  if (!labels.length) return undefined
  return [department + '意见', ...labels.map((label) => label + '：')].join('\n')
}

export default {
  computed: {
    leaseOpinionDepartments() {
      const { processKey, processTaskName, taskName } = this.selectedApproval || {}
      if (!Object.prototype.hasOwnProperty.call(fields, processKey)) return []
      const node = processTaskName || taskName || ''
      if (/财务/.test(node)) return ['财务中心']
      if (/物业/.test(node)) return ['物业部']
      // 会签节点可能没有部门名称，由审批人自行选择。
      return !node || /会签/.test(node) ? Object.keys(fields[processKey]) : []
    }
  },
  methods: {
    initialApprovalComment() {
      const { processKey, processTaskId } = this.selectedApproval || {}
      if (processTaskId && this.formData.taskId === processTaskId && fields[processKey]) return (this.$refs.form?.formData || this.formData).approvalComment
      if (this.leaseOpinionDepartments.length === 1) return opinionTemplate(processKey, this.leaseOpinionDepartments[0])
      return undefined
    },
    insertLeaseOpinion(department) {
      const template = opinionTemplate(this.selectedApproval.processKey, department)
      const form = this.$refs.form?.formData || this.formData
      const current = form.approvalComment || ''
      if (!template || current.includes(department + '意见')) return
      this.formData = { ...this.formData, ...form, approvalComment: current ? current + '\n' + template : template }
    },
    leaseOpinionParams(params) {
      // 保持意见选填，未填写的空模板不写入审批历史。
      if (!this.leaseOpinionDepartments.length || !params?.approvalComment) return params
      const blocks = this.leaseOpinionDepartments.map((dept) => opinionTemplate(this.selectedApproval.processKey, dept))
      const comment = params.approvalComment.trim()
      const untouched = blocks.includes(comment) || (blocks.length > 1 && [blocks.join('\n'), blocks.reverse().join('\n')].includes(comment))
      return untouched ? { ...params, approvalComment: '' } : params
    }
  }
}
