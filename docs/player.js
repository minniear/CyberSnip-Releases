const video = document.querySelector('video')
const controls = document.querySelector('#controls')
const play = document.querySelector('#play')
const seek = controls.querySelector('input')
const clock = controls.querySelector('time')
const expand = document.querySelector('#expand')
const error = document.querySelector('figcaption')
const demos = Array.from(document.querySelectorAll('[data-demo]'))
const current = () => demos.find(demo => demo.hasAttribute('aria-current'))
const seconds = value => '0:' + String(Math.floor(value)).padStart(2, '0')
let progressFrame

function drawProgress() {
  const fraction = video.duration > 0 ? video.currentTime / video.duration : 0
  current().style.setProperty('--progress', String(Math.min(1, fraction)))
}

function followPlayback() {
  cancelAnimationFrame(progressFrame)
  drawProgress()
  if (!video.paused && !video.ended) progressFrame = requestAnimationFrame(followPlayback)
}

function update() {
  const length = Number.isFinite(video.duration) ? video.duration : Number(current().dataset.length)
  seek.max = length
  seek.value = video.currentTime
  seek.setAttribute('aria-valuetext', Math.round(video.currentTime) + ' seconds')
  clock.textContent = seconds(video.ended ? Math.round(length) : video.currentTime) + ' / ' + seconds(Math.round(length))
  play.dataset.playing = String(!video.paused)
  play.querySelector('span').textContent = video.ended ? 'Replay' : video.paused ? 'Play demo' : 'Pause'
}

function start() {
  video.play().catch(() => {
    if (!video.error) update()
  })
}

function toggle() {
  if (video.paused) start()
  else video.pause()
}

function playDemo(demo) {
  const previous = current()
  if (demo !== previous) {
    video.pause()
    previous.removeAttribute('aria-current')
    previous.style.removeProperty('--progress')
    demo.setAttribute('aria-current', 'true')
    error.hidden = true
    video.setAttribute('aria-label', demo.querySelector('b').textContent)
    video.setAttribute('aria-describedby', demo.dataset.demo)
    video.poster = 'assets/' + demo.dataset.demo + '.png'
    video.src = demo.href
    video.load()
  } else video.currentTime = 0
  update()
  start()
}

for (const type of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended']) video.addEventListener(type, update)
for (const type of ['playing', 'pause', 'seeked']) video.addEventListener(type, followPlayback)
video.addEventListener('ended', () => {
  if (!document.hidden && !navigator.connection?.saveData) {
    playDemo(demos[(demos.indexOf(current()) + 1) % demos.length])
  }
})
video.addEventListener('error', () => {
  const link = document.createElement('a')
  link.href = current().href
  link.textContent = 'Open the MP4 directly'
  error.replaceChildren('Couldn’t play this demo. ', link)
  error.hidden = false
})

for (const demo of demos) {
  demo.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (video.getBoundingClientRect().top < 0) video.scrollIntoView({ block: 'center' })
    playDemo(demo)
  })
}

seek.addEventListener('input', () => {
  video.currentTime = Number(seek.value)
  drawProgress()
})
play.addEventListener('click', toggle)
video.addEventListener('click', () => {
  if (!document.fullscreenElement && !video.webkitDisplayingFullscreen) toggle()
})
expand.hidden = !video.requestFullscreen && !video.webkitEnterFullscreen
expand.addEventListener('click', () => {
  if (video.requestFullscreen) video.requestFullscreen().catch(() => video.webkitEnterFullscreen?.())
  else video.webkitEnterFullscreen()
})
document.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video })
document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause() })
video.controls = false
controls.hidden = false
update()
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData && !document.hidden) start()
