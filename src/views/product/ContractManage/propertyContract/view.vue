<template>
  <contract-editor contract-type="property" :row="row" read-only />
</template>

<script>
import ContractEditor from '../shared/ContractEditor.vue'

export default {
  name: 'PropertyContractView',
  components: { ContractEditor },
  props: {
    row: {
      type: Array,
      default: () => []
    }
  }
}
</script>
