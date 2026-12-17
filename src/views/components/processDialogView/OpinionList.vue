<template>
  <div class="approval-opinions" tabindex="0">
    <div v-for="(row, index) in rows" :key="index" class="record">
      <div class="record-header">
        <strong>{{ row.actName }} {{ row.userName }}</strong>
        <span>{{ row.yesOrNo || '待审批' }}</span>
        <time v-if="row.approvalTime">{{ formatTime(row.approvalTime) }}</time>
      </div>
      <div v-if="row.opinion || row.yesOrNo" class="opinion">{{ row.opinion || '未填写意见' }}</div>
    </div>
  </div>
</template>

<script>
import moment from 'moment'

export default {
  props: { rows: { type: Array, required: true } },
  methods: {
    formatTime(value) {
      return moment(value).format('YYYY-MM-DD HH:mm')
    }
  }
}
</script>

<style scoped>
.approval-opinions {
  max-height: 50vh;
  overflow: auto;
  line-height: 1.6;
  font-size: 14px;
  color: #303133;
  overflow-wrap: anywhere;
}
.record + .record {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #dcdfe6;
}
.record-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
}
time {
  margin-left: auto;
  white-space: nowrap;
  color: #606266;
  font-size: 12px;
}
.opinion {
  margin-top: 4px;
  white-space: pre-wrap;
}
.approval-opinions.diagram-tooltip {
  position: fixed;
  width: 380px;
  max-width: calc(100vw - 24px);
  box-sizing: border-box;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #c6e2ff;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16);
}
</style>
