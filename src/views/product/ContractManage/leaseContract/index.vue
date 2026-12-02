<template>
  <contract-editor contract-type="lease" :row="row" v-on="$listeners" />
</template>

<script>
import ContractEditor from '../shared/ContractEditor.vue'

export default {
  name: 'ContractManage',
  components: { ContractEditor },
  props: {
    row: {
      type: Array,
      default: () => []
    }
  }
}
</script>
