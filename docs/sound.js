/* Short glassy taps, generated on the spot, so there are no audio files to load. */
(function () {
  var ctx, on = true, btn = document.getElementById("sound");
  try { on = localStorage.getItem("tud-sound") !== "off"; } catch (e) {}
  function label() { btn.textContent = on ? "Sound on" : "Sound off"; }
  function tone(freq, end, level, length, delay) {
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(end, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + .005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + length + .02);
  }
  function play(kind) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!on || !AC) return;
    ctx = ctx || new AC();
    if (ctx.state === "suspended") ctx.resume();
    if (kind === "tab") { tone(620, 930, .12, .09); tone(1860, 1700, .035, .12, .02); }
    else if (kind === "open") { tone(420, 840, .11, .18); tone(1260, 1680, .04, .2, .04); }
    else if (kind === "close") { tone(720, 360, .1, .15); }
    else { tone(1150, 760, .1, .06); }
  }
  // "click" fires only for real taps, not when the finger is scrolling.
  document.addEventListener("click", function (e) {
    var hit = e.target.closest("button, a, #scrim");
    if (!hit) return;
    if (hit === btn) { on = !on; label(); try { localStorage.setItem("tud-sound", on ? "on" : "off"); } catch (x) {} }
    if (hit.id === "scrim" || hit.textContent === "Close") play("close");
    else if (hit.closest("#tabs")) play("tab");
    else if (hit.matches("button.card")) play("open");
    else play("tap");
  }, true);
  label();
})();
