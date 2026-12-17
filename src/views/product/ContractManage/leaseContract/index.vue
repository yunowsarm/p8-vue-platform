<template>
  <contract-editor contract-type="lease" :row="row" :copy-source="copySource" :business-type="businessType" v-on="$listeners" />
</template>

<script>
import ContractEditor from '../shared/ContractEditor.vue'

export default {
  name: 'ContractManage',
  components: { ContractEditor },
  props: {
    copySource: { type: Object, default: null },
    businessType: { type: String, default: '' },
    row: {
      type: Array,
      default: () => []
    }
  }
}
</script>
