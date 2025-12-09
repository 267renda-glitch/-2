import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { TreeState, DualPosition } from '../types';
import { TREE_CONFIG, COLORS, MORANDI_PALETTE } from '../constants';

interface OrnamentsProps {
  state: TreeState;
}

const Ornaments: React.FC<OrnamentsProps> = ({ state }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const pearlRef = useRef<THREE.InstancedMesh>(null);
  const starRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Data Generation
  const { gemData, pearlData, gemColors, gemScales } = useMemo(() => {
    // Gems
    const gems: DualPosition[] = [];
    const gColors = new Float32Array(TREE_CONFIG.ornamentCount * 3);
    const gemScales = new Float32Array(TREE_CONFIG.ornamentCount);

    for (let i = 0; i < TREE_CONFIG.ornamentCount; i++) {
        const yNorm = Math.random();
        const y = (yNorm - 0.5) * TREE_CONFIG.height;
        const radiusAtY = (1 - yNorm) * TREE_CONFIG.radius;
        const theta = Math.random() * Math.PI * 2;
        const x = radiusAtY * Math.cos(theta);
        const z = radiusAtY * Math.sin(theta);

        const chaosR = 30 * Math.cbrt(Math.random());
        // Chaos spherical position
        const u = Math.random();
        const v = Math.random();
        const phi = Math.acos(2 * v - 1);
        const lam = 2 * Math.PI * u;

        gems.push({
            target: new THREE.Vector3(x, y, z),
            chaos: new THREE.Vector3(chaosR * Math.sin(phi) * Math.cos(lam), chaosR * Math.sin(phi) * Math.sin(lam), chaosR * Math.cos(phi)),
            current: new THREE.Vector3(x, y, z),
            speed: Math.random() * 2 + 0.5
        });

        // Morandi Color Selection
        const color = MORANDI_PALETTE[Math.floor(Math.random() * MORANDI_PALETTE.length)];
        gColors[i * 3] = color.r;
        gColors[i * 3 + 1] = color.g;
        gColors[i * 3 + 2] = color.b;

        // Varied Size (0.5x to 1.5x)
        gemScales[i] = 0.5 + Math.random(); 
    }

    // Pearls (spiraling)
    const pearls: DualPosition[] = [];
    for (let i = 0; i < TREE_CONFIG.pearlCount; i++) {
        const t = i / TREE_CONFIG.pearlCount;
        const y = (t - 0.5) * TREE_CONFIG.height;
        const radius = (1 - t) * (TREE_CONFIG.radius + 0.5);
        const angle = t * Math.PI * 10;
        
        const x = radius * Math.cos(angle);
        const z = radius * Math.sin(angle);
        
        const chaosR = 20 * Math.random();

        pearls.push({
            target: new THREE.Vector3(x, y, z),
            chaos: new THREE.Vector3((Math.random()-0.5)*chaosR, (Math.random()-0.5)*chaosR, (Math.random()-0.5)*chaosR),
            current: new THREE.Vector3(x, y, z),
            speed: Math.random() + 0.2
        });
    }

    return { gemData: gems, pearlData: pearls, gemColors: gColors, gemScales };
  }, []);

  useFrame((stateThree, delta) => {
    const isChaos = state === TreeState.CHAOS;
    const targetKey = isChaos ? 'chaos' : 'target';
    
    // Update Gems
    if (meshRef.current) {
        let i = 0;
        for (const gem of gemData) {
            const target = gem[targetKey];
            const lerpFactor = THREE.MathUtils.clamp(delta * gem.speed, 0, 1);
            gem.current.lerp(target, lerpFactor);
            
            dummy.position.copy(gem.current);
            dummy.rotation.x += delta;
            dummy.rotation.y += delta;
            
            // Base scale 0.15 * Random Variation
            const s = (isChaos ? 0.3 : 0.15) * gemScales[i];
            dummy.scale.setScalar(s);
            
            dummy.updateMatrix();
            meshRef.current.setColorAt(i, new THREE.Color(gemColors[i*3], gemColors[i*3+1], gemColors[i*3+2]));
            meshRef.current.setMatrixAt(i++, dummy.matrix);
        }
        if(!isChaos) meshRef.current.rotation.y += delta * 0.05;
        meshRef.current.instanceMatrix.needsUpdate = true;
        if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
    }

    // Update Pearls
    if (pearlRef.current) {
        let i = 0;
        for (const pearl of pearlData) {
            const target = pearl[targetKey];
            const lerpFactor = THREE.MathUtils.clamp(delta * pearl.speed * 0.5, 0, 1);
            pearl.current.lerp(target, lerpFactor);

            dummy.position.copy(pearl.current);
            dummy.rotation.set(0,0,0);
            dummy.scale.setScalar(0.4);
            dummy.updateMatrix();
            pearlRef.current.setMatrixAt(i++, dummy.matrix);
        }
        if(!isChaos) pearlRef.current.rotation.y += delta * 0.05;
        pearlRef.current.instanceMatrix.needsUpdate = true;
    }

    // Star Animation (Heavier Physics)
    if (starRef.current) {
        const time = stateThree.clock.elapsedTime;
        const hover = Math.sin(time * 1.5) * 0.25;

        const starTargetY = isChaos ? 0 : (TREE_CONFIG.height / 2 + 1.2) + hover;
        const targetPos = new THREE.Vector3(0, starTargetY, 0);

        // Physics: Heavier weight (lower lerp factor)
        starRef.current.position.lerp(targetPos, delta * 1.0);
        
        starRef.current.rotation.y += delta * 0.5;
        
        if (isChaos) {
            starRef.current.rotation.z += delta * 0.5;
        } else {
            starRef.current.rotation.z = Math.sin(time) * 0.05;
        }
    }
  });

  // Create Halo Texture
  const haloTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (context) {
        const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
        gradient.addColorStop(0.4, 'rgba(229, 231, 235, 0.5)'); // Silver
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  return (
    <>
        {/* Gems: Cut gems with Morandi Colors */}
        <instancedMesh ref={meshRef} args={[undefined, undefined, TREE_CONFIG.ornamentCount]}>
            <icosahedronGeometry args={[1, 0]} /> {/* Base size 1, scaled by matrix */}
            <meshPhysicalMaterial 
                roughness={0.1} 
                metalness={0.6} 
                transmission={0.2}
                thickness={1.0}
            />
        </instancedMesh>

        {/* Pearls */}
        <instancedMesh ref={pearlRef} args={[undefined, undefined, TREE_CONFIG.pearlCount]}>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshPhysicalMaterial 
                color={COLORS.silver} 
                roughness={0.2} 
                metalness={0.4} 
                clearcoat={1} 
            />
        </instancedMesh>

        {/* Floating Star - Merkaba (Six Pointed) with Halo */}
        <group ref={starRef} position={[0, TREE_CONFIG.height/2 + 1.2, 0]}>
            <group scale={[1.2, 1.2, 1.2]}>
                {/* Tetrahedron 1 */}
                <mesh>
                    <tetrahedronGeometry args={[1, 0]} />
                    <meshStandardMaterial color={COLORS.silver} metalness={1} roughness={0.1} />
                </mesh>
                {/* Tetrahedron 2 (Inverted) */}
                <mesh rotation={[Math.PI, 0, Math.PI/3]}> 
                    <tetrahedronGeometry args={[1, 0]} />
                    <meshStandardMaterial color={COLORS.silver} metalness={1} roughness={0.1} />
                </mesh>
            </group>

            {/* Silver Halo Sprite */}
            <sprite scale={[5, 5, 1]}>
                <spriteMaterial map={haloTexture} transparent opacity={0.6} blending={THREE.AdditiveBlending} />
            </sprite>

            {/* Light */}
            <pointLight distance={15} intensity={1.5} color="#e5e7eb" decay={2} />
        </group>
    </>
  );
};

export default Ornaments;