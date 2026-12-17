<template>
  <lease-approval-sheet v-bind="$attrs" process-key="entryApproval" />
</template>

<script>
import LeaseApprovalSheet from './shared/LeaseApprovalSheet.vue'

export default {
  name: 'EntryApprovalSheet',
  inheritAttrs: false,
  components: { LeaseApprovalSheet }
}
</script>
