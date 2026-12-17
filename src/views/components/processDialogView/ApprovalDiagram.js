import Vue from 'vue'
import { P8ProcessApproval } from 'p8-components-ui'
import { PopupManager } from 'element-ui/lib/utils/popup'
import OpinionList from './OpinionList.vue'

const OpinionTooltip = Vue.extend(OpinionList)
const base = P8ProcessApproval.methods

export default {
  extends: P8ProcessApproval,
  beforeDestroy() {
    this.removeOpinionTooltip()
  },
  methods: {
    approvalInfoHandle(res) {
      // P8 为绘制当前节点会过滤掉已完成的会签记录，展示用的原始记录单独保留。
      this.nodeApprovals = res.approvalInfo.filter((row) => row.actType === 'userTask')
      base.approvalInfoHandle.call(this, res)
    },
    showTooltip(event, taskId) {
      this.removeOpinionTooltip()
      const rows = (this.nodeApprovals || this.approvalInfo).filter((row) => row.taskId === taskId)
      if (!rows.length) {
        const users = this.approveUsersInfo?.[taskId]
        if (!users) return
        for (const user of [].concat(users)) {
          if (user?.name) rows.push({ userName: user.name })
        }
        if (!rows.length) return
      }

      const tooltip = new OpinionTooltip({ propsData: { rows } }).$mount()
      this.opinionTooltip = tooltip
      const el = tooltip.$el
      el.classList.add('diagram-tooltip')
      document.body.appendChild(el)
      el.style.zIndex = PopupManager.nextZIndex()
      el.style.left = Math.max(12, Math.min(event.clientX, window.innerWidth - el.offsetWidth - 12)) + 'px'
      const below = event.clientY + 8
      el.style.top = (below + el.offsetHeight < window.innerHeight ? below : Math.max(8, event.clientY - el.offsetHeight - 8)) + 'px'
      el.onmouseenter = () => clearTimeout(this.opinionTimer)
      el.onmouseleave = this.removeOpinionTooltip
    },
    hideTooltip() {
      if (!this.opinionTooltip) return
      // 允许从节点移入浮层滚动查看长意见。
      clearTimeout(this.opinionTimer)
      this.opinionTimer = setTimeout(this.removeOpinionTooltip, 200)
    },
    removeOpinionTooltip() {
      clearTimeout(this.opinionTimer)
      if (!this.opinionTooltip) return
      this.opinionTooltip.$el.remove()
      this.opinionTooltip.$destroy()
      this.opinionTooltip = null
    }
  }
}
