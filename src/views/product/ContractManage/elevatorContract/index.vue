<template>
  <contract-editor contract-type="elevator" :row="agreementRows" :parent-lease="agreementRows.length ? null : record" :read-only="readOnly" v-on="$listeners" />
</template>

<script>
import ContractEditor from '../shared/ContractEditor.vue'
import { contractFormFromRecord, recordField } from '../shared/contractTemplate'

export default {
  name: 'ElevatorContract',
  components: { ContractEditor },
  props: {
    row: { type: Array, default: () => [] },
    readOnly: Boolean
  },
  computed: {
    record() {
      return this.row.length === 1 ? this.row[0] : null
    },
    agreementRows() {
      if (!this.record) return []
      if (contractFormFromRecord(this.record).templateKind === 'elevator_lease') return this.row
      // 文档暂未约定主合同的关联电梯 ID，列表可直接传电梯协议记录。
      const id = recordField(this.record, 'elevatorContractId')
      if (id) return [{ id }]
      return this.readOnly ? this.row : []
    }
  }
}
</script>
