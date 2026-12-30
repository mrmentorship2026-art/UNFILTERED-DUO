/* Liquid glass: each panel is treated as a slab of glass (n = 1.5) with a rounded bevel.
   Snell's law gives how far light bends at every point; that becomes an SVG displacement map. */
(function () {
  var defs = document.getElementById("lenses"), made = {}, NS = "http://www.w3.org/2000/svg";
  var ok = !!window.chrome || /Chrome\//.test(navigator.userAgent);

  function sdf(x, y, w, h, r) {
    var qx = Math.abs(x - w / 2) - w / 2 + r, qy = Math.abs(y - h / 2) - h / 2 + r;
    return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
  }

  function lensMap(w, h, r) {
    var bevel = Math.min(28, h / 2, w / 2), thick = bevel * 1.5, n = 1.5;
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d"), img = g.createImageData(w, h), off = new Float32Array(w * h * 2), max = 1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var px = x + .5, py = y + .5, d = -sdf(px, py, w, h, r);
      if (d <= 0 || d >= bevel) continue;
      var t = Math.max(d / bevel, .03), u = 1 - t, base = 1 - u * u * u * u;
      var height = thick * Math.pow(base, .25);
      var a1 = Math.atan(u * u * u / Math.pow(base, .75) * thick / bevel);
      var a2 = Math.asin(Math.sin(a1) / n);
      var bend = height * Math.tan(a1 - a2);
      var nx = sdf(px + 1, py, w, h, r) - sdf(px - 1, py, w, h, r);
      var ny = sdf(px, py + 1, w, h, r) - sdf(px, py - 1, w, h, r);
      var len = Math.hypot(nx, ny) || 1, i = (y * w + x) * 2;
      off[i] = -nx / len * bend; off[i + 1] = -ny / len * bend;
      max = Math.max(max, Math.abs(off[i]), Math.abs(off[i + 1]));
    }
    for (var p = 0; p < w * h; p++) {
      img.data[p * 4] = 128 + 127 * off[p * 2] / max;
      img.data[p * 4 + 1] = 128 + 127 * off[p * 2 + 1] / max;
      img.data[p * 4 + 2] = 128; img.data[p * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return { url: c.toDataURL(), scale: max * 2 };
  }

  function node(parent, tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  }

  function filter(w, h, r) {
    var id = "l" + w + "x" + h + "x" + r;
    if (made[id]) return id;
    var m = lensMap(w, h, r);
    var f = node(defs, "filter", { id: id, x: 0, y: 0, width: w, height: h, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" });
    node(f, "feImage", { href: m.url, x: 0, y: 0, width: w, height: h, preserveAspectRatio: "none", result: "map" });
    // Red, green and blue bend by slightly different amounts, as in real glass.
    [["r", 1.1, "1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"],
     ["g", 1, "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0"],
     ["b", .9, "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"]].forEach(function (ch) {
      node(f, "feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: m.scale * ch[1], xChannelSelector: "R", yChannelSelector: "G" });
      node(f, "feColorMatrix", { type: "matrix", values: ch[2], result: ch[0] });
    });
    node(f, "feBlend", { in: "r", in2: "g", mode: "screen", result: "rg" });
    node(f, "feBlend", { in: "rg", in2: "b", mode: "screen" });
    made[id] = true;
    return id;
  }

  window.liquid = function (root) {
    if (!ok) return;
    var list = Array.prototype.slice.call(root.querySelectorAll(".glass"));
    if (root.classList && root.classList.contains("glass")) list.push(root);
    list.forEach(function (el) {
      var w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      var r = Math.round(Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2));
      var v = "url(#" + filter(w, h, r) + ") blur(1px) saturate(1.7) brightness(1.12)";
      el.style.backdropFilter = v;
    });
  };
})();
