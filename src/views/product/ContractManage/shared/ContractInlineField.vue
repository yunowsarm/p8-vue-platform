<template>
  <span
    class="contract-inline-field"
    :class="{ 'is-highlighted': highlighted, 'is-select': options, 'is-disabled': disabled }"
    :title="label"
    contenteditable="false"
    @mousedown.stop
    @click.stop
    @dblclick.stop>
    <label :for="controlId" class="contract-inline-field__label">{{ label }}</label>
    <span class="contract-inline-field__measure" aria-hidden="true">{{ displayValue || '\u00a0' }}</span>
    <el-select
      v-if="options"
      :id="controlId"
      :value="value"
      :disabled="disabled"
      class="contract-inline-field__control"
      placeholder=" "
      clearable
      filterable
      default-first-option
      @input="$emit('input', $event)"
      @focus="$emit('focus', $event)">
      <el-option v-for="option in options" :key="option.value" :value="option.value" :label="option.label" />
    </el-select>
    <el-input v-else :id="controlId" :value="value" :disabled="disabled" class="contract-inline-field__control" @input="$emit('input', $event)" @focus="$emit('focus', $event)" />
  </span>
</template>

<script>
let nextControlId = 0

export default {
  name: 'ContractInlineField',
  props: {
    label: { type: String, required: true },
    value: { type: [String, Number], default: '' },
    options: { type: Array, default: undefined },
    highlighted: Boolean,
    disabled: Boolean
  },
  data() {
    nextControlId += 1
    return { controlId: 'contract-inline-field-' + nextControlId }
  },
  computed: {
    displayValue() {
      const option = this.options && this.options.find((item) => item.value === this.value)
      return option ? option.label : String(this.value == null ? '' : this.value)
    }
  }
}
</script>

<style lang="scss" scoped>
.contract-inline-field {
  position: relative;
  display: inline-block;
  min-width: min(5em, 100%);
  max-width: min(28em, 100%);
  margin: 0 0.15em;
  border-bottom: 1px solid currentColor;
  vertical-align: baseline;
  line-height: 1.4;
}

.contract-inline-field.is-select {
  min-width: min(7em, 100%);
}

.contract-inline-field:focus-within,
.contract-inline-field.is-highlighted {
  border-color: #187cab;
  background-color: #e6f4ff;
}

.contract-inline-field.is-disabled {
  color: #606266;
}

.contract-inline-field__label {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.contract-inline-field__measure {
  display: block;
  visibility: hidden;
  overflow: hidden;
  padding: 0 0.3em;
  white-space: pre;
}

.contract-inline-field__control {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  font: inherit;
}

.contract-inline-field__control ::v-deep .el-input {
  height: 100%;
  font: inherit;
}

.contract-inline-field__control ::v-deep .el-input__inner {
  height: 100%;
  padding: 0 0.3em;
  color: inherit;
  background-color: transparent;
  border: 0;
  font: inherit;
}

.contract-inline-field.is-select .contract-inline-field__measure,
.contract-inline-field.is-select ::v-deep .el-input__inner {
  padding-right: 2em;
}

.contract-inline-field__control ::v-deep .el-input__icon {
  line-height: 1.4;
}
</style>
