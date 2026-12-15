<template>
  <div v-loading="submitting" class="lease-countersign">
    <el-form v-if="isReady" class="approval-options" label-width="150px" @submit.native.prevent>
      <el-form-item v-for="field in approvalFields" :key="field.key" :label="field.label" required>
        <el-radio-group v-model="approval[field.key]">
          <el-radio v-for="option in field.options" :key="option" :label="option">{{ option }}</el-radio>
        </el-radio-group>
        <el-input
          v-if="field.key === 'depApprovalTimeliness' && isOtherTimeliness"
          v-model="approval.content1"
          class="timeliness-detail"
          size="small"
          aria-label="其他审批时效详情"
          placeholder="请输入具体审批时效" />
      </el-form-item>
      <el-form-item label="涉及金额">
        <el-input v-model.trim="approval.money" inputmode="decimal" placeholder="选填" clearable>
          <template slot="append">元</template>
        </el-input>
      </el-form-item>
      <el-form-item label="身份证号/信用代码">
        <el-input v-model.trim="approval.idNumber" placeholder="选填，请输入身份证号/信用代码" clearable />
      </el-form-item>
      <el-form-item label="开户银行及账号">
        <el-input v-model.trim="approval.bankAccount" placeholder="选填，请输入开户银行及账号" clearable />
      </el-form-item>
    </el-form>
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
    <div v-else v-loading="loading" class="lease-loading" element-loading-text="加载会签流程…" />
  </div>
</template>

<script>
import { P8Form as FormList } from 'p8-components-ui'
import { approvalFields, approvalValues } from '../../product/ContractManage/shared/approvalFields'
import { contractAttachments, uploadEntry } from '../../product/ContractManage/shared/contractAttachments'
import { contractFormFromRecord, contractRecordId, propertyContractLink, queryContractRecord } from '../../product/ContractManage/shared/contractTemplate'
import processApproveMixin from './tools/processApproveMixin'

export default {
  name: 'LeaseContractCountersign',
  components: { FormList },
  mixins: [processApproveMixin],
  data() {
    return {
      processDefinitionKey: 'leaseContractCountersign',
      approvalFields,
      approval: approvalValues({}),
      loadError: '',
      submitting: false,
      leaseProperty: null
    }
  },
  computed: {
    isOtherTimeliness() {
      return this.approval.depApprovalTimeliness === '其他'
    },
    contractIds() {
      const record = this.row[0] || {}
      const leaseContractId = contractRecordId(record)
      const lookupId = this.leaseProperty?.leaseContractId === leaseContractId ? this.leaseProperty.id : ''
      return { leaseContractId, propertyContractId: propertyContractLink(record).id || lookupId }
    },
    selectionError() {
      if (this.row.length !== 1 || !this.contractIds.leaseContractId || !['', 'office_lease', 'factory_lease'].includes(contractFormFromRecord(this.row[0]).templateKind)) {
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
        const lease = await queryContractRecord(this.$api, leaseContractId)
        this.approval = approvalValues(lease, this.row[0])
        if (!['', 'office_lease', 'factory_lease'].includes(contractFormFromRecord(lease).templateKind)) throw new Error('请选择一份租赁合同发起会签')
        this.leaseProperty = { leaseContractId, id: propertyContractLink(lease).id }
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
      const missing = approvalFields.find((field) => !field.options.includes(this.approval[field.key]))
      if (missing) return this.$message.warning('请选择' + missing.label)
      const detail = this.isOtherTimeliness ? this.approval.content1.trim() : ''
      if (this.isOtherTimeliness && !detail) return this.$message.warning('请输入具体审批时效')
      const amount = String(this.approval.money ?? '').trim()
      if (amount && !/^\d+(?:\.\d+)?$/.test(amount)) return this.$message.warning('请填写有效的涉及金额')
      this.submitting = true
      try {
        const approval = { ...this.approval, content1: detail, money: amount || null }
        // 编辑接口会重建附件关联，提交前重新读取，避免覆盖弹窗打开后新增的附件。
        const lease = await queryContractRecord(this.$api, leaseContractId)
        if (this.contractIds.leaseContractId !== leaseContractId) return
        const uploadFiles = contractAttachments(lease, this.row[0]).map(uploadEntry)
        const saved = await this.$api['baseData.editContract']({ id: leaseContractId, ...approval, uploadFiles })
        if (saved == null || String(saved) === 'false' || String(saved.result) === 'false' || saved.success === false) {
          throw new Error(saved?.message || saved?.resultMsg || '保存合同会签信息失败')
        }
        const record = this.resolvedApproveInfoMap[0]
        const response = await this.$api['baseData.commitApprove']({
          businessId: [leaseContractId],
          processDefinitionKey: this.processDefinitionKey,
          beforehandParams: { ...this.buildBeforehandParams(formParams), ...this.contractIds },
          approveInfoMap: [{ ...record, ID: leaseContractId, ...this.contractIds }]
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

<style lang="scss">
.el-dialog__wrapper.dragDialog:has(.lease-countersign) {
  .el-dialog:not(.is-fullscreen) .el-dialog__body {
    height: auto !important;
    padding-bottom: 0;

    .dialogBody {
      height: auto !important;
      max-height: 75vh;
      overflow-y: auto;
    }
  }

  .lease-countersign {
    padding: 12px 8px 0;
    .approval-options {
      padding: 0 10px;
      border-bottom: 1px solid #ebeef5;
      .el-form-item {
        margin-bottom: 8px;
      }
    }
    .el-select {
      width: 100%;
    }
    .formList.el-form {
      height: auto !important;
      > .el-row.existBtn:first-child {
        height: auto;
        overflow: visible;
        padding-bottom: 0;
      }
      // P8Form 为绝对定位的按钮生成了透明占位行，按钮改为正常布局后无需占位。
      > .existBtn + .el-row:not(.formBtn) {
        display: none;
      }
      > .el-row.formBtn {
        position: static;
        background: #fff;
      }
    }
  }
}
</style>

<style scoped>
.lease-loading {
  min-height: 160px;
}
.el-radio {
  margin-right: 18px;
  line-height: 32px;
}
.timeliness-detail {
  width: 180px;
  max-width: 100%;
  margin-left: 10px;
  vertical-align: middle;
}
.process-actions {
  display: flex;
  justify-content: flex-end;
  padding: 10px;
}
</style>
