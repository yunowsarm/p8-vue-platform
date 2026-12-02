<template>
  <contract-editor contract-type="lease" :row="row" read-only />
</template>

<script>
import ContractEditor from '../shared/ContractEditor.vue'

export default {
  name: 'LeaseContractView',
  components: { ContractEditor },
  props: {
    row: {
      type: Array,
      default: () => []
    }
  }
}
</script>
