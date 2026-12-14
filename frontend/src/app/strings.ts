const strings: Record<string, unknown> = {
      "overview": {
        "notices": {
          "system": {
            "title": "系统消息",
            "description": "系统安全巡检已完成，请查看最新检测结果。"
          },
          "overdue": {
            "title": "任务逾期",
            "description": "有任务已超过处理时限，请及时处理。"
          },
          "alert": {
            "title": "事件告警",
            "description": "监测到一条事件告警，请查看详情。"
          }
        }
      },
      "messageCenter": {
        "filter": "筛选消息类型",
        "all": "全部消息",
        "empty": "当前筛选下暂无消息"
      },
      "mc": {
        "all": "全部", "search": "搜索消息", "type": "消息类型", "dateRange": "时间范围", "detail": "消息详情", "close": "关闭",
        "title": "消息中心", "notifications": "消息通知", "announcements": "系统公告", "onlyUnread": "只看未读消息", "markAll": "一键已读（{count}）",
        "release": "版本更新", "releaseSection": "发布内容", "notice": "系统通知", "empty": "暂无消息，请调整筛选条件",
        "pagination": { "navigation": "消息中心分页", "pageSize": "每页条数", "total": "共 {count} 条消息", "perPage": "{count} 条/页", "previous": "上一页", "next": "下一页", "jumpTo": "跳至", "totalPages": "/{count} 页" },
        "types": { "platform_update": "平台更新", "security_alert": "安全告警", "data_sync": "数据同步" },
        "titles": { "platform_update": "CSMS网络安全平台有可用更新。", "security_alert": "网关 GW-03 检测到异常诊断会话。", "data_sync": "基础数据库组件库已同步至最新版本。" },
        "details": { "platform_update": "更新后可获取最新漏洞情报能力。", "security_alert": "建议立即隔离该诊断会话并复核日志。", "data_sync": "同步完成后可在车型项目中引用新组件。" },
        "bulletins": {
          "tianshu_113": "1. 任务管理修复：优化列表状态操作、执行与审核评估表格\n2. 增强整表模板列操作，优化发布说明展示与长文本换行阅读体验\n3. 站内消息同步推送发布摘要，支持按产品线筛选查看",
          "lims_240": "1. 新增试验委托批量导入，支持模板校验与失败明细回显\n2. 优化样品流转节点状态同步与待办汇总展示",
          "tara_312": "1. 新增 TARA 分析项批量复制与跨项目引用\n2. 优化风险等级计算说明与导出模板",
          "vsoc_208": "1. 新增车辆安全事件告警聚合视图\n2. 优化告警处置闭环的状态回写与通知推送",
          "csms_415": "1. 新增合规自查清单与证据附件上传\n2. 优化 R155 符合性检查项展示与筛选",
          "notice_maintenance": "系统将于 2026/03/30 22:00 至 23:00 进行例行维护，期间部分服务可能短暂不可用。",
          "notice_security": "账号安全策略已更新，请及时修改登录密码并开启双重验证。"
        }
      },
      "notices": {
        "system": "系统消息",
        "license": "许可证将于 30 日后到期，请及时续期。",
        "overdue": "任务逾期",
        "overdueDetail": "有任务已超过处理时限，请及时处理。",
        "alert": "事件告警",
        "alertDetail": "有一条 HIGH 级别告警待处理。"
      },
      "pending": {
        "description": "该功能模块正在规划中，待后续版本开放。"
      },
      "login": {
        "usernamePlaceholder": "请输入用户名",
        "passwordPlaceholder": "请输入密码",
        "tenantCodePlaceholder": "请输入企业编号",
        "tenantCodeRequired": "企业编号不能为空",
        "remember": "记住账号",
        "forgot": "忘记密码？",
        "submit": "立即登录",
        "success": "登录成功",
        "invalid": "账号或密码错误，请重试",
        "appName": "车合规标准法规库",
        "brandTitlePrefix": "汽车全生命周期",
        "brandTitleAccent": "合规咨询服务",
        "featureFocus": "专注汽车领域，覆盖全部专业",
        "featureLibrary": "全新法规库平台，收集整合全球法规",
        "featureGlobal": "全球各大洲布局站点，及时更新",
        "featureExperts": "专业工程师团队提供专业的解读、比对和培训服务",
        "register": "开通服务",
        "registerTitle": "完善企业信息，我们会尽快与您联系",
        "registerBack": "返回登录",
        "registerSuccess": "您已提交信息，我们会尽快联系您"
      },
      "loginExtra": {
        "accountTab": "账号登录",
        "captchaPlaceholder": "请输入图形验证码",
        "captchaError": "图形验证码不正确",
        "refreshCaptcha": "刷新验证码",
        "emailError": "请输入有效的邮箱地址",
        "codeError": "验证码无效或已过期，请重新获取",
        "resetCodeIssued": "重置验证码已生成，请输入页面显示的验证码",
        "resetCode": "重置验证码：{code}（5 分钟内有效）",
        "passwordLength": "新密码至少需要 8 位",
        "passwordMismatch": "两次输入的密码不一致"
      },
      "forgot": {
        "title": "重置密码",
        "desc": "验证账号绑定的邮箱后，设置新的登录密码。",
        "emailPlaceholder": "请输入绑定邮箱",
        "codePlaceholder": "请输入验证码",
        "sendCode": "获取验证码",
        "passwordPlaceholder": "请输入新密码（至少 8 位）",
        "confirmPasswordPlaceholder": "请再次输入新密码",
        "submit": "确认重置",
        "back": "返回登录",
        "emailNotBound": "邮箱与账号不匹配，请检查后重试",
        "success": "密码已重置，请使用新密码登录"
      },
      "registration": {
        "nameLabel": "姓名",
        "namePlaceholder": "请输入姓名",
        "nameRequired": "姓名不能为空",
        "companyLabel": "企业名称",
        "companyPlaceholder": "请输入企业名称",
        "companyRequired": "企业名称不能为空",
        "emailLabel": "邮箱地址",
        "emailPlaceholder": "请输入邮箱地址",
        "emailRequired": "邮箱地址不能为空",
        "emailInvalid": "请输入有效的邮箱地址",
        "phoneLabel": "企业联系方式",
        "phonePlaceholder": "请输入企业联系方式",
        "phoneRequired": "企业联系方式不能为空",
        "phoneInvalid": "请输入有效的联系方式",
        "positionLabel": "职位",
        "positionPlaceholder": "请输入职位",
        "positionRequired": "职位不能为空",
        "submit": "提交"
      },
      "shell": {
        "appName": "系统平台",
        "navigation": "主导航",
        "theme": "主题",
        "light": "浅色",
        "dark": "深色",
        "language": "语言",
        "chinese": "简体中文",
        "english": "English",
        "notifications": "通知",
        "messageCenter": "消息中心",
        "currentUser": "当前用户",
        "userMenu": "用户菜单",
        "logout": "退出登录",
        "noNotifications": "暂无通知",
        "dismiss": "移除通知",
        "collapseSidebar": "收起侧栏",
        "expandSidebar": "展开侧栏"
      },
      "assistant": {
        "title": "AI 助手",
        "open": "打开 AI 助手",
        "close": "关闭 AI 助手",
        "send": "发送",
        "placeholder": "输入问题...",
        "welcome": "你好，有什么可以帮助你的吗？",
        "question": "今天有哪些待处理任务？",
        "tasks": "导入导出中有 3 条进行中的导入/导出任务，可在导入导出面板查看进度。",
        "unavailable": "AI 助手服务暂不可用，请稍后再试。"
      },
      "audit": {
        "listTitle": "审计记录",
        "filters": {
          "time": "操作时间",
          "actor": "操作人",
          "actionType": "操作类型",
          "module": "操作模块",
          "result": "结果",
          "keyword": "关键字",
          "keywordPlaceholder": "搜索编号、摘要或操作人",
          "search": "查询",
          "reset": "重置",
          "all": "全部",
          "settings": "筛选设置",
          "show": "显示 ",
          "restore": "恢复默认"
        },
        "columns": {
          "time": "操作时间",
          "actor": "操作人",
          "module": "操作模块",
          "actionType": "操作类型",
          "summary": "操作摘要",
          "changes": "变更明细",
          "result": "结果",
          "actions": "操作",
          "settings": "列设置"
        },
        "actions": {
          "detail": "详情",
          "export": "导出",
          "close": "关闭"
        },
        "changes": {
          "count": "{count}项变更",
          "tooltip": "涉及字段：{fields}",
          "separator": "、"
        },
        "results": {
          "success": "成功",
          "failure": "失败"
        },
        "actionTypes": {
          "login": "登录",
          "view": "查看",
          "create": "新建",
          "update": "修改",
          "delete": "删除",
          "import": "导入",
          "export": "导出",
          "review": "审核",
          "grant": "授权",
          "config": "配置"
        },
        "modules": {
          "account": "账号与角色",
          "grant": "功能授权",
          "audit": "审计管理",
          "message": "消息中心",
          "system": "系统设置"
        },
        "roles": {
          "admin": "管理员",
          "officer": "专员",
          "owner": "业务负责人"
        },
        "detail": {
          "title": "审计详情",
          "id": "审计编号",
          "time": "操作时间",
          "actor": "操作人",
          "module": "操作模块",
          "actionType": "操作类型",
          "summary": "操作摘要",
          "result": "结果",
          "changes": "变更明细",
          "changeField": "修改内容",
          "before": "修改前",
          "after": "修改后"
        },
        "table": {
          "empty": "暂无审计记录",
          "noMatch": "没有符合筛选条件的审计记录",
          "pageSize": "每页条数",
          "navigation": "审计记录分页"
        },
        "pagination": {
          "total": "共 {count} 条记录",
          "perPage": "{count} 条/页",
          "previous": "上一页",
          "next": "下一页",
          "jumpTo": "跳至",
          "totalPages": "/{count} 页"
        },
        "currentUser": "当前用户",
        "export": {
          "empty": "当前筛选没有可导出的审计记录",
          "fail": "导出失败，请重试"
        },
        "exportNotice": {
          "title": "确定导出所选时间范围内的审计记录吗？",
          "cancel": "取消",
          "confirm": "确认导出",
          "created": "导出任务已创建，请在「导入导出–导出数据」中下载"
        }
      },
      "taskCenter": {
        "title": "导入导出",
        "tabs": {
          "import": "导入数据",
          "download": "导出数据"
        },
        "filters": {
          "module": "任务模块",
          "operator": "操作人",
          "time": "操作时间",
          "all": "全部",
          "startDate": "开始时间",
          "endDate": "结束时间",
          "search": "查询",
          "reset": "重置"
        },
        "note": "说明：导出数据在系统平台内记录最多保留 30 天，30 天后自动清除。",
        "columns": {
          "module": "模块",
          "file": "文件名称",
          "operator": "操作人",
          "time": "操作时间",
          "stage": "任务阶段",
          "actions": "操作"
        },
        "stages": {
          "processing": "处理中 {progress}%",
          "importSuccess": "总数{total}条，成功{ok}条，失败{fail}条",
          "partialFailPrefix": "总数{total}条，成功{ok}条，",
          "partialFailCount": "失败{fail}条",
          "importFailed": "导入失败",
          "exportSuccess": "导出成功",
          "exportFailed": "导出失败",
          "expired": "文件已过期，无法下载"
        },
        "actions": {
          "downloadFile": "下载文件",
          "downloadErrorData": "下载错误数据",
          "noOperation": "——"
        },
        "empty": {
          "noRecord": "暂无数据",
          "noMatch": "搜索不到相关内容"
        },
        "pagination": {
          "navigation": "导入导出分页",
          "total": "共 {count} 条记录",
          "perPage": "{count} 条/页",
          "pageSizeAria": "每页条数",
          "previous": "上一页",
          "next": "下一页",
          "jumpTo": "跳至",
          "totalPages": "/{count} 页",
          "invalidPage": "请输入有效页码"
        },
        "fileNames": {
          "import": "导入数据",
          "export": "导出",
          "importError": "导入错误数据"
        },
        "modules": {
          "account": "账号与角色",
          "grant": "功能授权",
          "audit": "审计管理",
          "message": "消息中心",
          "system": "系统设置"
        },
        "feedback": {
          "startDownload": "开始下载",
          "downloadFailed": "文件生成失败，请稍后重试"
        },
        "artifact": {
          "exportSheet": "导出任务信息",
          "errorSheet": "导入错误摘要",
          "taskId": "任务编号",
          "module": "任务模块",
          "file": "文件名称",
          "sourceFile": "导入文件",
          "operator": "操作人",
          "time": "操作时间",
          "status": "任务状态",
          "total": "导入总数",
          "succeeded": "成功条数",
          "failed": "失败条数",
          "details": "失败明细",
          "detailsUnavailable": "当前任务未提供逐条错误明细"
        }
      },
      "nav": {
        "audit": "审计管理",
        "accounts": "账号与角色",
        "grants": "功能授权"
      }
    }
 
function lookup(key: string): unknown {
  return key.split('.').reduce<unknown>((value, part) =>
    value && typeof value === 'object' && Object.hasOwn(value, part)
      ? (value as Record<string, unknown>)[part] : undefined, strings);
}

export function te(key: string) { return typeof lookup(key) === 'string'; }

export function t(key: string, params?: Record<string, string | number>) {
  const value = lookup(key);
  return typeof value === 'string'
    ? value.replace(/\{(\w+)\}/g, (match, name: string) => String(params?.[name] ?? match))
    : key;
}
