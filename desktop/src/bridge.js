;(() => {
  const invoke = (command, args, options) => window.__TAURI_INTERNALS__.invoke(command, args, options)
  const say = message => window.notify(String(message))

  async function deliver(response, name) {
    try {
      const bytes = new Uint8Array(await (await response).arrayBuffer())
      if (await invoke('save_file', bytes, { headers: { 'x-name': encodeURIComponent(name) } })) say('Saved ' + name)
    } catch (error) {
      say(error)
    }
  }

  const click = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && this.href.startsWith('blob:')) return void deliver(fetch(this.href), this.download)
    return click.call(this)
  }

  const load = async item => new File([await invoke('read_source', { path: item.path })], item.name)

  async function bind(path, folder) {
    const found = await invoke('open_source', { path, folder })
    if (!found) return false
    const files = []
    for (const item of found) files.push(await load(item))
    if (folder) await window.bindFolder(path, files)
    else await window.bindFile(path, files[0])
    const root = path.replace(/[\\/]+$/, '')
    for (const source of project.sources) if (source.path === path || folder && source.path?.startsWith(root)) source.disk = { path, folder }
    save()
    return true
  }

  function dependencies() {
    const seen = new Set(), queue = [q]
    let text = ''
    while (queue.length) {
      const item = queue.pop()
      if (seen.has(item)) continue
      seen.add(item)
      const code = item.steps.map(step => step.code).join('\n')
      text += code + '\n'
      queue.push(...project.queries.filter(other => !seen.has(other) && code.includes(other.name)))
    }
    return text
  }

  function feed(run, file) {
    const original = HTMLInputElement.prototype.click
    HTMLInputElement.prototype.click = function () {
      HTMLInputElement.prototype.click = original
      const transfer = new DataTransfer()
      transfer.items.add(file)
      this.files = transfer.files
      this.dispatchEvent(new Event('change'))
    }
    run()
  }

  addEventListener('DOMContentLoaded', async () => {
    const choose = window.chooseBinding
    window.chooseBinding = async (path, folder = false) => {
      if (/^https?:/i.test(path)) return choose(path, folder)
      try {
        await bind(path, folder)
      } catch (error) {
        modal('Cannot read source', esc(String(error)) + '<p><button type="button" id="pickInstead">Choose manually</button></p>')
        document.querySelector('#pickInstead').onclick = () => {
          document.querySelector('dialog').close()
          choose(path, folder)
        }
      }
    }
    const act = window.act
    window.act = async (name, ...rest) => {
      if (name === 'Refresh Preview') {
        const mapped = new Map(project.sources.filter(source => source.disk).map(source => [source.disk.path, source.disk.folder]))
        const text = dependencies()
        const used = [...mapped].filter(([path]) => text.includes(path))
        for (const [path, folder] of used.length ? used : mapped) {
          try {
            await bind(path, folder)
          } catch (error) {
            say(error)
          }
        }
      }
      return act(name, ...rest)
    }
    try {
      const start = await invoke('startup_file')
      if (!start) return
      const file = await load(start)
      const lower = start.name.toLowerCase()
      if (/\.qu(oin|ion)$/.test(lower)) feed(() => window.pick('Open Project'), file)
      else if (lower.endsWith('.pq') || lower.endsWith('.m')) feed(() => window.pick('Import M'), file)
      else feed(() => window.act('Inspect Workbook Queries'), file)
    } catch (error) {
      say(error)
    }
  })
})()
