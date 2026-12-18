/* Fondo fluido WebGL (domain warping) para la pantalla de login */
(() => {
  const canvas = document.getElementById('fluid-bg');
  if (!canvas) return;

  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return; // Si el dispositivo no soporta WebGL, quedan los orbes CSS

  const vertexSource = `
    attribute vec2 position;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec2 u_mouse;

    // Ruido suave (value noise)
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float value = 0.0;
      float amplitude = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        value += amplitude * noise(p);
        p = rot * p * 2.02;
        amplitude *= 0.5;
      }
      return value;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      float aspect = u_resolution.x / max(u_resolution.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.4;

      // Interacción sutil con el mouse
      vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 0.6;
      p -= m;

      float t = u_time * 0.16;

      // Domain warping: el ruido se deforma a sí mismo como tinta/humo
      vec2 q = vec2(
        fbm(p + vec2(0.0, t)),
        fbm(p + vec2(5.2, 1.3 - t))
      );

      vec2 r = vec2(
        fbm(p + 2.8 * q + vec2(1.7, 9.2) + 0.35 * t),
        fbm(p + 2.8 * q + vec2(8.3, 2.8) - 0.28 * t)
      );

      float f = fbm(p + 2.6 * r);

      // Paleta profunda y luminosa: azul noche, cian, violeta, coral y ámbar
      vec3 base   = vec3(0.05, 0.06, 0.14);
      vec3 cyan   = vec3(0.06, 0.65, 0.92);
      vec3 violet = vec3(0.55, 0.28, 0.95);
      vec3 coral  = vec3(0.98, 0.38, 0.50);
      vec3 amber  = vec3(0.98, 0.68, 0.22);

      vec3 color = mix(base, cyan, smoothstep(0.15, 0.65, q.x));
      color = mix(color, violet, smoothstep(0.25, 0.85, q.y));
      color = mix(color, coral, smoothstep(0.35, 0.85, r.x) * 0.85);
      color = mix(color, amber, smoothstep(0.58, 0.95, f) * 0.78);

      // Toque de brillo suave en las crestas del fluido
      color += vec3(0.18, 0.22, 0.28) * pow(clamp(f, 0.0, 1.0), 3.0);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) return;

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const positionLoc = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(positionLoc);
  gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

  const resolutionLoc = gl.getUniformLocation(program, 'u_resolution');
  const timeLoc = gl.getUniformLocation(program, 'u_time');
  const mouseLoc = gl.getUniformLocation(program, 'u_mouse');

  let targetMouseX = 0.5, targetMouseY = 0.5;
  let currentMouseX = 0.5, currentMouseY = 0.5;

  window.addEventListener('pointermove', event => {
    targetMouseX = event.clientX / window.innerWidth;
    targetMouseY = 1.0 - event.clientY / window.innerHeight;
  });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Limitamos la resolución interna para que vaya fluido incluso en celulares
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(rect.width * scale);
    canvas.height = Math.floor(rect.height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  window.addEventListener('resize', resize);
  resize();

  const startTime = performance.now();

  function render(now) {
    // Solo dibuja cuando el login está visible
    if (document.body.classList.contains('locked')) {
      if (canvas.width === 0 || canvas.height === 0) resize();

      currentMouseX += (targetMouseX - currentMouseX) * 0.05;
      currentMouseY += (targetMouseY - currentMouseY) * 0.05;

      gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, (now - startTime) * 0.001);
      gl.uniform2f(mouseLoc, currentMouseX, currentMouseY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();