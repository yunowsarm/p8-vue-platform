import { recordField } from './contractTemplate'

export const categories = ['所租房屋平面图', '甲方营业执照复印件', '乙方营业执照复印件', '乙方法人或实际负责人身份证复印件', '补充协议', '其他附件']

export function storageName(data) {
  const path = data.filePath || data.fileUrl || data.url || ''
  return String(path).split(/[\\/]/).filter(Boolean).pop()
}

// 平台按文件存储名重新关联附件，旧关联 ID 仅用于下载和移除。
export function uploadEntry({ data, name }) {
  const filePath = storageName(data)
  if (!filePath) throw new Error('附件“' + name + '”缺少文件路径，已停止保存，请重新加载')
  return {
    name,
    fileName: name,
    filePath,
    url: filePath,
    fileType: data.fileType,
    type: data.type,
    confidentialite: data.confidentialite,
    moduleId: data.moduleId
  }
}

export function attachment(data, local) {
  return {
    data,
    local,
    id: data.id || data.attachmentId || data.ID || data.fileId,
    name: data.fileName || data.name || data.originalFileName || local?.name || storageName(data) || '未命名附件'
  }
}

export function contractAttachments(record = {}, row = {}) {
  const raw = recordField(record, 'uploadFiles') ?? recordField(row, 'uploadFiles') ?? []
  const files = typeof raw === 'string' ? JSON.parse(raw || '[]') : raw
  if (!Array.isArray(files)) throw new Error('合同附件格式异常，请重新加载')
  return files.map((entry) => attachment(typeof entry === 'string' ? { filePath: entry } : entry))
}

export async function attachmentBlob(api, attachmentId) {
  if (!attachmentId) throw new Error('缺少附件 ID')
  const response = await api['attachment.download']({ attachmentId }, { responseType: 'blob' })
  const blob = response?.data ?? response
  if (!(blob instanceof Blob) || /json|text\/html/i.test(blob.type)) throw new Error('附件下载失败')
  return blob
}
