<template>
  <div class="contract-comparison" aria-label="合同审批及模板对比" role="region">
    <template v-if="contractRows.length === 1 && contractRows[0]">
      <div class="approval">
        <approval-summary :lease="selectedLeaseResult && selectedLeaseResult.details" :property="selectedProperty" :row="contractRows[0]" :has-elevator="Boolean(elevatorId)" />
        <approval-attachments :key="leaseKey" :lease="selectedLeaseResult && selectedLeaseResult.details" :property="selectedProperty" :row="contractRows[0]" />
      </div>
      <contract-editor :key="leaseKey" class="comparison-pane" contract-type="lease" :row="contractRows" read-only compare-with-template @lease-details="updateLeaseDetails" />
      <contract-editor
        v-if="propertyLink.id"
        :key="leaseKey + '-property-' + propertyLink.id"
        class="comparison-pane"
        contract-type="property"
        :row="propertyRows"
        read-only
        compare-with-template
        @property-details="propertyResult = $event" />
      <section v-else class="missing-property" aria-label="物业合同正文">
        <h2>物业合同</h2>
        <p aria-live="polite">{{ propertyMessage }}</p>
      </section>
      <contract-editor
        v-if="elevatorId"
        :key="leaseKey + '-elevator-' + elevatorId"
        class="comparison-pane elevator-pane"
        contract-type="elevator"
        :row="[{ id: elevatorId }]"
        read-only
        compare-with-template />
    </template>
    <p v-else class="missing-selection">请选择一份租赁合同查看</p>
  </div>
</template>

<script>
import ApprovalAttachments from './shared/ApprovalAttachments.vue'
import ApprovalSummary from './shared/ApprovalSummary.vue'
import ContractEditor from './shared/ContractEditor.vue'
import { contractFormFromRecord, contractRecordId, propertyContractLink, recordField } from './shared/contractTemplate'

function leaseRecordKey(record) {
  return 'lease-' + (contractRecordId(record) || contractFormFromRecord(record).code)
}

export default {
  name: 'CompareContracts',
  components: { ContractEditor, ApprovalSummary, ApprovalAttachments },
  props: {
    row: {
      type: Array,
      default: () => []
    },
    leaseContractId: { type: [String, Number], default: '' },
    propertyContractId: { type: [String, Number], default: '' },
    elevatorContractId: { type: [String, Number], default: null },
    businessKey: { type: [String, Number], default: '' },
    currEntityId: { type: [String, Number], default: '' },
    selectedApproval: { type: Object, default: () => ({}) },
    beforehandParams: { type: Object, default: () => ({}) }
  },
  data() {
    return { leaseResult: null, propertyResult: null }
  },
  computed: {
    elevatorId() {
      // 提交时的空值也属于审批快照，不能用后来绑定的电梯协议覆盖。
      const params = this.beforehandParams || {}
      const snapshot = params.elevatorContractId ?? this.selectedApproval?.beforehandParams?.elevatorContractId ?? this.elevatorContractId
      if (snapshot != null) return String(snapshot).trim()
      if (params.leaseContractId || this.leaseContractId || this.businessKey || this.selectedApproval?.businessKey) return ''
      return String(recordField(this.contractRows[0] || {}, 'elevatorContractId') ?? '').trim()
    },
    contractRows() {
      if (this.row.length) return this.row
      const id = this.leaseContractId || this.beforehandParams?.leaseContractId || this.businessKey || this.currEntityId || this.selectedApproval?.businessKey
      if (!id) return []
      const propertyContractId = this.propertyContractId || this.beforehandParams?.propertyContractId
      return [{ id, propertyContractId }]
    },
    leaseKey() {
      return leaseRecordKey(this.contractRows[0] || {})
    },
    selectedLeaseResult() {
      return this.leaseResult?.key === this.leaseKey ? this.leaseResult : null
    },
    propertyLink() {
      const rowLink = propertyContractLink(this.contractRows[0] || {})
      const detailLink = this.selectedLeaseResult?.details?.propertyLink
      return { id: rowLink.id || detailLink?.id, exists: detailLink?.exists ?? rowLink.exists }
    },
    selectedProperty() {
      return this.propertyResult && leaseRecordKey(this.propertyResult.record) === this.leaseKey && this.propertyResult.record.propertyContractId === this.propertyLink.id
        ? this.propertyResult.details
        : null
    },
    propertyRows() {
      const record = this.contractRows[0] || {}
      const code = contractFormFromRecord(record).code || this.selectedLeaseResult?.details?.code
      return [{ ...record, code, propertyContractId: this.propertyLink.id }]
    },
    propertyMessage() {
      if (!this.selectedLeaseResult && contractRecordId(this.contractRows[0] || {})) return '正在查找关联物业合同…'
      if (this.propertyLink.exists === false) return '该租赁合同尚未绑定物业合同'
      if (this.selectedLeaseResult && !this.selectedLeaseResult.details) return '未能读取租赁合同详情，无法查找物业合同'
      return '租赁合同详情未返回关联物业合同 ID'
    }
  },
  methods: {
    updateLeaseDetails({ record, details }) {
      const key = leaseRecordKey(record)
      if (key === this.leaseKey) this.leaseResult = { key, details }
    }
  }
}
</script>

<style lang="scss" scoped>
.contract-comparison {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: auto minmax(420px, 1fr);
  grid-auto-rows: minmax(420px, 65vh);
  gap: 12px;
  height: calc(100vh - 110px);
  max-height: 100%;
  min-height: 0;
  min-width: 0;
  padding: 8px 12px 12px;
  overflow-y: auto;
}

.approval,
.elevator-pane {
  min-width: 0;
  grid-column: 1 / -1;
}

.comparison-pane {
  height: 100%;
  min-width: 0;
  min-height: 0;
  margin: 0;

  ::v-deep .list-main {
    padding: 0;
  }
}

.missing-property {
  min-height: 0;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;
  overflow-y: auto;

  h2 {
    display: flex;
    align-items: center;
    min-height: 47px;
    margin: 0;
    padding: 0 14px;
    border-bottom: 1px solid #ebeef5;
    border-radius: 5px 5px 0 0;
    background: #f8fafc;
    color: #303133;
    font-size: 15px;
    font-weight: 600;
  }

  p {
    margin: 16px 14px;
    color: #606266;
  }
}

.missing-selection {
  grid-column: 1 / -1;
  margin: 8px 0;
  color: #606266;
}

@media (max-width: 760px) {
  .contract-comparison {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
    grid-auto-rows: min(100%, clamp(240px, 65vh, 520px));
    overflow-y: auto;
    overscroll-behavior-y: contain;
  }
}
</style>
