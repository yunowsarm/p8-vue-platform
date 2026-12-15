<template>
  <elevator-contract :row="row" read-only />
</template>

<script>
import ElevatorContract from './index.vue'

export default {
  name: 'ElevatorContractView',
  components: { ElevatorContract },
  props: {
    row: { type: Array, default: () => [] }
  }
}
</script>
