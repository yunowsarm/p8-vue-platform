<template>
  <section v-loading="loading" class="contract-attachments" aria-label="合同附件">
    <el-alert v-if="error" type="error" :title="error" :closable="false">
      <el-button v-if="contractId" type="text" @click="load">重新加载</el-button>
    </el-alert>
    <template v-else-if="!loading">
      <header>
        <div class="contract-code">
          <i class="el-icon-document" aria-hidden="true" />
          合同编号
          <strong>{{ code || '—' }}</strong>
        </div>
        <span>{{ locked ? '附件仅供查看和下载' : '支持多选，保存后生效' }}</span>
      </header>
      <div class="attachment-list">
        <section v-for="group in groups" :key="group.type" class="attachment-group">
          <div class="group-title">
            <h3>{{ group.type }}</h3>
            <span class="file-count" :class="{ populated: group.files.length }">{{ group.files.length ? group.files.length + ' 个文件' : '未上传' }}</span>
            <el-upload v-if="!locked" action="" multiple :show-file-list="false" :disabled="saving" :http-request="(options) => upload(options.file, group)" :on-error="uploadFailed">
              <hint-button size="small" type="text" icon="el-icon-upload2" :reason="saving ? '正在保存附件' : ''" :aria-label="'上传' + group.type">
                {{ group.files.length ? '继续上传' : '上传文件' }}
              </hint-button>
            </el-upload>
          </div>
          <div v-for="(item, index) in group.files" :key="index" class="attachment-file">
            <i class="el-icon-document" aria-hidden="true" />
            <button v-if="item.local || item.id" type="button" class="filename" @click="download(item)">{{ item.name }}</button>
            <span v-else class="filename">{{ item.name }}</span>
            <span v-if="item.local" class="new-file">待保存</span>
            <hint-button v-if="!locked" type="text" :reason="saving ? '正在保存附件' : ''" :aria-label="'移除' + item.name" @click="remove(group, index)">移除</hint-button>
          </div>
        </section>
      </div>
      <footer>
        <span aria-live="polite">{{ pending ? '正在上传 ' + pending + ' 个文件' : '共 ' + files.length + ' 个附件' }}</span>
        <hint-button size="small" :reason="pendingReason" @click="$emit('close')">{{ locked ? '关闭' : '取消' }}</hint-button>
        <hint-button v-if="!locked" size="small" type="primary" :loading="saving" :reason="pendingReason || (!changed ? '请先上传或移除附件' : '')" @click="save">保存</hint-button>
      </footer>
    </template>
  </section>
</template>

<script>
import HintButton from './shared/HintButton.vue'
import { saveAs } from 'file-saver'
import { contractFormFromRecord, contractRecordId, queryContractRecord, recordField } from './shared/contractTemplate'
import { categories, storageName, uploadEntry, attachment, contractAttachments, attachmentBlob } from './shared/contractAttachments'

