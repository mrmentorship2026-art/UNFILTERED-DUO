/* Volumetric-style fog: three depths of warped noise, lit from above, with drifting motes. */
(function () {
  var c = document.getElementById("fog"), gl = c.getContext("webgl", { antialias: false });
  window.fogBurst = function () {};
  if (!gl) return;
  var vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  // The noise is made once and then only sampled, so each frame is cheap and can be drawn sharply.
  var fs = [
    "precision mediump float;uniform sampler2D tx;uniform vec2 res;uniform float t,burst;",
    "float dens(vec2 p,float k){vec2 q=texture2D(tx,p*.6+vec2(t*.006,-t*.004)+k*.37).rg;vec2 r=texture2D(tx,p+(q-.5)*.55+vec2(-t*.005,t*.007)+k*.71).ba;",
    " return texture2D(tx,p+(r-.5)*.4+vec2(t*.011,t*.003)+k*.19).r*.72+texture2D(tx,p*2.+(q-.5)*.5-vec2(t*.016,0.)).g*.28;}",
    "void main(){vec2 uv=gl_FragCoord.xy/res;vec2 p=(gl_FragCoord.xy-.5*res)/res.y;",
    "vec3 col=mix(vec3(.012,.006,.032),vec3(.05,.02,.13),uv.y);",
    "vec2 sun=vec2(-.18,.62);float ld=length(p-sun);",
    "float a=atan(p.x-sun.x,sun.y-p.y);float ray=texture2D(tx,vec2(a*.9+t*.006,t*.004)).b;",
    "col+=vec3(.36,.2,.85)*ray*ray*exp(-ld*1.3)*.5+vec3(.3,.15,.7)*exp(-ld*3.)*.5;",
    "vec2 l=normalize(sun-p)*.035;",
    "for(int i=0;i<3;i++){float k=float(i);vec2 q=p*(.34+k*.15)+vec2(t*(.003+.003*k),0.);",
    " float d=dens(q,k);float lit=clamp((d-dens(q+l,k))*3.+.45,0.,1.);",
    " float m=smoothstep(.34,.86,d)*(.85-k*.15)*(1.-smoothstep(0.,1.05,uv.y)*.5);",
    " m=clamp(m+burst*(.9-k*.1)*smoothstep(.1,.7,d),0.,1.);",
    " vec3 sh=mix(vec3(.04,.016,.11),vec3(.09,.035,.22),k*.5),hi=mix(vec3(.32,.19,.7),vec3(.62,.5,.97),k*.5);",
    " col=mix(col,mix(sh,hi,lit*lit),m*.8);}",
    "col*=1.-.35*dot(p,p);col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/128.;gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  // Seamlessly repeating soft noise, one independent pattern in each colour channel.
  function noiseTexture(N) {
    var out = new Uint8Array(N * N * 4), sum = new Float32Array(N * N);
    function fade(v) { return v * v * v * (v * (v * 6 - 15) + 10); }
    for (var ch = 0; ch < 4; ch++) {
      sum.fill(0);
      for (var o = 0, cells = 4, amp = .5; o < 5; o++, cells *= 2, amp *= .5) {
        var g = new Float32Array(cells * cells);
        for (var i = 0; i < g.length; i++) g[i] = Math.random();
        for (var y = 0; y < N; y++) {
          var gy = y * cells / N, y0 = gy | 0, y1 = (y0 + 1) % cells, fy = fade(gy - y0);
          for (var x = 0; x < N; x++) {
            var gx = x * cells / N, x0 = gx | 0, x1 = (x0 + 1) % cells, fx = fade(gx - x0);
            var top = g[y0 * cells + x0] + (g[y0 * cells + x1] - g[y0 * cells + x0]) * fx;
            var low = g[y1 * cells + x0] + (g[y1 * cells + x1] - g[y1 * cells + x0]) * fx;
            sum[y * N + x] += amp * (top + (low - top) * fy);
          }
        }
      }
      var lo = 1, hi = 0;
      for (var j = 0; j < sum.length; j++) { if (sum[j] < lo) lo = sum[j]; if (sum[j] > hi) hi = sum[j]; }
      for (var k = 0; k < sum.length; k++) out[k * 4 + ch] = (sum[k] - lo) / (hi - lo) * 255;
    }
    return out;
  }
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(pr, "res"), uT = gl.getUniformLocation(pr, "t"), uB = gl.getUniformLocation(pr, "burst");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTexture(512));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  var burst = 1, goal = 0, last = 0;
  window.fogBurst = function (v) { goal = v; };
  function size() {
    var s = Math.min(devicePixelRatio || 1, 540 / innerWidth);
    c.width = Math.round(innerWidth * s); c.height = Math.round(innerHeight * s);
    gl.viewport(0, 0, c.width, c.height);
  }
  addEventListener("resize", size); size();
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  (function frame(ms) {
    requestAnimationFrame(frame);
    if (ms - last < 40 || document.hidden) return;
    var dt = Math.min((ms - last) / 1000, .1); last = ms;
    burst += (goal - burst) * Math.min(1, dt * 1.8);
    gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, still ? 4 : ms / 1000 + 4); gl.uniform1f(uB, burst);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  })(100);
})();
