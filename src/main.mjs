import kitten from '../assets/charms/tuantuan.webp'
import bunny from '../assets/charms/miffy.webp'
import cape from '../assets/charms/cape.webp'
import stocking from '../assets/charms/neko.webp'
import './styles.css'
import { storage, albumFrame } from './album.mjs'
import greetingSrc from '../assets/merry-christmas.png'
import { createStage } from './stage.mjs'
import { play } from './play.mjs'
import { createBells } from './bells.mjs'
import { maxPhotos } from './rig.mjs'
const $ = (q) => document.querySelector(q)
const canvas = $('#scene'),
  g = canvas.getContext('2d', { alpha: false })
const cc = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
function image(src) {
  return new Promise((ok, no) => {
    const im = new Image()
    const timer = setTimeout(() => no(new Error('Image loading timed out')), 12000)
    im.onload = () => {
      clearTimeout(timer)
      ok(im)
    }
    im.onerror = () => {
      clearTimeout(timer)
      no(new Error('Image decoding failed'))
    }
    im.src = src
  })
}
let noticeTimer,
  rollback = null
function note(msg, ms = 3000, undo = null) {
  clearTimeout(noticeTimer)
  rollback = undo
  $('#notice').hidden = !msg
  $('#message').textContent = msg
  $('#undo').hidden = !undo
  if (ms)
    noticeTimer = setTimeout(() => {
      $('#notice').hidden = true
      rollback = null
    }, ms)
}
$('#undo').onclick = () => {
  const action = rollback
  note('')
  action?.()
}
const sound = $('#sound')
const bells = createBells(
  () => new (window.AudioContext || window.webkitAudioContext)(),
  () => {
    sound.setAttribute('aria-pressed', 'false')
    note('当前浏览器不能播放铃声')
  },
)
sound.onclick = () => {
  bells.toggle()
  sound.setAttribute('aria-pressed', String(bells.enabled))
}
// A button click can open a picker or start several animations. Only the
// initiating gesture plays a note, never a callback or the hidden file input.
document.addEventListener(
  'click',
  (event) => {
    const button = event.target.closest('button:enabled')
    if (button && button !== sound) bells.ring()
  },
  true,
)
async function main() {
  const atlases = []
  const stage = createStage(cc, atlases)
  let save = null,
    own = [],
    busy = false,
    restoring = true,
    deleting = null
  const game = play(stage.examples, { addPhoto, removePhoto }),
    b = game.b
  const isLocal = (i) => !!own[i]
  function display(index, entering = -1) {
    const { items, show } = albumFrame(own, stage.examples, index)
    game.replace(items, show, b.isAlbum, entering)
  }
  let pointer = null,
    prev = 0
  const now = () => performance.now()
  const guide = $('#guide'),
    confirm = $('#confirm')
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  b.reduced = !!motion?.matches
  motion?.addEventListener?.('change', (e) => {
    b.reduced = e.matches
  })
  // A file URL may have no usable IndexedDB. Never hold the canvas or the
  // animation loop behind a storage request. Only enable writes after a read.
  async function restore() {
    const read = await storage()
    const entries = await read()
    const photos = []
    if (entries)
      for (const src of entries.slice(0, maxPhotos)) {
        if (!restoring) return
        photos.push(stage.userPicture(await image(src), src))
      }
    if (!restoring) return
    save = read
    if (photos.length) {
      own = photos
      display(b.isAlbum ? b.page * 6 : -1)
    }
  }
  function hydrate() {
    let failed = false
    const report = () => {
      if (!failed) note('部分装饰未能读取，请刷新重试')
      failed = true
    }
    image(greetingSrc).then(stage.setGreeting).catch(report)
    ;[kitten, bunny, cape, stocking].forEach((src, i) => {
      image(src)
        .then((img) => {
          atlases[i] = img
        })
        .catch(report)
    })
    const timer = setTimeout(() => {
      restoring = false
      note('本地相册响应较慢，本次新挂的照片仅在当前页面显示', 5000)
    }, 6000)
    restore()
      .catch(() => {
        if (restoring) note('无法读取本地相册，新照片仅在本次打开时显示', 5200)
      })
      .finally(() => {
        clearTimeout(timer)
        restoring = false
      })
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w <= 0 || h <= 0) return
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3000000 / (w * h)))
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    game.layout(w, h, dpr)
  }
  function allowImport() {
    if (busy || guide.open || confirm.open) return false
    if (restoring) {
      note('正在读取本地相册，请稍后再添加')
      return false
    }
    if (own.length >= maxPhotos) {
      note('个人相册已有 36 张，点开个人照片可以删除')
      return false
    }
    return true
  }
  function addPhoto() {
    if (allowImport()) $('#files').click()
  }
  function removePhoto(i) {
    if (busy || b.turning || !b.selectedMode || i !== b.selected || !isLocal(i) || confirm.open)
      return
    deleting = { index: i, photo: own[i] }
    $('#preview').src = deleting.photo.src
    confirm.showModal()
  }
  let lastUI = ''
  function syncUI() {
    const full = b.selectedMode,
      wall = b.isAlbum,
      active = full || wall
    const key = [full, wall, b.page, b.selected, b.items.length, own.length, b.turning, busy].join(
      '/',
    )
    if (key === lastUI) return
    lastUI = key
    canvas.setAttribute?.(
      'aria-label',
      full
        ? '照片大图，左右键换照片，按 Esc 返回' + (isLocal(b.selected) ? '，按 Delete 删除' : '')
        : wall
          ? '星星相册，左右键翻页，回车查看本页第一张，按 O 添加，Esc 返回'
          : 'Merry Christmas! 左右键转动，回车打开相册，按 O 挂照片，空格放烟花',
    )
    $('#tools').hidden = active
    $('#albumBar').hidden = $('#turns').hidden = !active
    if (!active) return
    $('#returnLabel').textContent = full && wall ? '回到相册' : '回到小树'
    $('#choose').hidden = full
    $('#choose').disabled = busy
    $('#chooseLabel').textContent = busy ? '整理中…' : '添加照片'
    $('#discard').hidden = !full || !isLocal(b.selected)
    $('#discard').disabled = busy || !!b.turning
    const len = b.items.length,
      n = full ? len : Math.ceil(len / 6)
    $('#previous').hidden = $('#forward').hidden = n === 1
    $('#previous').setAttribute('aria-label', full ? '上一张' : '上一页')
    $('#forward').setAttribute('aria-label', full ? '下一张' : '下一页')
    $('#counter').textContent = full
      ? b.selected + 1 + ' / ' + len
      : b.page + 1 + ' / ' + n + ' 页　·　' + len + ' 张'
  }
  $('#returnTo').onclick = () => game.close()
  $('#choose').onclick = addPhoto
  $('#discard').onclick = () => removePhoto(b.selected)
  $('#previous').onclick = () => game.next(-1)
  $('#forward').onclick = () => game.next(1)
  function frame(t) {
    const dt = prev ? (t - prev) / 1000 : 1 / 50
    prev = t
    if (!guide.open && !confirm.open) {
      game.tick(dt, t)
      stage.draw(g, b)
      syncUI()
    }
    requestAnimationFrame(frame)
  }
  // Only update tree and album after the same local transaction commits.
  // Session-only use remains possible when the browser denies IndexedDB.
  async function commit(photos, index, message, undo = null, entering = -1) {
    busy = true
    try {
      if (save)
        await save(
          photos.map((p) => p.src),
          own,
        )
      own = photos
      display(index, entering)
      note(
        message + (save ? '' : ' · 仅本次有效，浏览器未开放存储'),
        undo ? 6500 : save ? 2800 : 5500,
        undo,
      )
    } catch (error) {
      console.warn('Album write failed', error)
      note(
        error?.message === 'stale album'
          ? '另一页已更新相册，请刷新后再操作'
          : '保存失败，原相册已保留。请检查浏览器可用空间后重试',
        5500,
      )
    } finally {
      busy = false
    }
  }
  async function importFiles(list) {
    if (!list.length || !allowImport()) return
    busy = true
    note('正在整理照片…', 0)
    let failed = 0,
      skipped = 0,
      photos = []
    for (const file of list) {
      if (list.length > 1)
        $('#message').textContent =
          '正在整理照片　' + (failed + skipped + photos.length + 1) + ' / ' + list.length
      if (own.length + photos.length >= maxPhotos) {
        skipped++
        continue
      }
      if (!file.type.startsWith('image/') || file.type.includes('svg')) {
        failed++
        continue
      }
      const url = URL.createObjectURL(file)
      try {
        const full = await image(url)
        const ratio = Math.min(1, 1440 / Math.max(full.naturalWidth, full.naturalHeight))
        const thumb = cc(
          Math.max(1, Math.round(full.naturalWidth * ratio)),
          Math.max(1, Math.round(full.naturalHeight * ratio)),
        )
        const ctx = thumb.getContext('2d')
        ctx.fillStyle = '#ffefd1'
        ctx.fillRect(0, 0, thumb.width, thumb.height)
        ctx.drawImage(full, 0, 0, thumb.width, thumb.height)
        const src = thumb.toDataURL('image/jpeg', 0.88)
        photos.push(stage.userPicture(await image(src), src))
        thumb.width = thumb.height = 1
      } catch {
        failed++
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    if (!photos.length) {
      busy = false
      note('读不到这批图片，请换成 JPG 或 PNG 再试')
      return
    }
    const next = own.concat(photos)
    await commit(
      next,
      next.length - 1,
      '挂好了 ' +
        photos.length +
        ' 张' +
        (failed ? '，有 ' + failed + ' 张读不到' : '') +
        (skipped ? '，另有 ' + skipped + ' 张超过上限' : ''),
      null,
      own.length,
    )
  }
  const coords = (e) => [b.left + e.clientX / b.scale, b.top + e.clientY / b.scale]
  canvas.onpointerdown = (e) => {
    if (pointer !== null || e.button !== 0) return
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    canvas.setPointerCapture(e.pointerId)
    game.press(...coords(e), now())
    canvas.style.cursor = 'grabbing'
  }
  const moved = (e) => Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 7
  canvas.onpointermove = (e) => {
    if (pointer !== null && pointer.id !== e.pointerId) return
    if (pointer && moved(e)) pointer.moved = true
    const i = game.move(...coords(e), now())
    if (pointer === null)
      canvas.style.cursor = i === -1 ? (b.isAlbum ? 'default' : 'grab') : 'pointer'
  }
  function end(e, cancel = false) {
    if (pointer?.id !== e.pointerId) return
    if (!cancel && !pointer.moved && !moved(e)) bells.ring()
    pointer = null
    game.release(...coords(e), now(), cancel)
    canvas.style.cursor = 'grab'
  }
  canvas.onpointerup = (e) => end(e)
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => end(e, true)
  canvas.onpointerleave = () => game.leave()
  canvas.oncontextmenu = (e) => e.preventDefault()
  $('#help').onclick = () => guide.showModal()
  $('#okay').onclick = () => guide.close()
  $('#cancel').onclick = () => confirm.close()
  confirm.onclose = () => {
    deleting = null
    $('#preview').removeAttribute('src')
  }
  $('#remove').onclick = async () => {
    const pending = deleting
    if (!pending || busy || own[pending.index] !== pending.photo) return
    confirm.close()
    const { index, photo } = pending,
      remaining = own.slice()
    remaining.splice(index, 1)
    await commit(
      remaining,
      Math.min(index, remaining.length - 1),
      remaining.length ? '已删除这张照片' : '照片已摘下，冬日插画回来了',
      () => {
        if (busy || own !== remaining || confirm.open || guide.open) return
        const restored = remaining.slice()
        restored.splice(index, 0, photo)
        return commit(restored, index, '照片已重新挂好', null, index)
      },
    )
  }
  $('#files').onchange = (e) => {
    const files = Array.from(e.target.files)
    e.target.value = ''
    importFiles(files)
  }
  const dropHint = $('#dropHint')
  window.addEventListener('dragover', (e) => {
    e.preventDefault()
    if (!Array.from(e.dataTransfer.types).includes('Files') || guide.open || confirm.open || busy)
      return
    e.dataTransfer.dropEffect = 'copy'
    dropHint.hidden = false
  })
  window.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget) dropHint.hidden = true
  })
  window.addEventListener('drop', (e) => {
    e.preventDefault()
    dropHint.hidden = true
    importFiles(Array.from(e.dataTransfer.files))
  })
  window.addEventListener('keydown', (e) => {
    if (guide.open || confirm.open || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.target.tagName === 'BUTTON' && ['Enter', ' '].includes(e.key)) return
    if (e.key === 'Escape') game.close()
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      game.next(e.key === 'ArrowLeft' ? -1 : 1)
    else if (e.key === 'Enter')
      b.selectedMode ? game.close() : b.isAlbum ? game.show(b.page * 6) : game.toggle()
    else if (e.key.toLowerCase() === 'o' && !e.repeat) addPhoto()
    else if (e.key === 'Delete' && b.selectedMode && !e.repeat) removePhoto(b.selected)
    else if (e.key === ' ' && !b.isAlbum && !b.selectedMode && !e.repeat) game.burst(800, 398, 1)
    else return
    if (!e.repeat) bells.ring()
    e.preventDefault()
  })
  window.addEventListener('resize', size)
  document.addEventListener('visibilitychange', () => (prev = 0))
  size()
  frame(now())
  $('#loading').hidden = true
  $('#tools').hidden = false
  hydrate()
}
main().catch((error) => {
  console.error(error)
  $('#loading').hidden = false
  note('动画未能启动，请在浏览器中重新打开', 6000)
})
