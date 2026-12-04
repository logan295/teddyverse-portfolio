'use client';

import type { ThreeElements } from '@react-three/fiber';
import { Block, Tube, Strut, useMaterials } from './FilmCamera';
type GroupProps = ThreeElements['group'];

/** Folding director's chair. Feet touch local y=0; chair front is -Z. */
export function DirectorsChair({
  label = 'TEDDY BANKER',
  ...props
}: GroupProps & { label?: string }) {
  const m = useMaterials(label);
  return (
    <group {...props} name={props.name ?? 'directors-chair'}>
      {/* Crossed side frames: separate inner/outer rails and centre pivot. */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Strut
            from={[side * 0.262, 0.024, -0.252]}
            to={[side * 0.262, 0.64, 0.195]}
            width={0.033}
            depth={0.041}
            material={m.wood}
          />
          <Strut
            from={[side * 0.218, 0.024, 0.252]}
            to={[side * 0.218, 0.64, -0.195]}
            width={0.033}
            depth={0.041}
            material={m.wood}
          />
          <Tube
            at={[side * 0.268, 0.326, 0]}
            axis="x"
            radius={0.016}
            length={0.022}
            material={m.metal}
            segments={16}
          />
          <Tube
            at={[side * 0.283, 0.326, 0]}
            axis="x"
            radius={0.007}
            length={0.006}
            material={m.brass}
            segments={12}
          />
          {[-1, 1].map((end) => (
            <Block
              key={end}
              at={[side * (end < 0 ? 0.262 : 0.218), 0.011, end * 0.252]}
              size={[0.049, 0.022, 0.065]}
              material={m.rubber}
              radius={0.006}
            />
          ))}
          <Block
            size={[0.045, 0.045, 0.465]}
            at={[side * 0.238, 0.64, 0]}
            material={m.wood}
            radius={0.01}
          />
          <Strut
            from={[side * 0.238, 0.632, -0.164]}
            to={[side * 0.238, 0.82, -0.164]}
            width={0.029}
            material={m.wood}
          />
          <Strut
            from={[side * 0.238, 0.628, 0.185]}
            to={[side * 0.238, 1.1, 0.21]}
            width={0.031}
            material={m.wood}
          />
          <Block
            size={[0.063, 0.035, 0.451]}
            at={[side * 0.238, 0.827, 0.018]}
            material={m.wood}
            radius={0.01}
          />
          <Tube
            at={[side * 0.263, 0.65, -0.176]}
            axis="x"
            radius={0.009}
            length={0.008}
            material={m.brass}
            segments={12}
          />
          <Tube
            at={[side * 0.263, 0.825, 0.19]}
            axis="x"
            radius={0.009}
            length={0.008}
            material={m.brass}
            segments={12}
          />
        </group>
      ))}
      {/* Cross braces, footrest, and sling seat with rolled/stiched edges. */}
      <Strut from={[-0.218, 0.11, 0.22]} to={[0.218, 0.11, 0.22]} width={0.027} material={m.wood} />
      <Strut
        from={[-0.262, 0.17, -0.18]}
        to={[0.262, 0.17, -0.18]}
        width={0.027}
        material={m.wood}
      />
      <Block
        size={[0.485, 0.025, 0.075]}
        at={[0, 0.198, -0.208]}
        material={m.wood}
        radius={0.006}
      />
      <mesh
        position={[0, 0.637, -0.006]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={m.fabric}
        receiveShadow
        castShadow
      >
        <planeGeometry args={[0.454, 0.405, 8, 4]} />
      </mesh>
      {[-1, 1].map((side) => (
        <Tube
          key={side}
          at={[side * 0.225, 0.639, -0.006]}
          radius={0.009}
          length={0.408}
          material={m.fabric}
          segments={12}
        />
      ))}
      <Block
        size={[0.45, 0.008, 0.019]}
        at={[0, 0.639, -0.208]}
        material={m.fabric}
        radius={0.002}
      />
      {/* Double-sided canvas back. Lettering is a local deterministic canvas, not an external font request. */}
      <mesh
        position={[0, 0.994, 0.208]}
        rotation={[-0.055, 0, 0]}
        material={m.name}
        receiveShadow
        castShadow
      >
        <planeGeometry args={[0.446, 0.198]} />
      </mesh>
      {[-1, 1].map((side) => (
        <Tube
          key={side}
          at={[side * 0.224, 0.994, 0.208]}
          radius={0.009}
          length={0.206}
          axis="y"
          material={m.fabric}
          segments={12}
        />
      ))}
      <Block
        size={[0.446, 0.013, 0.011]}
        at={[0, 1.093, 0.203]}
        material={m.fabric}
        radius={0.003}
      />
      <Block
        size={[0.446, 0.013, 0.011]}
        at={[0, 0.896, 0.213]}
        material={m.fabric}
        radius={0.003}
      />
    </group>
  );
}
