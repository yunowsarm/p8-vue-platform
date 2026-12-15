<template>
  <div class="contract-actions">
    <el-button type="text" :disabled="disabled(primary.key, row)" @click="run(primary.key)">{{ primary.label }}</el-button>
    <el-button type="text" :disabled="disabled('attachments', row)" @click="run('attachments')">附件</el-button>
    <el-popover v-model="open" trigger="click" placement="bottom-end" :width="302" :visible-arrow="false" popper-class="lease-action-panel">
      <div v-if="open" class="action-groups" @keydown.esc="open = false">
        <div v-for="group in groups" :key="group.label" class="action-group" role="group" :aria-label="group.label">
          <span>{{ group.label }}</span>
          <el-button
            v-for="item in group.items"
            :key="item.key"
            type="text"
            :class="{ danger: item.key === 'remove' }"
            :disabled="disabled(item.key, row)"
            :aria-label="group.label + item.label"
            @click="run(item.key)">
            {{ item.label }}
          </el-button>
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
import { actionGroups, primaryAction } from './contractListConfig'

export default {
  name: 'ContractActions',
  props: {
    row: { type: Object, required: true },
    disabled: { type: Function, required: true }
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
  .el-button {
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
  > span {
    width: 84px;
    margin-left: -92px;
    color: #475569;
    font-weight: 600;
  }
  .el-button {
    margin: 0;
    padding: 8px 6px;
  }
  .danger:not(.is-disabled) {
    color: #c0392b;
  }
}
</style>
