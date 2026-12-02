// Page code. Only this page uses it; shared things (GA, reactions, share, cross-links) come from /kit.js.
// Standard events: Lab.play() on the first core action, Lab.deep() at this page's "played deep" mark
// (from the spec), Lab.done() at the natural end (skip it if the page has none).
;(function () {
  var lab = window.Lab || { play: function () {}, deep: function () {}, done: function () {}, share: function () { return Promise.resolve(null) }, store: { get: function () { return null }, set: function () {} } }
  var DEEP_AT = 10 // from the spec
  var DONE_AT = 30 // from the spec; delete if there is no natural end

  var n = 0
  var btn = document.getElementById('act')
  var out = document.getElementById('count')
  btn.addEventListener('click', function () {
    n++
    out.textContent = String(n)
    if (n === 1) lab.play()
    if (n === DEEP_AT) lab.deep()
    if (n === DONE_AT) lab.done()
  })

  document.getElementById('share').addEventListener('click', function () {
    // the share text may say anything; only numbers and enums ever reach GA
    lab.share({ text: n + ' taps.', query: 'k=' + n })
  })
})()
