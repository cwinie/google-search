attribute float aSize;
attribute float aPhase;

uniform float uTime;
uniform float uScrollProgress;
uniform float uOpacity;

varying float vAlpha;

void main() {
  vec3 pos = position;

  // Looping upward drift with horizontal oscillation
  float drift = mod(uTime * 0.12 + aPhase, 12.0) - 6.0;
  pos.y += drift;
  pos.x += sin(uTime * 0.25 + aPhase * 2.1) * 0.4;
  pos.z += cos(uTime * 0.18 + aPhase * 1.7) * 0.2;

  // Fade out on scroll
  float scrollFade = 1.0 - clamp(uScrollProgress * 2.0, 0.0, 1.0);

  // Breathing alpha from sine
  vAlpha = (0.4 + 0.6 * sin(uTime * 0.5 + aPhase)) * uOpacity * scrollFade;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = aSize * (250.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}
