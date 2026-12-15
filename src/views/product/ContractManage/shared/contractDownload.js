const WORD_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

function decodeFilename(filename) {
  try {
    return decodeURIComponent(filename)
  } catch {
    return filename
  }
}

function wordFilename(disposition, templateKind) {
  const encoded = disposition.match(/(?:^|;)\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i)?.[1]
  const plain = disposition.match(/(?:^|;)\s*filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  const filename = decodeFilename((encoded || plain?.[1] || plain?.[2] || '').trim())
    .split(/[\\/]/)
    .pop()
    .trim()
  return /\.docx$/i.test(filename) ? filename : `${templateKind || '合同'}.docx`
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

  const endpoint = code ? 'baseData.downloadTemplate' : 'baseData.contractReport'
  let response
  try {
    response = await api[endpoint](code ? { code } : { id }, { responseType: 'blob' })
  } catch (error) {
    const message = await downloadErrorMessage(error?.response?.data ?? error)
    const fallback = error?.response?.status === 404 ? '未找到合同或合同条款' : error?.message || '合同下载失败'
    throw new Error(message || fallback)
  }

  const blob = response?.data ?? response
  const headers = response?.headers
  const disposition = headers?.['content-disposition'] || headers?.['Content-Disposition'] || ''
  const contentType = String(headers?.['content-type'] || headers?.['Content-Type'] || blob?.type || '').toLowerCase()
  if (!(await isWordBlob(blob, contentType))) {
    const message = await downloadErrorMessage(response?.head ? response : blob)
    throw new Error(message || '合同下载失败')
  }
  return { blob, filename: wordFilename(disposition, templateKind) }
}
