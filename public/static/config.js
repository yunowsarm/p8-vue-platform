// 启动项目准备
// npm run install
const defaultServiceAddr = window.location.origin
// socket连接地址
const socketPort = '8888'
// const defaultSocketServiceAddr = window.location.protocol + '//' + window.location.hostname + ':' + socketPort
const defaultSocketServiceAddr = 'http://192.168.31.149:8888'
// const defaultSocketServiceAddr ='http://222.185.238.28:8888'
// eslint-disable-next-line no-unused-vars
const CONFIG = {
  // devBaseUrl: 'http://192.168.0.101:9099', // 第一次执行参考以上备注
  // devBaseUrl: 'http://192.168.0.146:9091', // 第一次执行参考以上备注
  // devBaseUrl: defaultServiceAddr, // 第一次执行参考以上备注
  // devBaseUrl: 'http://192.168.0.225:9995', // 第一次执行参考以上备注
  // devBaseUrl: 'http://222.185.238.28:9092',
  devBaseUrl: 'http://192.168.31.149:9092',
  // jmreportUrl:'http://192.168.0.142:9092/jmreport',
  // aiUrl: 'http://192.168.0.18',
  exportUrl: defaultServiceAddr + '/framework/report/applyFile',
  downloadUrl: defaultServiceAddr + '/attachment/downloadFile',
  downloadTemplateUrl: defaultServiceAddr + '/attachment/downloadTemplateFile',
  jmreportUrl: defaultServiceAddr + '/jmreport',
  prodBaseUrl: defaultServiceAddr // 自动获取浏览器地址栏地址作为后端访问地址，适应于前端程序部署在后端的Web服务器容器内的模式，如果分离部署模式，请修改为后台访问地址。
}
const SYSTEM_NAME = 'P8V3.0-PLATFORM'
// eslint-disable-next-line no-unused-vars
// CA登录设置  为true时，CA登录
// eslint-disable-next-line no-unused-vars
const loginCa = false

// 在生产环境检测错误给出提示，默认为false 意为生产环境不提示
// eslint-disable-next-line no-unused-vars
const CHECK_PRODUCTION_ERROR_TIP = false
// 聊天机器人
const aiAssistant = false

// 园区 AI 助理浮窗，设为 true 后刷新页面生效
// eslint-disable-next-line no-unused-vars
const parkAgentEnabled = false
