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
      const elevator = this.record.elevatorContract
      const id = elevator?.id || recordField(this.record, 'elevatorContractId')
      if (id) return [{ id, elevatorApproveStatus: elevator?.elevatorApproveStatus }]
      return this.readOnly ? this.row : []
    }
  }
}
</script>
