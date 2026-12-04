import * as THREE from 'three';
// Quarter resolution, HDR-only bloom: photographs and the photographed sky are
// below the threshold. One extraction and two five-tap separable blur passes.
export function createWorldGlow() {
  const a = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }),
    b = a.clone(),
    c = a.clone();
  const vertex = 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const extract = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader:
      'varying vec2 uv0;uniform sampler2D map;void main(){vec3 c=texture2D(map,uv0).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.2,2.4,l),1.);}',
    uniforms: { map: { value: null } },
    depthTest: false,
    depthWrite: false,
  });
  const blur = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader:
      'varying vec2 uv0;uniform sampler2D map;uniform vec2 stepSize;void main(){vec3 c=texture2D(map,uv0).rgb*.227027;c+=texture2D(map,uv0+stepSize*1.384615).rgb*.316216;c+=texture2D(map,uv0-stepSize*1.384615).rgb*.316216;c+=texture2D(map,uv0+stepSize*3.230769).rgb*.070270;c+=texture2D(map,uv0-stepSize*3.230769).rgb*.070270;gl_FragColor=vec4(c,1.);}',
    uniforms: { map: { value: null }, stepSize: { value: new THREE.Vector2() } },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), extract),
    scene = new THREE.Scene(),
    camera = new THREE.Camera();
  scene.add(quad);
  quad.frustumCulled = false;
  return {
    texture: c.texture,
    render(gl: THREE.WebGLRenderer, input: THREE.Texture, width: number, height: number) {
      const w = Math.max(1, Math.ceil(width / 4)),
        h = Math.max(1, Math.ceil(height / 4));
      for (const t of [a, b, c]) if (t.width !== w || t.height !== h) t.setSize(w, h);
      quad.material = extract;
      extract.uniforms.map.value = input;
      gl.setRenderTarget(a);
      gl.render(scene, camera);
      quad.material = blur;
      blur.uniforms.map.value = a.texture;
      blur.uniforms.stepSize.value.set(1 / w, 0);
      gl.setRenderTarget(b);
      gl.render(scene, camera);
      blur.uniforms.map.value = b.texture;
      blur.uniforms.stepSize.value.set(0, 1 / h);
      gl.setRenderTarget(c);
      gl.render(scene, camera);
    },
    dispose() {
      a.dispose();
      b.dispose();
      c.dispose();
      extract.dispose();
      blur.dispose();
      quad.geometry.dispose();
    },
  };
}
