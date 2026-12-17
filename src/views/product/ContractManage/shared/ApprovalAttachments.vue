<template>
  <section class="approval-files" aria-label="合同附件">
    <h3>
      合同附件
      <span>（{{ list.files.length }}）</span>
    </h3>
    <p v-if="list.error" role="alert">{{ list.error }}</p>
    <p v-else-if="!list.files.length">暂无附件</p>
    <div v-for="(file, index) in list.files" :key="index" class="file-row">
      <img :src="getFileTypeIcon(file.data)" alt="" width="24" height="24" />
      <div class="file-info">
        <strong>{{ file.name }}</strong>
        <span>{{ file.contract }} · {{ file.category }}</span>
      </div>
      <hint-button v-if="file.id" type="text" icon="el-icon-download" :loading="busy === file" :reason="busy ? '正在下载附件' : ''" @click="download(file)">下载</hint-button>
      <span v-else>缺少附件 ID</span>
    </div>
  </section>
</template>

<script>
import HintButton from './HintButton.vue'
import { saveAs } from 'file-saver'
import { getFileTypeIcon } from '@/utils/fileTypeIcon'
import { categories, contractAttachments, attachmentBlob } from './contractAttachments'

export default {
  components: { HintButton },
  name: 'ApprovalAttachments',
  props: {
    lease: { type: Object, default: null },
    property: { type: Object, default: null },
    row: { type: Object, required: true }
  },
  data() {
    return { busy: null }
  },
  computed: {
    list() {
      const files = []
      const errors = []
      const add = (contract, source, row) => {
        try {
          contractAttachments(source, row).forEach((file) => {
            const category = categories.includes(file.data.type) ? file.data.type : '其他附件'
            files.push({ ...file, contract, category })
          })
        } catch {
          errors.push(contract + '附件读取失败')
        }
      }
      add('租赁合同', this.lease?.source, this.row)
      add('物业合同', this.property?.source)
      return { files, error: errors.join('，') }
    }
  },
  beforeDestroy() {
    this.busy = null
  },
  methods: {
    getFileTypeIcon,
    async download(file) {
      if (this.busy) return
      this.busy = file
      try {
        const blob = await attachmentBlob(this.$api, file.id)
        if (this.busy === file) saveAs(blob, file.name)
      } catch (error) {
        if (this.busy === file) this.$message.error(error?.head?.message || error?.message || '附件读取失败')
      } finally {
        this.busy = null
      }
    }
  }
}
</script>

<style scoped>
.approval-files {
  margin-top: 12px;
  border: 1px solid #e4e7ed;
  background: white;
  color: #303133;
  font-size: 13px;
}
h3 {
  margin: 0;
  padding: 10px 14px;
  background: #f5f7fa;
  font-size: 14px;
}
p {
  margin: 10px 14px;
}
span,
p {
  color: #606266;
  font-weight: 400;
}
.file-row {
  display: flex;
  align-items: center;
  padding: 8px 14px;
  border-top: 1px solid #ebeef5;
}
.file-info {
  flex: 1;
  min-width: 0;
  margin: 0 12px;
  overflow-wrap: anywhere;
}
.file-info strong {
  display: block;
  font-weight: 500;
}
.file-info span {
  font-size: 12px;
}
</style>
