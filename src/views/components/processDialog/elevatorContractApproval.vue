<template>
  <div v-loading="loading || submitting" class="elevator-submit">
    <el-alert v-if="loadError" :title="loadError" type="error" :closable="false">
      <el-button type="text" @click="fetchTaskDefinition">重新加载</el-button>
    </el-alert>
    <template v-else-if="isReady">
      <div class="agreement-info">
        <strong>电梯协议编号 {{ agreement.code }}</strong>
        <span>租赁主合同编号 {{ agreement.values.mainContractCode }}</span>
        <span v-if="enterpriseFullname">{{ enterpriseFullname }}</span>
      </div>
      <el-form ref="approvers" :model="selectUserBeforehandFormData" label-width="140px" size="small" @submit.native.prevent>
        <el-form-item v-for="field in selectUserBeforehandDataSource" :key="field.fieldName" :label="field.labelText" :prop="field.fieldName" :rules="field.rules">
          <el-select v-model="selectUserBeforehandFormData[field.fieldName]" filterable clearable :multiple="field.fieldConfig.multiple" :placeholder="field.placeholder">
            <el-option v-for="option in field.options" :key="option.value" :value="option.value" :label="option.label" />
          </el-select>
        </el-form-item>
      </el-form>
      <footer>
        <el-button size="small" :disabled="submitting" @click="handleClose">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="handleSubmit">提交审批</el-button>
      </footer>
    </template>
  </div>
</template>

<script>
import processApproveMixin from './tools/processApproveMixin'
import { contractFormFromRecord, contractRecordId, queryContractRecord, recordField } from '../../product/ContractManage/shared/contractTemplate'

export default {
  name: 'ElevatorContractApproval',
  mixins: [processApproveMixin],
  data() {
    return {
      processDefinitionKey: 'elevatorContractApproval',
      agreement: null,
      loadError: '',
      submitting: false
    }
  },
  computed: {
    record() {
      return this.row[0] || {}
    },
    elevatorId() {
      const id = recordField(this.record, 'elevatorContractId')
      return String(id || (recordField(this.record, 'templateKind') === 'elevator_lease' && contractRecordId(this.record)) || this.businessIds[0] || '').trim()
    },
    enterpriseFullname() {
      return recordField(this.record, 'enterpriseFullname') || ''
    }
  },
  methods: {
    async fetchTaskDefinition() {
      this.loading = true
      this.isReady = false
      this.loadError = ''
      try {
        if (!this.elevatorId) throw new Error('请先绑定电梯协议')
        const detail = await queryContractRecord(this.$api, this.elevatorId)
        const agreement = contractFormFromRecord(detail)
        if (agreement.templateKind !== 'elevator_lease' || !agreement.code) throw new Error('未找到有效的电梯协议')
        if (String(recordField(detail, 'approveStatus')) === '1') throw new Error('该电梯协议正在审批中，请勿重复提交')
        this.agreement = agreement
        const tasks = await this.$api['PersonalProcessApproval.getTaskDefinition']({ processDefinitionKey: this.processDefinitionKey, businessIds: [] })
        if (String(tasks?.result) !== 'true') throw new Error(tasks?.resultMsg || '加载电梯审批流程失败')
        if (String(tasks.beforehand) === 'true') {
          if (!tasks.userTasks?.length) throw new Error('电梯审批流程未返回审批节点')
          this.applyDeptLeaderCandidates(tasks, await this.fetchDeptLeaderCandidates())
          this.buildDataSource(tasks)
        }
        this.isReady = true
      } catch (error) {
        this.loadError = error?.head?.message || error?.message || '电梯审批加载失败'
      } finally {
        this.loading = false
      }
    },
    getDefaultApproveInfoConfig() {
      return {
        [this.elevatorId]: {
          filed1: { label: '电梯协议编号', value: this.agreement.code },
          filed2: { label: '乙方公司', value: this.enterpriseFullname }
        }
      }
    },
    async handleSubmit() {
      if (this.submitting || !this.isReady) return
      this.submitting = true
      try {
        const valid = await this.$refs.approvers.validate().catch(() => false)
        if (!valid) return
        const id = this.elevatorId
        const info = {
          elevatorContractId: id,
          mainContractCode: this.agreement.values.mainContractCode,
          enterpriseFullname: this.enterpriseFullname
        }
        if (recordField(this.record, 'elevatorContractId')) info.leaseContractId = contractRecordId(this.record)
        const response = await this.$api['baseData.commitApprove']({
          processDefinitionKey: this.processDefinitionKey,
          businessId: [id],
          beforehandParams: { ...this.buildBeforehandParams(this.selectUserBeforehandFormData), ...info },
          approveInfoMap: [{ ...info, ID: id, id, code: this.agreement.code, templateKind: 'elevator_lease' }]
        })
        if (response == null || response === false || String(response.result) === 'false' || response.success === false) throw new Error(response?.resultMsg || response?.message || '电梯协议提交失败')
        this.$message.success('电梯协议已提交审批')
        this.$emit('success', response)
        this.handleClose()
      } catch (error) {
        this.$message.error(error?.head?.message || error?.message || '电梯协议提交失败')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped lang="scss">
.elevator-submit {
  min-height: 120px;
  padding: 12px 20px 16px;
  .agreement-info {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    padding: 12px;
    margin-bottom: 16px;
    background: #f3f7fb;
    color: #475569;
    overflow-wrap: anywhere;
  }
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
