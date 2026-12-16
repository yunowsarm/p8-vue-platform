<template>
  <div v-loading="loading || submitting" class="lease-termination">
    <el-alert v-if="loadError" :title="loadError" type="error" :closable="false">
      <el-button type="text" @click="fetchTaskDefinition">重新加载</el-button>
    </el-alert>
    <template v-else-if="isReady">
      <el-form ref="approvers" :model="selectUserBeforehandFormData" label-width="140px" size="small" @submit.native.prevent>
        <el-form-item v-for="field in selectUserBeforehandDataSource" :key="field.fieldName" :label="field.labelText" :prop="field.fieldName" :rules="field.rules">
          <el-select v-model="selectUserBeforehandFormData[field.fieldName]" filterable clearable :multiple="field.fieldConfig.multiple" :placeholder="field.placeholder">
            <el-option v-for="option in field.options" :key="option.value" :value="option.value" :label="option.label" />
          </el-select>
        </el-form-item>
      </el-form>
      <footer>
        <el-button size="small" :disabled="submitting" @click="handleClose">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="handleSubmit">提交退租审批</el-button>
      </footer>
    </template>
  </div>
</template>

<script>
import processApproveMixin from './tools/processApproveMixin'
import { contractRecordId, recordField } from '../../product/ContractManage/shared/contractTemplate'

export default {
  name: 'LeaseTerminationApproval',
  mixins: [processApproveMixin],
  data() {
    return { processDefinitionKey: 'leaseTerminationApproval', submitting: false, loadError: '' }
  },
  computed: {
    leaseId() {
      return contractRecordId(this.row[0] || {})
    },
    code() {
      return recordField(this.row[0], 'code') || recordField(this.row[0], 'contractCode')
    },
    company() {
      return this.row[0].ENTERPRISE_FULLNAME || recordField(this.row[0], 'enterpriseFullname') || ''
    }
  },
  methods: {
    async fetchTaskDefinition() {
      this.loading = true
      this.isReady = false
      this.loadError = ''
      try {
        if (this.row.length !== 1 || !this.leaseId || !this.code) throw new Error('请选择一份租赁合同发起退租审批')
        const tasks = await this.$api['PersonalProcessApproval.getTaskDefinition']({ processDefinitionKey: this.processDefinitionKey, businessIds: [] })
        if (String(tasks?.result) !== 'true') throw new Error(tasks?.resultMsg || '加载退租审批流程失败')
        if (String(tasks.beforehand) === 'true') {
          if (!tasks.userTasks?.length) throw new Error('退租流程未返回审批节点')
          this.applyDeptLeaderCandidates(tasks, await this.fetchDeptLeaderCandidates())
          this.buildDataSource(tasks)
        }
        this.isReady = true
      } catch (error) {
        this.loadError = error?.head?.message || error?.message || '加载退租审批流程失败'
      } finally {
        this.loading = false
      }
    },
    getDefaultApproveInfoConfig() {
      return {
        [this.leaseId]: {
          filed1: { label: '租赁合同编号', value: this.code },
          filed2: { label: '乙方公司', value: this.company }
        }
      }
    },
    async handleSubmit() {
      if (!this.isReady || this.submitting) return
      this.submitting = true
      try {
        if (!(await this.$refs.approvers.validate().catch(() => false))) return
        const leaseContractId = this.leaseId
        const response = await this.$api['baseData.commitApprove']({
          processDefinitionKey: this.processDefinitionKey,
          businessId: [leaseContractId],
          beforehandParams: { ...this.buildBeforehandParams(this.selectUserBeforehandFormData), leaseContractId },
          approveInfoMap: [{ ...this.resolvedApproveInfoMap[0], ID: leaseContractId, leaseContractId }]
        })
        if (response == null || response === false || response.success === false || String(response.result) === 'false') {
          throw new Error(response?.resultMsg || response?.message || '退租审批提交失败')
        }
        this.$message.success('已提交退租审批')
        this.$emit('success', response)
        this.handleClose()
      } catch (error) {
        this.$message.error(error?.head?.message || error?.message || '退租审批提交失败')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped lang="scss">
.lease-termination {
  min-height: 90px;
  padding: 12px 20px 16px;
  .el-select {
    width: 100%;
  }
  footer {
    padding-top: 12px;
    text-align: right;
    border-top: 1px solid #ebeef5;
  }
}
</style>
