<template>
  <div v-loading="submitting" class="process-approve-dialog">
    <el-alert v-if="selectionError || loadError" :title="selectionError || loadError" type="error" :closable="false">
      <el-button v-if="!selectionError && loadError" type="text" @click="fetchTaskDefinition">重新加载</el-button>
    </el-alert>
    <form-list
      v-else-if="isReady && selectUserBeforehandDataSource.length"
      label-width="150px"
      :data-source="selectUserBeforehandDataSource"
      :form="selectUserBeforehandFormData"
      :is-custom-validate="true"
      @custom-validate="handleSubmit" />
    <div v-else-if="isReady" class="process-actions">
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit({})">提交</el-button>
    </div>
    <div v-else v-loading="loading" class="process-approve-dialog__loading" element-loading-text="加载会签流程…" />
  </div>
</template>

<script>
import { P8Form as FormList } from 'p8-components-ui'
import { contractFormFromRecord, contractRecordId, propertyContractLink, queryContractRecord } from '../../product/ContractManage/shared/contractTemplate'
import processApproveMixin from './tools/processApproveMixin'

export default {
  name: 'LeaseContractCountersign',
  components: { FormList },
  mixins: [processApproveMixin],
  data() {
    return {
      processDefinitionKey: 'leaseContractCountersign',
      loadError: '',
      submitting: false,
      leaseProperty: null
    }
  },
  computed: {
    contractIds() {
      const record = this.row[0] || {}
      const leaseContractId = contractRecordId(record)
      const lookupId = this.leaseProperty?.leaseContractId === leaseContractId ? this.leaseProperty.id : ''
      return { leaseContractId, propertyContractId: propertyContractLink(record).id || lookupId }
    },
    selectionError() {
      if (this.row.length !== 1 || !this.contractIds.leaseContractId || contractFormFromRecord(this.row[0]).templateKind.endsWith('_property')) {
        return '请选择一份租赁合同发起会签'
      }
      return ''
    }
  },
  methods: {
    async fetchTaskDefinition() {
      this.isReady = false
      this.loadError = ''
      this.loading = !this.selectionError
      if (this.selectionError) return

      try {
        const { leaseContractId } = this.contractIds
        if (!this.contractIds.propertyContractId) {
          const lease = await queryContractRecord(this.$api, leaseContractId)
          if (contractFormFromRecord(lease).templateKind.endsWith('_property')) throw new Error('请选择一份租赁合同发起会签')
          this.leaseProperty = { leaseContractId, id: propertyContractLink(lease).id }
        }
        const { propertyContractId } = this.contractIds
        if (!propertyContractId || propertyContractId === leaseContractId) throw new Error('当前租赁合同缺少有效的关联物业合同 ID')
        const response = await this.$api['PersonalProcessApproval.getTaskDefinition']({
          processDefinitionKey: this.processDefinitionKey,
          businessIds: []
        })
        if (!response?.result || String(response.result) === 'false') throw new Error(response?.resultMsg || '加载租赁合同会签流程失败')
        if (String(response.beforehand) === 'true') {
          if (!response.userTasks?.length) throw new Error('会签流程未返回可选审批节点')
          const leaders = await this.fetchDeptLeaderCandidates()
          this.applyDeptLeaderCandidates(response, leaders)
          this.buildDataSource(response)
        }
        this.isReady = true
      } catch (error) {
        this.loadError = error?.head?.message || error?.message || '加载租赁合同会签流程失败'
      } finally {
        this.loading = false
      }
    },
    getDefaultApproveInfoConfig() {
      const record = this.row[0] || {}
      return {
        [this.contractIds.leaseContractId]: {
          filed1: { label: '租赁合同编号', value: contractFormFromRecord(record).code },
          filed2: { label: '乙方公司', value: record.ENTERPRISE_FULLNAME || record.enterpriseFullname || '' }
        }
      }
    },
    async handleSubmit(formParams) {
      if (!this.isReady || this.submitting || this.selectionError) return
      const { leaseContractId, propertyContractId } = this.contractIds
      if (!propertyContractId || propertyContractId === leaseContractId) return
      this.submitting = true
      try {
        const record = this.resolvedApproveInfoMap[0]
        const response = await this.$api['baseData.commitApprove']({
          businessId: [leaseContractId],
          processDefinitionKey: this.processDefinitionKey,
          beforehandParams: { ...this.buildBeforehandParams(formParams), ...this.contractIds },
          approveInfoMap: [{ ...record, ID: leaseContractId, ...this.contractIds, property_contract_id: propertyContractId }]
        })
        if (String(response?.result) === 'false') throw new Error(response?.message || response?.resultMsg || '提交租赁合同会签失败')
        this.$message.success('提交成功')
        this.$emit('success', response)
        this.handleClose()
      } catch (error) {
        this.$message.error(error?.head?.message || error?.message || '提交租赁合同会签失败')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style lang="scss" src="./tools/processDialog.scss"></style>

<style scoped>
.process-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
}
</style>
