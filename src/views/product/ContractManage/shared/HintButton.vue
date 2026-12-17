<template>
  <el-button v-if="!reason" v-bind="$attrs" v-on="$listeners"><slot /></el-button>
  <el-tooltip v-else placement="top" :content="reason" :open-delay="150">
    <span class="disabled-trigger" tabindex="0" role="button" aria-disabled="true" :aria-label="$attrs['aria-label']" @click.stop>
      <el-button v-bind="$attrs" disabled><slot /></el-button>
    </span>
  </el-tooltip>
</template>

<script>
export default {
  name: 'HintButton',
  inheritAttrs: false,
  props: { reason: { type: String, default: '' } }
}
</script>

<style scoped>
.disabled-trigger {
  display: inline-flex;
  cursor: not-allowed;
  vertical-align: middle;
}
.disabled-trigger .el-button {
  pointer-events: none;
}
</style>
