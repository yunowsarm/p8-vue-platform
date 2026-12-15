import { contractFormFromRecord, queryContractRecord } from './contractTemplate'

const WORD_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

function wordFilename(templateKind, code) {
  const type = templateKind === 'elevator_lease' ? '电梯租赁协议' : templateKind?.endsWith('_property') ? '物业合同' : '租赁合同'
  const safeCode = code.replace(/[\\/:*?"<>|]/g, '_')
  return `${type}_${safeCode}.docx`
}

async function downloadErrorMessage(body) {
  if (body instanceof Blob) {
    body = await body.slice(0, 65536).text()
  }
  if (typeof body === 'string') {
    const text = body.trim()
    try {
      body = JSON.parse(text)
    } catch {
      return text.length <= 200 && !/^(?:<|\{|\[)/.test(text) ? text : ''
    }
  }
  const message = body?.head?.message || body?.message || body?.error || (typeof body === 'string' ? body : '')
  return typeof message === 'string' ? message.trim() : ''
}

async function isWordBlob(blob, contentType) {
  if (!(blob instanceof Blob) || !blob.size || /json|^text\//i.test(contentType)) return false
  if (contentType.split(';')[0] === WORD_CONTENT_TYPE) return true
  // 部分下载代理使用通用二进制类型，DOCX 文件以 ZIP 文件头开头。
  const header = new Uint8Array(await blob.slice(0, 4).arrayBuffer())
  return header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04
}

export async function downloadContract(api, { code, id, templateKind } = {}) {
  code = String(code ?? '').trim()
  id = String(id ?? '').trim()
  if (!code && !id) throw new Error('缺少合同编号或 ID')

  // 列表中的子合同只有关联 ID，文件名必须使用子合同自己的编号。
  const byId = !code
  if (byId) {
    const detail = contractFormFromRecord(await queryContractRecord(api, id))
    code = detail.code.trim()
    templateKind = detail.templateKind || templateKind
    if (!code) throw new Error('缺少合同编号，无法生成下载文件名')
  }
  const endpoint = byId ? 'baseData.contractReport' : 'baseData.downloadTemplate'
  let response
  try {
    response = await api[endpoint](byId ? { id } : { code }, { responseType: 'blob' })
  } catch (error) {
    const message = await downloadErrorMessage(error?.response?.data ?? error)
    const fallback = error?.response?.status === 404 ? '未找到合同或合同条款' : error?.message || '合同下载失败'
    throw new Error(message || fallback)
  }

  const blob = response?.data ?? response
  const headers = response?.headers
  const contentType = String(headers?.['content-type'] || headers?.['Content-Type'] || blob?.type || '').toLowerCase()
  if (!(await isWordBlob(blob, contentType))) {
    const message = await downloadErrorMessage(response?.head ? response : blob)
    throw new Error(message || '合同下载失败')
  }
  return { blob, filename: wordFilename(templateKind, code) }
}
