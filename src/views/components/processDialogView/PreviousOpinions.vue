<template>
  <el-popover v-if="rows.length" placement="top-start" trigger="click" width="440">
    <opinion-list :rows="rows" />
    <el-button slot="reference" type="text" size="mini" icon="el-icon-document">此前审批意见（{{ rows.length }}）</el-button>
  </el-popover>
</template>

<script>
import { Popover } from 'element-ui'
import OpinionList from './OpinionList.vue'

export default {
  components: { OpinionList, 'el-popover': Popover },
  props: { approval: { type: Object, required: true } },
  data() {
    return { rows: [] }
  },
  async created() {
    const { processDefId, processInstId } = this.approval
    try {
      const result = await this.$api['PersonalProcessApproval.approvalInfos']({
        businessId: '',
        processDefinitionKey: '',
        processDefinitionId: processDefId,
        processInstanceId: processInstId
      })
      this.rows = (result.approvalInfo || []).filter((row) => row.actType === 'userTask' && row.opinion && row.opinion.trim() && (row.yesOrNo || row.approvalTime))
    } catch (error) {
      console.warn('此前审批意见加载失败', error)
    }
  }
}
</script>
