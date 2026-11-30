/* Original WebGL Earth treatment. No external runtime or remote requests. */
(function () {
  'use strict';

  const script = document.currentScript;
  const textureURL = new URL('assets/earth-map.jpg', script ? script.src : window.location.href).href;

  function initEarth() {
    const canvas = document.getElementById('earth-canvas');
    if (!canvas) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const host = canvas.closest('.globe-visual') || canvas;
    let gl;
    let frame = 0;
    let visible = false;
    let ready = false;
    let failed = false;
    let rotation = 0.055;
    let scrollRotation = 0;
    let lastDraw = 0;
    let lastTime = 0;

    function fallback() {
      failed = true;
      cancelAnimationFrame(frame);
      canvas.style.borderRadius = '50%';
      canvas.style.backgroundImage = 'radial-gradient(circle at 25% 30%, transparent 15%, rgba(4,10,16,.35) 55%, #04070b 94%), url("' + textureURL + '")';
      canvas.style.backgroundSize = 'cover, 200% 100%';
      canvas.style.backgroundPosition = 'center, 48% center';
      canvas.style.boxShadow = 'inset -18px -12px 55px #03060b, 0 0 28px rgba(79,121,151,.12)';
    }

    try {
      gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    } catch (_) { /* Static sphere remains available on unsupported devices. */ }
    if (!gl) { fallback(); return; }

    const vertexSource = [
      'attribute vec2 a_position;',
      'varying vec2 v_position;',
      'void main() {',
      '  v_position = a_position;',
      '  gl_Position = vec4(a_position, 0.0, 1.0);',
      '}'
    ].join('\n');

    const fragmentSource = [
      'precision highp float;',
      'varying vec2 v_position;',
      'uniform vec2 u_resolution;',
      'uniform sampler2D u_earth;',
      'uniform float u_rotation;',
      'const float PI = 3.14159265359;',
      'void main() {',
      '  vec2 p = v_position * u_resolution / min(u_resolution.x, u_resolution.y);',
      '  p /= 0.93;',
      '  float radius = length(p);',
      '  if (radius > 1.055) { gl_FragColor = vec4(0.0); return; }',
      '  if (radius > 1.0) {',
      '    float atmosphere = pow(max(0.0, 1.0 - (radius - 1.0) / 0.055), 3.0) * 0.23;',
      '    atmosphere *= 0.55 + 0.45 * max(0.0, -p.x);',
      '    gl_FragColor = vec4(vec3(0.25, 0.43, 0.58), atmosphere);',
      '    return;',
      '  }',
      '  vec3 normal = normalize(vec3(p.x, p.y, sqrt(max(0.0, 1.0 - dot(p,p)))));',
      '  float tilt = -0.16;',
      '  vec3 n = vec3(normal.x, normal.y * cos(tilt) - normal.z * sin(tilt), normal.y * sin(tilt) + normal.z * cos(tilt));',
      '  vec2 uv = vec2(fract(atan(n.x, n.z) / (2.0 * PI) + 0.5 + u_rotation), 0.5 - asin(clamp(n.y, -1.0, 1.0)) / PI);',
      '  vec3 earth = texture2D(u_earth, uv).rgb;',
      '  float grey = dot(earth, vec3(0.2126, 0.7152, 0.0722));',
      '  earth = mix(vec3(grey), earth, 0.68);',
      '  float sunlight = max(0.0, dot(normal, normalize(vec3(-0.8, 0.45, 0.8))));',
      '  float light = 0.065 + 1.18 * pow(sunlight, 0.85);',
      '  vec3 color = earth * light;',
      '  float rim = pow(1.0 - normal.z, 3.5);',
      '  color += vec3(0.12, 0.24, 0.34) * rim * (0.2 + sunlight * 0.8);',
      '  float alpha = 1.0 - smoothstep(0.996, 1.0, radius);',
      '  gl_FragColor = vec4(color, alpha);',
      '}'
    ].join('\n');

    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vertex = compile(gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) { fallback(); return; }

    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { fallback(); return; }
    gl.useProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      resolution: gl.getUniformLocation(program, 'u_resolution'),
      rotation: gl.getUniformLocation(program, 'u_rotation'),
      earth: gl.getUniformLocation(program, 'u_earth')
    };
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(uniforms.earth, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    function draw() {
      if (!ready || failed) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.rotation, rotation + scrollRotation);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 1300 / Math.max(bounds.width, bounds.height));
      canvas.width = Math.max(1, Math.round(bounds.width * ratio));
      canvas.height = Math.max(1, Math.round(bounds.height * ratio));
      draw();
    }

    function animate(time) {
      frame = 0;
      if (!visible || document.hidden || motion.matches || !ready || failed) { lastTime = 0; return; }
      if (time - lastDraw > 32) {
        if (lastTime) rotation += Math.min((time - lastTime) / 1000, 0.1) * 0.006;
        lastTime = time;
        lastDraw = time;
        draw();
      }
      frame = requestAnimationFrame(animate);
    }

    function updateAnimation() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      if (visible && !document.hidden && !motion.matches && ready && !failed) frame = requestAnimationFrame(animate);
      else draw();
    }

    const image = new Image();
    image.onload = function () {
      if (failed) return;
      try {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        ready = true;
        resize();
        updateAnimation();
      } catch (_) { fallback(); }
    };
    image.onerror = fallback;
    image.src = textureURL;

    // Scroll hook used by app.js: adds a scroll-driven spin on top of the idle drift.
    window.motoEarth = { setScrollRotation: function (value) { scrollRotation = value; if (ready && !failed) draw(); } };

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        updateAnimation();
      }, { rootMargin: '80px' }).observe(host);
    } else { visible = true; }
    document.addEventListener('visibilitychange', updateAnimation);
    if (motion.addEventListener) motion.addEventListener('change', updateAnimation);
    canvas.addEventListener('webglcontextlost', function (event) { event.preventDefault(); fallback(); });
    resize();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initEarth, { once: true });
  else initEarth();
})();
