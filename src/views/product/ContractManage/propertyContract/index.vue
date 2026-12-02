<template>
  <contract-editor contract-type="property" :row="savedContractRows" :parent-lease="savedContractRows.length ? null : selectedRecord" v-on="$listeners" />
</template>

<script>
import ContractEditor from '../shared/ContractEditor.vue'
import { contractFormFromRecord, propertyContractLink } from '../shared/contractTemplate'

export default {
  name: 'PropertyContract',
  components: { ContractEditor },
  props: {
    row: {
      type: Array,
      default: () => []
    }
  },
  computed: {
    selectedRecord() {
      return this.row.length === 1 ? this.row[0] : null
    },
    savedContractRows() {
      const record = this.selectedRecord
      if (!record) return []
      const { id, exists } = propertyContractLink(record)
      return id || exists || contractFormFromRecord(record).templateKind.endsWith('_property') ? this.row : []
    }
  }
}
</script>
