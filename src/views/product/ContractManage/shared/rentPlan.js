export async function saveRent(api, action, payload) {
  const request = api['baseData.' + action]
  const result = action === 'rentDelete' ? await request(undefined, { pathParams: payload }) : await request(payload)
  if (result == null || String(result) === 'false' || String(result.result) === 'false' || result.success === false) {
    const operation = { rentinsert: '生成', rentDelete: '删除' }[action] || '保存'
    throw new Error(result?.message || result?.resultMsg || operation + '收款计划失败')
  }
}
