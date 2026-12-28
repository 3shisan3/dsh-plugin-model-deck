const reasons = new Map([
  ['initialize_failed', 'Antigravity ACP 初始化失败。'],
  ['protocol_version', 'Antigravity ACP 协议版本不兼容。'],
  ['session_new_failed', 'Antigravity ACP 新建会话失败。'],
  ['resume_failed', 'Antigravity 无法恢复原生对话，已保留原绑定，未新建或重发。'],
  ['mode_failed', 'Antigravity ACP 工作模式不可用或设置失败。'],
  ['model_failed', 'Antigravity ACP 模型不可用或设置失败。'],
  ['timeout', 'Antigravity 请求超时，请缩短任务后重试。'],
  ['unavailable', 'Antigravity CLI 不可用，请检查程序路径和执行权限。'],
  ['unsupported', 'Antigravity CLI 版本不受支持，请检查版本。'],
  ['no_models', 'Antigravity 未找到可用模型，请刷新模型列表。'],
  ['invalid_input', 'Antigravity 输入无效，请缩短内容并移除命令前缀。'],
  ['io_error', 'Antigravity CLI 读写失败，请检查进程是否意外退出。'],
  ['protocol_error', 'Antigravity 未能解析或验证 CLI 返回的响应。'],
  ['tool_required', 'Antigravity 工具权限未获批准，模型未完成文字回答。未重发本轮消息。'],
  ['generation_internal', 'Antigravity 生成时发生内部错误（Internal），请稍后重试。'],
  ['generation_failed', 'Antigravity 生成失败，CLI 未返回成功结果。'],
  ['output_limit', 'Antigravity 输出超过限制，请分段请求。'],
  ['cli_error', 'Antigravity CLI 异常退出，请检查网络和登录状态。'],
])

export function acpReason(code) {
  return reasons.get(code)
}
