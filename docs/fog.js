/* Volumetric-style fog: three depths of warped noise, lit from above, with drifting motes. */
(function () {
  var c = document.getElementById("fog"), gl = c.getContext("webgl", { antialias: false });
  window.fogBurst = function () {};
  if (!gl) return;
  var vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var fs = [
    "precision highp float;uniform vec2 res;uniform float t,burst;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}",
    "float cloud(vec2 p,float s){vec2 q=vec2(fbm(p+t*.05*s),fbm(p+vec2(5.2,1.3)-t*.04*s));vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*.06*s),fbm(p+3.*q+vec2(8.3,2.8)));return fbm(p+2.5*r);}",
    "void main(){vec2 uv=gl_FragCoord.xy/res;vec2 p=(gl_FragCoord.xy-.5*res)/res.y;",
    "vec3 col=mix(vec3(.012,.006,.032),vec3(.05,.02,.13),uv.y);",
    "vec2 sun=vec2(-.18,.62);float ld=length(p-sun);",
    "float a=atan(p.x-sun.x,sun.y-p.y);float ray=pow(n(vec2(a*9.+t*.12,t*.07)),3.)*exp(-ld*1.3);",
    "col+=vec3(.36,.2,.85)*ray*.55+vec3(.3,.15,.7)*exp(-ld*3.)*.5;",
    "for(int i=0;i<3;i++){float k=float(i);vec2 q=p*(1.3+k*.75)+vec2(t*(.018+.022*k),k*7.);",
    " float d=cloud(q,1.+k*.5);float lit=clamp((d-cloud(q+normalize(sun-p)*.14,1.+k*.5))*3.5+.45,0.,1.);",
    " float m=smoothstep(.40,.78,d)*mix(.9,.55,k/2.)*(1.-smoothstep(.0,1.05,uv.y-.1*k)*.55);",
    " m=clamp(m+burst*(.9-k*.1)*smoothstep(.15,.6,d),0.,1.);",
    " vec3 sh=mix(vec3(.045,.018,.12),vec3(.09,.035,.22),k/2.),hi=mix(vec3(.34,.2,.72),vec3(.68,.56,1.),k/2.);",
    " col=mix(col,mix(sh,hi,lit*lit),m*.82);}",
    "for(int i=0;i<2;i++){float k=float(i);vec2 g=p*(9.+k*7.)+vec2(sin(t*.2+k)*.3,-t*(.16+.1*k));vec2 id=floor(g),f=fract(g)-.5;",
    " float r=h(id+k*31.);vec2 o=(vec2(h(id+2.),h(id+5.))-.5)*.7;col+=vec3(.7,.55,1.)*step(.86,r)*smoothstep(.09,.0,length(f-o))*(.45+.4*sin(t*2.+r*40.));}",
    "col*=1.-.35*dot(p,p);col+=(h(gl_FragCoord.xy+t)-.5)/110.;gl_FragColor=vec4(col,1.);}"
  ].join("\n");
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(pr, "res"), uT = gl.getUniformLocation(pr, "t"), uB = gl.getUniformLocation(pr, "burst");
  var burst = 1, goal = 0, last = 0;
  window.fogBurst = function (v) { goal = v; };
  function size() {
    var s = Math.min(.65, 300 / innerWidth);
    c.width = Math.round(innerWidth * s); c.height = Math.round(innerHeight * s);
    gl.viewport(0, 0, c.width, c.height);
  }
  addEventListener("resize", size); size();
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  (function frame(ms) {
    requestAnimationFrame(frame);
    if (ms - last < 32 || document.hidden) return;
    var dt = Math.min((ms - last) / 1000, .1); last = ms;
    burst += (goal - burst) * Math.min(1, dt * 1.8);
    gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, still ? 4 : ms / 1000 + 4); gl.uniform1f(uB, burst);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  })(100);
})();
