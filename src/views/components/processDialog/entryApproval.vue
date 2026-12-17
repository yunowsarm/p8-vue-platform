<template>
  <lease-application-dialog v-bind="$attrs" process-definition-key="entryApproval" v-on="$listeners" />
</template>

<script>
import LeaseApplicationDialog from './tools/LeaseApplicationDialog.vue'

export default {
  name: 'EntryApproval',
  inheritAttrs: false,
  components: { LeaseApplicationDialog }
}
</script>
