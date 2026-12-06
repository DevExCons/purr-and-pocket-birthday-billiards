import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Lightweight 60fps Three.js luxury salon ambient backdrop for the Interactive 3D Voucher Pass:
 * gently orbiting brushed rose-gold halo rings, glowing champagne bokeh pearls, and star motes.
 */
export const VoucherBackdropCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 40);
    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight('#fff0e2', 0.9);
    scene.add(ambient);

    const roseLight = new THREE.PointLight('#f7a4c2', 14, 18);
    roseLight.position.set(-4, 3, 4);
    scene.add(roseLight);

    const goldLight = new THREE.PointLight('#f6cf84', 14, 18);
    goldLight.position.set(4, -2.5, 4);
    scene.add(goldLight);

    // Sculpted orbiting metallic rose-gold & champagne halo rings
    const ringGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#ecc688',
      roughness: 0.2,
      metalness: 0.9,
      transparent: true,
      opacity: 0.55,
    });
    const roseMat = new THREE.MeshStandardMaterial({
      color: '#f2a9c0',
      roughness: 0.22,
      metalness: 0.85,
      transparent: true,
      opacity: 0.48,
    });

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.018, 12, 72), goldMat);
    ring1.rotation.set(1.1, 0.4, 0);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.014, 12, 64), roseMat);
    ring2.rotation.set(-0.85, -0.5, 0.3);
    ringGroup.add(ring1, ring2);
    scene.add(ringGroup);

    // Floating iridescent champagne pearls
    const orbGeo = new THREE.SphereGeometry(0.11, 18, 14);
    const orbs: { mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < 16; i++) {
      const isPink = i % 2 === 0;
      const mat = new THREE.MeshPhysicalMaterial({
        color: isPink ? '#f7b4ca' : '#f4cf88',
        roughness: 0.14,
        metalness: 0.4,
        clearcoat: 1,
        transparent: true,
        opacity: 0.62,
      });
      const mesh = new THREE.Mesh(orbGeo, mat);
      const scale = 0.45 + (i % 5) * 0.26;
      mesh.scale.setScalar(scale);
      const angle = (i / 16) * Math.PI * 2;
      const radius = 2.8 + (i % 4) * 0.72;
      const baseX = Math.cos(angle) * radius;
      const baseY = Math.sin(angle) * (radius * 0.72);
      const baseZ = -2.2 + (i % 3) * 0.9;
      mesh.position.set(baseX, baseY, baseZ);
      scene.add(mesh);
      orbs.push({ mesh, baseX, baseY, baseZ, speed: 0.35 + (i % 4) * 0.15, phase: i * 0.7 });
    }

    // Twinkling champagne dust motes
    const starCount = 120;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 14;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      starPos[i * 3 + 2] = -4 + Math.random() * 5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: '#fce2b0',
        size: 0.055,
        transparent: true,
        opacity: 0.6,
      })
    );
    scene.add(stars);

    const clock = new THREE.Clock();
    let rafId = 0;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      ring1.rotation.z = t * 0.14;
      ring1.rotation.x = 1.1 + Math.sin(t * 0.35) * 0.12;
      ring2.rotation.z = -t * 0.18;
      ring2.rotation.y = -0.5 + Math.cos(t * 0.3) * 0.15;

      for (const orb of orbs) {
        orb.mesh.position.y = orb.baseY + Math.sin(t * orb.speed + orb.phase) * 0.28;
        orb.mesh.position.x = orb.baseX + Math.cos(t * orb.speed * 0.7 + orb.phase) * 0.18;
      }

      stars.rotation.y = t * 0.025;
      stars.rotation.x = Math.sin(t * 0.12) * 0.05;

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  return <div ref={containerRef} className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
};