export default {
  components: { HintButton },
  name: 'ContractUploadAttachments',
  props: {
    readOnly: Boolean,
    row: { type: Array, default: () => [] }
  },
  data() {
    return {
      code: '',
      detailLocked: false,
      groups: [],
      removed: [],
      loading: false,
      error: '',
      pending: 0,
      saving: false,
      version: 0
    }
  },
  computed: {
    pendingReason() {
      if (this.saving) return '正在保存附件'
      return this.pending ? '请等待附件上传完成' : ''
    },
    locked() {
      return this.readOnly || this.detailLocked
    },
    contractId() {
      return this.row.length === 1 && this.row[0] ? contractRecordId(this.row[0]) : ''
    },
    files() {
      return this.groups.flatMap((group) => group.files)
    },
    changed() {
      return this.removed.length > 0 || this.files.some((item) => item.local)
    }
  },
  watch: {
    contractId: { immediate: true, handler: 'load' }
  },
  beforeDestroy() {
    this.version++
  },
  methods: {
    async load() {
      const version = ++this.version
      this.groups = categories.map((type) => ({ type, files: [] }))
      this.removed = []
      this.pending = 0
      this.saving = false
      this.loading = !!this.contractId
      this.error = this.contractId ? '' : '请选择一份已保存的合同'
      if (!this.contractId) return
      try {
        const record = await queryContractRecord(this.$api, this.contractId)
        if (version !== this.version) return
        this.detailLocked = ['1', '6', '9', '10'].includes(String(recordField(record, 'approveStatus')))
        this.code = contractFormFromRecord(record).code || contractFormFromRecord(this.row[0]).code
        contractAttachments(record, this.row[0]).forEach((file) => {
          const group = this.groups.find((item) => item.type === file.data.type) || this.groups[this.groups.length - 1]
          group.files.push(file)
        })
      } catch (error) {
        if (version === this.version) this.error = error?.head?.message || error.message || '合同附件加载失败'
      } finally {
        if (version === this.version) this.loading = false
      }
    },
    async upload(file, group) {
      if (this.locked) return
      const version = this.version
      this.pending++
      try {
        const body = new FormData()
        body.append('thefile', file)
        const response = await this.$api['attachment.upload'](body)
        if (version !== this.version) return
        const result = response?.data ?? response
        const data = Array.isArray(result) ? result[0] : result
        if (!data || !storageName(data)) throw new Error('上传接口未返回有效附件信息')
        group.files.push(attachment({ ...data, type: group.type, fileName: data.fileName || file.name }, file))
      } finally {
        if (version === this.version) this.pending--
      }
    },
    uploadFailed(error, file) {
      this.$message.error(file.name + ' 上传失败，' + (error?.head?.message || error?.message || '请重试'))
    },
    remove(group, index) {
      if (this.locked) return
      const [item] = group.files.splice(index, 1)
      if (!item.local) this.removed.push(item.data)
    },
    async download(item) {
      try {
        if (item.local) return saveAs(item.local, item.name)
        const blob = await attachmentBlob(this.$api, item.id)
        saveAs(blob, item.name)
      } catch (error) {
        this.$message.error(error?.head?.message || error.message || '附件下载失败')
      }
    },
    async save() {
      if (this.locked || !this.contractId || this.loading || this.error || this.saving || this.pending || !this.changed) return
      const version = this.version
      this.saving = true
      try {
        const result = await this.$api['baseData.editContract']({
          id: this.contractId,
          uploadFiles: this.files.map(uploadEntry),
          delFile: this.removed
        })
        if (version !== this.version) return
        if (result == null || String(result) === 'false' || String(result.result) === 'false' || result.success === false) {
          throw new Error(result?.message || result?.resultMsg || '合同附件保存失败')
        }
        this.$message.success('合同附件已保存')
        this.$emit('success', result)
        this.$emit('close')
      } catch (error) {
        if (version === this.version) this.$message.error(error?.head?.message || error.message || '合同附件保存失败')
      } finally {
        if (version === this.version) this.saving = false
      }
    }
  }
}
</script>

<style lang="scss">
.el-dialog__wrapper.dragDialog:not(.isminimize) .el-dialog:not(.is-fullscreen):has(.contract-attachments) {
  width: min(740px, 94vw) !important;
  height: auto !important;
  .el-dialog__body,
  .dialogBody {
    height: auto !important;
    padding-bottom: 0;
  }
}
</style>

<style scoped lang="scss">
.contract-attachments {
  display: flex;
  flex-direction: column;
  min-height: 120px;
  max-height: 78vh;
  padding: 16px 20px 0;
  box-sizing: border-box;
  color: #303133;
  font-size: 14px;
}
header,
footer,
.group-title,
.attachment-file {
  display: flex;
  align-items: center;
  gap: 10px;
}
header,
footer {
  padding: 12px 0;
  flex-wrap: wrap;
  color: #606266;
  font-size: 13px;
}
header {
  background: #f3f7fc;
  padding: 12px 14px;
  border-radius: 6px;
  margin-bottom: 6px;
}
.contract-code {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-wrap: anywhere;
  strong {
    color: #233750;
  }
  i {
    color: #1675b6;
    font-size: 17px;
  }
}
.contract-code,
footer > span[aria-live] {
  margin-right: auto;
}
.attachment-list {
  overflow-y: auto;
  border-bottom: 1px solid #e2e8f0;
  min-height: 0;
}
.attachment-group {
  padding: 8px 10px;
  & + & {
    border-top: 1px solid #ebeef5;
  }
}
h3 {
  margin: 0 auto 0 0;
  font-size: 14px;
  font-weight: 500;
}
.file-count,
.new-file {
  font-size: 12px;
  color: #747e8c;
  white-space: nowrap;
}
.file-count {
  min-width: 60px;
  text-align: center;
}
.populated {
  color: #21835b;
}
.new-file {
  color: #98610c;
}
.group-title ::v-deep .el-button--text {
  min-width: 84px;
  color: #126eac;
  background: #fff;
  border: 1px solid #bcd7ec;
  padding: 7px 10px;
  &:hover {
    background: #edf6ff;
  }
}
.attachment-file {
  margin-top: 6px;
  padding: 4px 10px;
  background: #f7f9fb;
  border-radius: 4px;
  font-size: 13px;
  color: #65758a;
  .el-button {
    color: #c0392b;
    padding: 6px 0;
  }
}
.filename {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  text-align: left;
  font: inherit;
}
button.filename {
  border: 0;
  padding: 4px 0;
  background: transparent;
  color: #1675b6;
  cursor: pointer;
  &:hover {
    text-decoration: underline;
  }
}
</style>
