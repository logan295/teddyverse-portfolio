'use client';
import { useMemo, useRef } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FilmCamera } from './FilmCamera';
function attachment(model: THREE.Object3D, suffix: string, offset: THREE.Vector3) {
  model.updateMatrixWorld(true);
  let bone: THREE.Bone | undefined;
  model.traverse((o) => {
    if (o instanceof THREE.Bone && o.name.endsWith(suffix)) bone = o;
  });
  if (!bone) return null;
  const point = bone.getWorldPosition(new THREE.Vector3()).add(offset),
    desired = new THREE.Matrix4().makeTranslation(point.x, point.y, point.z),
    local = bone.matrixWorld.clone().invert().multiply(desired),
    position = new THREE.Vector3(),
    rotation = new THREE.Quaternion(),
    scale = new THREE.Vector3();
  local.decompose(position, rotation, scale);
  return { bone, position, rotation, scale };
}
function Lamp({ night }: { night: boolean }) {
  const light = useRef<THREE.SpotLight>(null),
    target = useMemo(() => {
      const o = new THREE.Object3D();
      o.position.set(0, -1.6, 7);
      return o;
    }, []);
  useFrame((_, dt) => {
    if (light.current) {
      light.current.intensity = THREE.MathUtils.damp(
        light.current.intensity,
        night ? 75 : 0,
        4,
        dt,
      );
      light.current.target = target;
    }
  });
  return (
    <group>
      <mesh visible={night}>
        <boxGeometry args={[0.08, 0.035, 0.045]} />
        <meshStandardMaterial color="#293438" roughness={0.7} />
      </mesh>
      <mesh visible={night} position={[0, 0, 0.026]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.013, 0.013, 0.013, 24]} />
        <meshStandardMaterial
          color="#fff4cb"
          emissive="#fff0c1"
          emissiveIntensity={night ? 4 : 0}
          roughness={0.1}
        />
      </mesh>
      <spotLight
        ref={light}
        color="#fff1ca"
        intensity={0}
        angle={0.38}
        penumbra={0.85}
        distance={24}
        decay={1.5}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.00015}
      />
      <primitive object={target} />
    </group>
  );
}
export function CharacterAccessories({
  model,
  night,
  cameraEquipped,
}: {
  model: THREE.Object3D;
  night: boolean;
  cameraEquipped: boolean;
}) {
  const head = useMemo(() => attachment(model, 'Head', new THREE.Vector3(0, 0.13, 0.11)), [model]);
  const hand = useMemo(
    () => attachment(model, 'RightHand', new THREE.Vector3(0.084, -0.105, 0.0385)),
    [model],
  );
  return (
    <>
      {head &&
        createPortal(
          <group position={head.position} quaternion={head.rotation} scale={head.scale}>
            <Lamp night={night} />
          </group>,
          head.bone,
        )}
      {hand &&
        createPortal(
          <group
            position={hand.position}
            quaternion={hand.rotation}
            scale={hand.scale}
            visible={cameraEquipped}
          >
            <FilmCamera scale={0.7} />
          </group>,
          hand.bone,
        )}
    </>
  );
}
export function prepareFieldOutfit(model: THREE.Object3D) {
  const uniforms: THREE.IUniform<number>[] = [];
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.name !== 'Teddy_Base_Tee_Jeans') return;
    const source = Array.isArray(o.material) ? o.material : [o.material];
    const materials = source.map((original) => {
      const material = (original as THREE.MeshStandardMaterial).clone(),
        field = { value: 0 };
      uniforms.push(field);
      material.onBeforeCompile = (shader) => {
        shader.uniforms.fieldOutfit = field;
        shader.fragmentShader =
          'uniform float fieldOutfit;\n' +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
        float shirt=smoothstep(.005,.055,diffuseColor.b-diffuseColor.r*.84);
        float luminance=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        vec3 fieldColor=mix(vec3(1.9,1.5,.9)*luminance,vec3(.22,.88,2.1)*luminance,shirt);
        diffuseColor.rgb=mix(diffuseColor.rgb,fieldColor,fieldOutfit);`,
          );
      };
      return material;
    });
    o.material = Array.isArray(o.material) ? materials : materials[0];
  });
  return uniforms;
}
