uniform vec3 uColor;

varying float vAlpha;

void main() {
  // Soft circle via distance from point center
  float dist = distance(gl_PointCoord, vec2(0.5));
  float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
  gl_FragColor = vec4(uColor, alpha * vAlpha);
}
