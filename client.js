/* dsh-whale-widget client half: settings page integration for DSH Desktop. */
window.__ModuleLoader__.load({
  id: 'dsh-whale-widget',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    const React = require('react')

    const CSS = [
      '.dsh-whale-settings{display:flex;flex-direction:column;gap:12px;max-width:640px;padding:4px 0;font-size:13px;color:var(--dsw-alias-label-primary)}',
      '.dsh-whale-settings .field{display:flex;flex-direction:column;gap:5px}',
      '.dsh-whale-settings .label{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.dsh-whale-settings .hint{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}',
      '.dsh-whale-settings input,.dsh-whale-settings select{box-sizing:border-box;width:100%;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:7px 10px;font:inherit;outline:none}',
      '.dsh-whale-settings input:focus,.dsh-whale-settings select:focus{border-color:var(--dsw-alias-brand-primary)}',
      '.dsh-whale-settings .row{display:flex;align-items:center;gap:8px}',
      '.dsh-whale-settings .check{width:auto;accent-color:var(--dsw-alias-brand-primary)}',
      '.dsh-whale-settings .actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px}',
      '.dsh-whale-settings button{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;padding:6px 14px;font:inherit;cursor:pointer}',
      '.dsh-whale-settings button:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary)}',
      '.dsh-whale-settings button:disabled{opacity:.5;cursor:default}',
      '.dsh-whale-settings .primary{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-on-accent);border-color:var(--dsw-alias-brand-primary)}',
      '.dsh-whale-settings .status{font-size:12px;color:var(--dsw-alias-label-tertiary)}',
      '.dsh-whale-settings .error{font-size:12px;color:var(--dsw-alias-state-error-primary)}',
      '.dsh-whale-settings details{border-top:1px solid var(--dsw-alias-border-l2);padding-top:8px}',
      '.dsh-whale-settings summary{cursor:pointer;font-weight:600;color:var(--dsw-alias-label-secondary)}',
    ].join('')

    if (typeof document !== 'undefined' && !document.querySelector('style[data-dsh-whale-settings]')) {
      const style = document.createElement('style')
      style.dataset.dshWhaleSettings = '1'
      style.textContent = CSS
      document.head.appendChild(style)
    }

    const NS = 'dsh-whale-widget'
    const fields = [
      { key: 'provider', label: '余额来源', type: 'select', options: [['deepseek', 'DeepSeek'], ['sub2api', 'Sub2API']] },
      { key: 'apiKey', label: 'DEEPSEEK_API_KEY（DeepSeek API 密钥）', type: 'password', hint: 'DeepSeek 模式用于读取账户余额。留空则使用 DSH 全局凭据；密钥不会回显。' },
      { key: 'sub2ApiBaseUrl', label: 'Sub2API 中转网址', type: 'text', hint: '填写 Sub2API 站点地址；也可填写带 /v1 的地址，系统会自动规范化。' },
      { key: 'sub2ApiKey', label: 'Sub2API API 密钥', type: 'password', hint: '请先在 Sub2API 面板创建 API 密钥并复制到此处。创建 API 密钥后复制到此输入框，插件会使用该密钥请求 /v1/usage。' },
      { key: 'enabled', label: '启用小鲸鱼余额挂件', type: 'checkbox' },
      { key: 'scale', label: '挂件默认大小', type: 'number', hint: '范围 0.6 到 2.5；保存后刷新页面生效。' },
    ]

    function valueOf(snapshot, draft, field) {
      if (draft[field.key] !== undefined) return draft[field.key]
      const value = snapshot.value || {}
      if (field.type === 'checkbox') return value[field.key] !== false
      if (field.key === 'scale') return String(typeof value[field.key] === 'number' ? value[field.key] : 1.5)
      if (field.type === 'password') return ''
      return String(value[field.key] || '')
    }

    function WhaleSettings(props) {
      const scope = props.scope
      const [snapshot, setSnapshot] = React.useState(() => scope.getSnapshot())
      const [draft, setDraft] = React.useState({})
      const [busy, setBusy] = React.useState(false)
      const [notice, setNotice] = React.useState('')
      const [error, setError] = React.useState('')

      React.useEffect(() => {
        scope.load()
        const sync = () => setSnapshot(scope.getSnapshot())
        const dispose = scope.subscribe ? scope.subscribe(sync) : null
        return () => { if (dispose) dispose(); if (scope.dispose) scope.dispose() }
      }, [scope])

      if (snapshot.status === 'unavailable') return React.createElement('div', { className: 'dsh-whale-settings error' }, '设置服务不可用，请重启 DSH Web 后重试。')
      if (snapshot.status !== 'ready' || snapshot.value === undefined) return React.createElement('div', { className: 'dsh-whale-settings status' }, '加载中…')

      const normalizeProvider = (value) => (value === 'sub2api' || value === 'new-api' || value === 'new-api-token' || value === 'new-api-login') ? 'sub2api' : 'deepseek'
      const setField = (key, value) => { setDraft((old) => ({ ...old, [key]: value })); setNotice(''); setError('') }
      const save = async () => {
        setBusy(true); setNotice(''); setError('')
        try {
          const selected = normalizeProvider(draft.provider !== undefined ? draft.provider : snapshot.value.provider)
          const fieldsToSave = fields.filter((f) => ['apiKey', 'sub2ApiBaseUrl', 'sub2ApiKey', 'enabled', 'scale'].includes(f.key))
          await scope.set('provider', selected)
          for (const f of fieldsToSave) {
            const current = snapshot.value[f.key]
            const next = valueOf(snapshot, draft, f)
            if (f.type === 'password') {
              const typed = String(draft[f.key] || '').trim()
              if (!typed || typed === '••••••••') continue
              await scope.set(f.key, typed)
            } else if (f.type === 'checkbox') {
              if (Boolean(next) !== Boolean(current)) await (next ? scope.set(f.key, true) : scope.unset(f.key))
            } else if (f.key === 'scale') {
              const n = Math.max(0.6, Math.min(2.5, Number(next) || 1.5))
              if (n !== Number(current || 1.5)) await scope.set(f.key, n)
            } else if (String(next) !== String(current || '')) {
              await scope.set(f.key, String(next))
            }
          }
          await scope.set('provider', selected)
          setDraft((old) => ({ ...old, provider: selected }))
          setSnapshot((old) => ({ ...old, value: { ...(old.value || {}), provider: selected } }))
          setNotice('已保存并切换。')
          try { window.dispatchEvent(new CustomEvent('dsh-whale-settings-changed', { detail: { provider: selected } })) } catch (e) {}
        } catch (e) { setError('保存失败：' + String((e && e.message) || e)) }
        finally { setBusy(false) }
      }
      const reset = async () => {
        setBusy(true); setNotice(''); setError('')
        try { for (const f of fields) await scope.unset(f.key); setDraft({}); setNotice('已恢复默认，请重启 DSH 后生效。'); await scope.load() }
        catch (e) { setError('恢复失败：' + String((e && e.message) || e)) }
        finally { setBusy(false) }
      }
      const testConnection = async () => {
        setBusy(true); setNotice(''); setError('')
        try {
          const value = (key) => valueOf(snapshot, draft, fields.find((f) => f.key === key) || { key })
          const secret = (key) => {
            const typed = String(draft[key] || '').trim()
            if (typed && typed !== '••••••••') return typed
            return ''
          }
          const response = await fetch('/dsh-whale/test.json', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(selectedProvider === 'deepseek'
              ? { provider: 'deepseek', apiKey: secret('apiKey') }
              : { provider: 'sub2api', baseUrl: value('sub2ApiBaseUrl'), token: secret('sub2ApiKey') }),
          })
          const result = await response.json()
          if (!result.ok) throw new Error(result.error || '测试连接失败')
          setNotice((secret(selectedProvider === 'deepseek' ? 'apiKey' : 'sub2ApiKey') ? '连接成功，当前余额：¥' : '已使用已保存密钥测试成功，当前余额：¥') + String(result.totalBalance) + '。未保存设置。')
        } catch (e) { setError(String((e && e.message) || e)) }
        finally { setBusy(false) }
      }

      const renderField = (f) => {
        const v = valueOf(snapshot, draft, f)
        if (f.type === 'checkbox') return React.createElement('label', { key: f.key, className: 'row' },
          React.createElement('input', { className: 'check', type: 'checkbox', checked: Boolean(v), onChange: (e) => setField(f.key, e.target.checked) }),
          React.createElement('span', null, f.label))
        return React.createElement('label', { key: f.key, className: 'field' },
          React.createElement('span', { className: 'label' }, f.label),
          f.type === 'select'
            ? React.createElement('select', { value: v, onChange: (e) => setField(f.key, e.target.value) }, f.options.map((o) => React.createElement('option', { key: o[0], value: o[0] }, o[1])))
            : React.createElement('input', { type: f.type, min: f.type === 'number' ? 0.6 : undefined, max: f.type === 'number' ? 2.5 : undefined, step: f.type === 'number' ? 0.1 : undefined, value: v, autoComplete: f.type === 'password' ? 'off' : undefined, placeholder: f.type === 'password' ? (snapshot.value[f.key] ? '已保存，留空保持当前密钥' : '请输入完整密钥') : '', onChange: (e) => setField(f.key, e.target.value) }),
          f.hint ? React.createElement('span', { className: 'hint' }, f.hint) : null)
      }

      const selectedProvider = normalizeProvider(draft.provider !== undefined ? draft.provider : snapshot.value.provider)
      const visibleFields = fields.filter((f) => {
        if (f.key === 'apiKey') return selectedProvider === 'deepseek'
        if (f.key === 'sub2ApiBaseUrl' || f.key === 'sub2ApiKey') return selectedProvider === 'sub2api'
        return true
      })
      const primaryFields = visibleFields.filter((f) => ['provider', 'apiKey', 'sub2ApiBaseUrl', 'sub2ApiKey'].includes(f.key))
      const advancedFields = visibleFields.filter((f) => !primaryFields.includes(f))

      return React.createElement('div', { className: 'dsh-whale-settings' },
        React.createElement('div', { className: 'hint' }, selectedProvider === 'sub2api'
          ? '请先创建 Sub2API API 密钥并复制到输入框；插件使用该密钥请求 /v1/usage，今日已用将显示为小鲸鱼记账。'
          : 'DeepSeek 模式通过 /user/balance 读取账户余额；DEEPSEEK_API_KEY 是必要凭据。'),
        primaryFields.map(renderField),
        advancedFields.length ? React.createElement('details', null,
          React.createElement('summary', null, '显示设置'),
          React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 } }, advancedFields.map(renderField))) : null,
        React.createElement('div', { className: 'actions' },
          React.createElement('button', { className: 'primary', disabled: busy, onClick: testConnection }, busy ? '测试中…' : '测试连接'),
          React.createElement('button', { className: 'primary', disabled: busy || !snapshot.writable, onClick: save }, busy ? '保存中…' : '保存'),
          React.createElement('button', { disabled: busy || !snapshot.writable, onClick: reset }, '恢复默认'),
          notice ? React.createElement('span', { className: 'status' }, notice) : null,
          error ? React.createElement('span', { className: 'error' }, error) : null))
    }

    function apply(ctx) {
      const scope = ctx.settingsScope.bind({ namespace: NS })
      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section', id: 'dsh-whale-widget', order: 24,
        label: () => '小鲸鱼余额挂件', inject: () => ({ scope })
      }, WhaleSettings))
    }

    exports.apply = apply
    exports.inject = ['slots', 'settingsScope']
    return module.exports
  },
})
