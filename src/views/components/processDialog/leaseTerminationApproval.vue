<template>
  <lease-application-dialog v-bind="$attrs" process-definition-key="leaseTerminationApproval" v-on="$listeners" />
</template>

<script>
import LeaseApplicationDialog from './tools/LeaseApplicationDialog.vue'

export default {
  name: 'LeaseTerminationApproval',
  inheritAttrs: false,
  components: { LeaseApplicationDialog }
}
</script>
