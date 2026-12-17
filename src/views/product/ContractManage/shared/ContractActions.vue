<template>
  <div class="contract-actions">
    <hint-button v-if="primary" type="text" :reason="disabledReason(primary.key, row)" @click="run(primary.key)">{{ primary.label }}</hint-button>
    <hint-button type="text" :reason="disabledReason('attachments', row)" @click="run('attachments')">附件</hint-button>
    <el-popover v-model="open" trigger="click" placement="bottom-end" :width="396" :visible-arrow="false" popper-class="lease-action-panel">
      <div v-if="open" class="action-groups" @keydown.esc="open = false">
        <div v-for="group in groups" :key="group.label" class="action-group" role="group" :aria-label="group.label">
          <span class="group-label">{{ group.label }}</span>
          <hint-button v-for="item in group.items" :key="item.key" type="text" :reason="disabledReason(item.key, row)" :aria-label="group.label + item.label" @click="run(item.key)">
            {{ item.label }}
          </hint-button>
        </div>
      </div>
      <el-button slot="reference" type="text" :aria-expanded="String(open)">
        更多
        <i :class="open ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" />
      </el-button>
    </el-popover>
  </div>
</template>

<script>
import HintButton from './HintButton.vue'
import { actionGroups, primaryAction } from './contractListConfig'

export default {
  name: 'ContractActions',
  components: { HintButton },
  props: {
    row: { type: Object, required: true },
    disabledReason: { type: Function, required: true }
  },
  data() {
    return { open: false }
  },
  computed: {
    primary() {
      return primaryAction(this.row)
    },
    groups() {
      return actionGroups(this.row)
    }
  },
  methods: {
    run(key) {
      this.open = false
      this.$emit('run', key)
    }
  }
}
</script>

<style scoped lang="scss">
.contract-actions {
  display: flex;
  align-items: center;
  justify-content: space-evenly;
  ::v-deep .el-button {
    margin: 0;
    padding: 8px 2px;
  }
}
.action-groups {
  max-height: min(50vh, 340px);
  overflow-y: auto;
}
.action-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0 8px;
  padding: 4px 0 4px 92px;
  & + & {
    border-top: 1px solid #ebeef5;
  }
  > .group-label {
    width: 84px;
    margin-left: -92px;
    color: #475569;
    font-weight: 600;
  }
  ::v-deep .el-button {
    margin: 0;
    padding: 8px 6px;
  }
}
</style>
