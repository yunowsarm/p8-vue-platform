<template>
  <lease-approval-sheet v-bind="$attrs" process-key="leaseTerminationApproval" />
</template>

<script>
import LeaseApprovalSheet from './shared/LeaseApprovalSheet.vue'

export default {
  name: 'LeaseTerminationApprovalSheet',
  inheritAttrs: false,
  components: { LeaseApprovalSheet }
}
</script>
