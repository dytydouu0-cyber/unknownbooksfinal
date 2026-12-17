import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, useTexture } from '@react-three/drei';
import { SRGBColorSpace, type Group } from 'three';
import gsap from 'gsap';
import { BOOK } from '../data/book';

function BookModel({ open }: { open: boolean }) {
  const [front, back] = useTexture([BOOK.frontCover, BOOK.backCover]);
  const cover = useRef<Group>(null);
  const root = useRef<Group>(null);
  front.colorSpace = SRGBColorSpace;
  back.colorSpace = SRGBColorSpace;

  useEffect(() => {
    if (!cover.current) return;
    gsap.to(cover.current.rotation, { y: open ? -Math.PI * 0.82 : 0, duration: 1.05, ease: 'power3.inOut' });
  }, [open]);

  useEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(root.current.position, { y: -0.18 }, { y: 0, duration: 1.6, ease: 'power2.out' });
    gsap.fromTo(root.current.rotation, { y: -0.26, x: 0.08 }, { y: -0.12, x: 0, duration: 1.8, ease: 'power3.out' });
  }, []);

  return (
    <group ref={root} rotation={[0.02, -0.12, -0.02]}>
      {/* The page block gives the paperback its real thickness; both supplied covers remain untouched textures. */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[2.42, 3.63, 0.23]} />
        <meshStandardMaterial color="#e4ddcc" roughness={0.92} />
      </mesh>
      <mesh castShadow position={[0, 0, -0.128]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.42, 3.63]} />
        <meshStandardMaterial map={back} roughness={0.78} />
      </mesh>
      <group ref={cover} position={[-1.21, 0, 0.135]}>
        <mesh castShadow position={[1.21, 0, 0]}>
          <boxGeometry args={[2.42, 3.63, 0.045]} />
          <meshStandardMaterial color="#171513" roughness={0.82} />
        </mesh>
        <mesh position={[1.21, 0, 0.024]}>
          <planeGeometry args={[2.42, 3.63]} />
          <meshStandardMaterial map={front} roughness={0.82} />
        </mesh>
        <mesh position={[1.21, 0, -0.024]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.42, 3.63]} />
          <meshStandardMaterial color="#e9e2d4" roughness={1} />
        </mesh>
        <mesh position={[0.04, 0, 0]}>
          <boxGeometry args={[0.08, 3.62, 0.045]} />
          <meshStandardMaterial color="#1c1916" roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[2.38, 3.57, 0.008]} />
        <meshStandardMaterial color="#eee7da" roughness={1} />
      </mesh>
    </group>
  );
}

export default function BookScene({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  return (
    <div className={`book-scene ${compact ? 'book-scene--compact' : ''}`}>
        <Canvas
          shadows
          dpr={[1, 1.7]}
          camera={{ position: [0, 0.15, 7.3], fov: 34 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.setClearColor('#000000', 0);
            setIntroDone(true);
          }}
          fallback={<div className="scene-fallback"><img src={BOOK.frontCover} alt="Beyond Money front cover" /></div>}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={1.15} />
            <directionalLight position={[4, 5, 6]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} />
            <pointLight position={[-4, 0.5, 3]} color="#bb632e" intensity={18} distance={9} />
            <BookModel open={open} />
            <ContactShadows position={[0, -2.12, 0]} opacity={0.48} scale={7} blur={2.5} far={4} />
            <Environment preset="warehouse" />
            <OrbitControls enablePan={false} minDistance={5.2} maxDistance={9.5} minPolarAngle={0.85} maxPolarAngle={2.15} rotateSpeed={0.62} />
          </Suspense>
        </Canvas>
      <div className="scene-grain" aria-hidden="true" />
      <div className="scene-controls">
        <button className="scene-control" onClick={() => setOpen((value) => !value)} aria-pressed={open}>
          <span className="control-dot" /> {open ? 'CLOSE BOOK' : 'OPEN BOOK'}
        </button>
        <span className="scene-hint">DRAG TO ROTATE</span>
      </div>
      {!introDone && <span className="scene-loading">PREPARING THE OBJECT</span>}
    </div>
  );
}
