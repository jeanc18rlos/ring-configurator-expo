import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber/native";
import * as THREE from "three";

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

float disk(vec2 uv, vec2 c, float r) {
  vec2 d = uv - c;
  if (d.x >  0.5) d.x -= 1.0;
  if (d.x < -0.5) d.x += 1.0;
  return 1.0 - smoothstep(0.0, r, length(d));
}

float softBand(float y, float center, float width) {
  return 1.0 - smoothstep(0.0, width, abs(y - center));
}

void main() {
  vec2 uv = vUv;

  // Vertical studio gradient (floor → horizon → ceiling)
  vec3 floorCol   = vec3(0.015, 0.018, 0.025);
  vec3 horizonCol = vec3(0.32, 0.35, 0.42);
  vec3 ceilCol    = vec3(0.55, 0.58, 0.66);
  vec3 col;
  if (uv.y < 0.45) {
    col = mix(floorCol, horizonCol, smoothstep(0.0, 0.45, uv.y));
  } else {
    col = mix(horizonCol, ceilCol, smoothstep(0.45, 1.0, uv.y));
  }

  // Bright studio strip (large softbox overhead)
  col += vec3(1.0, 0.96, 0.86) * softBand(uv.y, 0.78, 0.18) * 0.55;

  // Warm key softbox, upper right
  col += vec3(1.0, 0.92, 0.78) * pow(disk(uv, vec2(0.72, 0.68), 0.16), 1.6) * 2.4;

  // Cool fill softbox, upper left
  col += vec3(0.78, 0.88, 1.0) * pow(disk(uv, vec2(0.22, 0.62), 0.20), 1.6) * 1.4;

  // White hard rim, far left
  col += vec3(1.0) * pow(disk(uv, vec2(0.02, 0.58), 0.08), 2.0) * 2.6;

  // Crown highlight, top center
  col += vec3(1.0, 0.95, 0.82) * pow(disk(uv, vec2(0.5, 0.92), 0.24), 2.0) * 1.6;

  // Specular kicker, lower right
  col += vec3(1.0, 0.85, 0.65) * pow(disk(uv, vec2(0.85, 0.35), 0.08), 2.0) * 1.2;

  // Tone map to LDR (Reinhard) so highlights survive the 8-bit RT
  col = col / (col + vec3(0.85));
  col = pow(col, vec3(1.0 / 2.2));

  gl_FragColor = vec4(col, 1.0);
}
`;

export function useStudioEnvMap(): THREE.Texture | null {
  const { gl } = useThree();
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    const target = new THREE.WebGLRenderTarget(1024, 512, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
      generateMipmaps: false,
    });
    target.texture.colorSpace = THREE.SRGBColorSpace;
    target.texture.mapping = THREE.EquirectangularReflectionMapping;
    target.texture.wrapS = THREE.RepeatWrapping;
    target.texture.wrapT = THREE.ClampToEdgeWrapping;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    const prev = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(prev);

    setTex(target.texture);

    return () => {
      target.dispose();
      quad.geometry.dispose();
      material.dispose();
    };
  }, [gl]);

  return tex;
}
