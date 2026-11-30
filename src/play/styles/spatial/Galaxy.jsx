import { useEffect, useRef } from "react";
import * as THREE from "three";

// ============================================================
// STAR CHART: the galaxy in the planisphere's window
// ============================================================
//
// The spiral point-cloud galaxy from the old galaxy hero
// (play/sections/HeroGalaxy.jsx), cut down to the scene alone:
// a starfield, faint nebula clouds and four spiral arms, turning
// slowly. Loaded lazily, Full tier only; it stops when off screen
// or when `paused`, and frees everything on unmount.
// ============================================================

const RADIUS = 64;
const ARMS = 4;
const NEBULA = [0x3a1f6e, 0x6d2f8f, 0x2a4bb0, 0x1f7a86, 0x7c3fd6];

function glowTexture(soft) {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    const stops = soft
        ? [[0, 0.5], [0.4, 0.16], [0.75, 0.04], [1, 0]]
        : [[0, 1], [0.18, 0.85], [0.45, 0.28], [1, 0]];
    for (const [at, alpha] of stops) gradient.addColorStop(at, `rgba(255,255,255,${alpha})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
}

function Galaxy({ paused = false, gold = "#D8B46A", blue = "#8FA8FF" }) {
    const mountRef = useRef(null);
    const pausedRef = useRef(paused);

    useEffect(() => {
        pausedRef.current = paused;
    }, [paused]);

    useEffect(() => {
        const mount = mountRef.current;
        if (!mount) return undefined;
        const small = mount.clientWidth < 520;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(mount.clientWidth, mount.clientHeight);
        renderer.setClearColor(0x000000, 0);
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, mount.clientWidth / mount.clientHeight, 0.1, 3000);
        camera.position.set(0, 0, 150);
        const world = new THREE.Group();
        world.rotation.x = -1.0;
        scene.add(world);

        const dot = glowTexture(false);
        const cloud = glowTexture(true);
        const disposables = [dot, cloud];
        const track = (thing) => {
            disposables.push(thing);
            return thing;
        };

        // the distant starfield
        const starCount = small ? 900 : 2000;
        const starPos = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount * 3; i += 1) starPos[i] = (Math.random() - 0.5) * 900;
        const starGeo = track(new THREE.BufferGeometry());
        starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
        scene.add(new THREE.Points(starGeo, track(new THREE.PointsMaterial({ size: 2, map: dot, transparent: true, opacity: 0.8, depthWrite: false, color: 0xe8ecff }))));

        // nebula clouds
        for (let i = 0; i < 7; i += 1) {
            const sprite = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: cloud, color: NEBULA[i % NEBULA.length], transparent: true, opacity: 0.16 + Math.random() * 0.12, depthWrite: false, blending: THREE.AdditiveBlending })));
            const angle = Math.random() * Math.PI * 2;
            const r = Math.random() * RADIUS * 0.85;
            sprite.position.set(Math.cos(angle) * r, (Math.random() - 0.5) * 10, Math.sin(angle) * r);
            const s = RADIUS * (1.1 + Math.random() * 1.4);
            sprite.scale.set(s, s, 1);
            world.add(sprite);
        }
        const core = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: cloud, color: 0xfff2e2, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })));
        core.scale.set(RADIUS * 0.6, RADIUS * 0.6, 1);
        world.add(core);

        // the spiral arms
        const points = small ? 5000 : 11000;
        const positions = new Float32Array(points * 3);
        const colors = new Float32Array(points * 3);
        const armColor = new THREE.Color(gold).lerp(new THREE.Color(0xffd9a8), 0.3);
        const edgeColor = new THREE.Color(blue);
        for (let i = 0; i < points; i += 1) {
            const radius = Math.pow(Math.random(), 0.55) * RADIUS;
            const branch = ((i % ARMS) / ARMS) * Math.PI * 2 + radius * 0.16;
            const spread = Math.pow(Math.random(), 2.2) * (0.35 + radius * 0.014) * (Math.random() < 0.5 ? 1 : -1);
            positions[i * 3] = Math.cos(branch + spread) * radius + (Math.random() - 0.5) * 2;
            positions[i * 3 + 1] = (Math.random() - 0.5) * Math.max(0.8, 4.5 - radius * 0.055);
            positions[i * 3 + 2] = Math.sin(branch + spread) * radius + (Math.random() - 0.5) * 2;
            const mix = radius / RADIUS;
            const color = new THREE.Color(0xfff4e8)
                .lerp(armColor, Math.min(1, mix * 1.3))
                .lerp(edgeColor, Math.max(0, mix - 0.55) * 1.6)
                .multiplyScalar(0.7 + Math.random() * 0.5);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }
        const galaxyGeo = track(new THREE.BufferGeometry());
        galaxyGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        galaxyGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        const galaxy = new THREE.Points(galaxyGeo, track(new THREE.PointsMaterial({ size: 1.4, map: dot, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending })));
        world.add(galaxy);

        let visible = true;
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
        });
        observer.observe(mount);

        const resize = () => {
            const { clientWidth: width, clientHeight: height } = mount;
            if (!width || !height) return;
            renderer.setSize(width, height);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
        };
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(mount);

        let frame = 0;
        let last = performance.now();
        const tick = (now) => {
            frame = requestAnimationFrame(tick);
            const delta = Math.min(0.05, (now - last) / 1000);
            last = now;
            if (!visible) return;
            if (!pausedRef.current) world.rotation.y += delta * 0.05;
            renderer.render(scene, camera);
        };
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            resizeObserver.disconnect();
            disposables.forEach((thing) => thing.dispose());
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, [gold, blue]);

    return <div ref={mountRef} className="sc-galaxy" aria-hidden="true" />;
}

export default Galaxy;
