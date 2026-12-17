<template>
  <div v-loading="loading || submitting" class="lease-application">
    <el-alert v-if="loadError" :title="loadError" type="error" :closable="false">
      <el-button type="text" @click="fetchTaskDefinition">重新加载</el-button>
    </el-alert>
    <template v-else-if="isReady">
      <el-form label-width="140px" size="small" @submit.native.prevent>
        <template v-if="isEntry">
          <el-form-item label="申请日期">
            <el-date-picker v-model="application.applicationDate" type="date" value-format="yyyy-MM-dd" placeholder="选择申请日期" />
          </el-form-item>
          <el-form-item label="交付委托人">
            <el-input v-model.trim="application.deliveryAgent" placeholder="请输入交付委托人" />
          </el-form-item>
          <el-form-item label="交付日期">
            <el-date-picker v-model="application.deliveryDate" type="date" value-format="yyyy-MM-dd" placeholder="选择交付日期" />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="退租日期">
            <el-date-picker v-model="application.terminationDate" type="date" value-format="yyyy-MM-dd" placeholder="选择退租日期" />
          </el-form-item>
          <el-form-item label="退租办理人">
            <el-input v-model.trim="application.terminationAgent" placeholder="请输入退租办理人" />
          </el-form-item>
          <el-form-item label="搬迁日期">
            <el-date-picker v-model="application.moveOutDate" type="date" value-format="yyyy-MM-dd" placeholder="选择搬迁日期" />
          </el-form-item>
          <el-form-item label="退租性质">
            <el-radio-group v-model="application.terminationType">
              <el-radio v-for="item in ['正常到期', '提前退租', '违约', '其他']" :key="item" :label="item">{{ item }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </template>
        <el-form-item label="备注">
          <el-input v-model.trim="application.remark" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <el-form ref="approvers" :model="selectUserBeforehandFormData" label-width="140px" size="small" @submit.native.prevent>
        <el-form-item v-for="field in selectUserBeforehandDataSource" :key="field.fieldName" :label="field.labelText" :prop="field.fieldName" :rules="field.rules">
          <el-select v-model="selectUserBeforehandFormData[field.fieldName]" filterable clearable :multiple="field.fieldConfig.multiple" :placeholder="field.placeholder">
            <el-option v-for="option in field.options" :key="option.value" :value="option.value" :label="option.label" />
          </el-select>
        </el-form-item>
      </el-form>
      <footer>
        <hint-button size="small" :reason="submitting ? '正在提交审批' : ''" @click="handleClose">取消</hint-button>
        <hint-button size="small" type="primary" :loading="submitting" :reason="submitting ? '正在提交审批' : ''" @click="handleSubmit">提交{{ businessName }}审批</hint-button>
      </footer>
    </template>
  </div>
</template>

<script>
import HintButton from '@/views/product/ContractManage/shared/HintButton.vue'
import moment from 'moment'
import processApproveMixin from './processApproveMixin'
import { canApply } from '../../../product/ContractManage/shared/contractListConfig'
import { contractRecordId, recordField, queryContractRecord } from '../../../product/ContractManage/shared/contractTemplate'

export default {
  components: { HintButton },
  name: 'LeaseApplicationDialog',
  mixins: [processApproveMixin],
  props: {
    processDefinitionKey: { type: String, required: true }
  },
  data() {
    const fields =
      this.processDefinitionKey === 'entryApproval'
        ? { applicationDate: moment().format('YYYY-MM-DD'), deliveryAgent: '', deliveryDate: '' }
        : { terminationDate: '', terminationAgent: '', moveOutDate: '', terminationType: '' }
    return { application: { ...fields, remark: '' }, submitting: false, loadError: '' }
  },
  computed: {
    isEntry() {
      return this.processDefinitionKey === 'entryApproval'
    },
    businessName() {
      return this.isEntry ? '入驻' : '退租'
    },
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
    async checkStatus() {
      const lease = await queryContractRecord(this.$api, this.leaseId)
      const status = recordField(lease, 'approveStatus') ?? recordField(this.row[0], 'approveStatus')
      if (!canApply(this.processDefinitionKey, status)) throw new Error('当前合同状态不允许发起' + this.businessName + '审批，请刷新列表')
    },
    async fetchTaskDefinition() {
      this.loading = true
      this.isReady = false
      this.loadError = ''
      try {
        if (this.row.length !== 1 || !this.leaseId || !this.code) throw new Error('请选择一份租赁合同发起' + this.businessName + '审批')
        await this.checkStatus()
        const tasks = await this.$api['PersonalProcessApproval.getTaskDefinition']({ processDefinitionKey: this.processDefinitionKey, businessIds: [] })
        if (String(tasks?.result) !== 'true') throw new Error(tasks?.resultMsg || '加载' + this.businessName + '审批流程失败')
        if (String(tasks.beforehand) === 'true') {
          if (!tasks.userTasks?.length) throw new Error(this.businessName + '流程未返回审批节点')
          this.applyDeptLeaderCandidates(tasks, await this.fetchDeptLeaderCandidates())
          this.buildDataSource(tasks)
        }
        this.isReady = true
      } catch (error) {
        this.loadError = error?.head?.message || error?.message || '加载' + this.businessName + '审批流程失败'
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
        await this.checkStatus()
        const leaseContractId = this.leaseId
        const response = await this.$api['baseData.commitApprove']({
          processDefinitionKey: this.processDefinitionKey,
          businessId: [leaseContractId],
          beforehandParams: { ...this.buildBeforehandParams(this.selectUserBeforehandFormData), ...this.application, leaseContractId },
          approveInfoMap: [{ ...this.resolvedApproveInfoMap[0], ...this.application, ID: leaseContractId, leaseContractId }]
        })
        if (response == null || response === false || response.success === false || String(response.result) === 'false') {
          throw new Error(response?.resultMsg || response?.message || this.businessName + '审批提交失败')
        }
        this.$message.success('已提交' + this.businessName + '审批')
        this.$emit('success', response)
        this.handleClose()
      } catch (error) {
        this.$message.error(error?.head?.message || error?.message || this.businessName + '审批提交失败')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped lang="scss">
.lease-application {
  min-height: 90px;
  padding: 16px 20px;
  max-height: calc(100vh - 160px);
  overflow-y: auto;
  .el-select,
  .el-date-editor {
    width: 100%;
  }
  footer {
    padding-top: 12px;
    text-align: right;
    border-top: 1px solid #ebeef5;
  }
}
</style>
