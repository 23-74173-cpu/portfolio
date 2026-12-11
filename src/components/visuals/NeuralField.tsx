import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useReducedMotion } from '../../hooks/useMedia'

interface NeuralFieldProps {
  className?: string
}

/**
 * "Latent Field" — an original WebGL centrepiece.
 * A dense point cloud sampled on a distorted sphere, with sparse connection
 * lines and orbital rings. It represents a high-dimensional latent space:
 * atmosphere, not a product render.
 */
export function NeuralField({ className }: NeuralFieldProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      mount.dataset.failed = 'true'
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(0, 0, 4.4)

    renderer.setClearColor(0x000000, 0)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
    mount.appendChild(renderer.domElement)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.setAttribute('aria-hidden', 'true')

    const group = new THREE.Group()
    scene.add(group)

    const isSmall = window.innerWidth < 760
    const count = isSmall ? 7200 : 17000
    const positions = new Float32Array(count * 3)
    const randoms = new Float32Array(count)
    const sizes = new Float32Array(count)
    const golden = Math.PI * (3 - Math.sqrt(5))

    for (let i = 0; i < count; i++) {
      const t = i / count
      const y = 1 - t * 2
      const radius = Math.sqrt(Math.max(0, 1 - y * y))
      const theta = golden * i
      const jitter = 1 + (Math.sin(i * 12.9898) * 0.5 + 0.5) * 0.075
      const r = 1.72 * jitter
      const x = Math.cos(theta) * radius * r
      const z = Math.sin(theta) * radius * r
      const yy = y * r * (1 + Math.sin(i * 0.37) * 0.02)
      positions[i * 3] = x
      positions[i * 3 + 1] = yy
      positions[i * 3 + 2] = z
      randoms[i] = t
      sizes[i] = 0.5 + ((Math.sin(i * 78.233) * 0.5 + 0.5) * 1.9)
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('aRand', new THREE.BufferAttribute(randoms, 1))
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uBone: { value: new THREE.Color('#f1efe7') },
      uAccent: { value: new THREE.Color('#d3f36a') },
    }

    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute float aRand;
        attribute float aSize;
        varying float vRand;
        void main() {
          vec3 p = position;
          float wave = sin(p.x * 2.4 + uTime * 0.32)
                    * cos(p.y * 1.9 - uTime * 0.24)
                    * sin(p.z * 2.7 + uTime * 0.18);
          p += normalize(p) * wave * 0.085;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uPixelRatio * (26.0 / -mv.z);
          vRand = aRand;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uBone;
        uniform vec3 uAccent;
        varying float vRand;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float alpha = smoothstep(0.52, 0.04, d);
          vec3 color = mix(uBone, uAccent, smoothstep(0.72, 0.99, vRand));
          gl_FragColor = vec4(color, alpha * (0.24 + vRand * 0.62));
        }
      `,
    })

    const points = new THREE.Points(geometry, material)
    group.add(points)

    // Sparse connections
    const linePositions: number[] = []
    const segmentCount = isSmall ? 160 : 420
    for (let i = 0; i < segmentCount; i++) {
      const a = Math.floor(Math.random() * count)
      const b = Math.floor(Math.random() * count)
      const ax = positions[a * 3]
      const ay = positions[a * 3 + 1]
      const az = positions[a * 3 + 2]
      const bx = positions[b * 3]
      const by = positions[b * 3 + 1]
      const bz = positions[b * 3 + 2]
      const dx = ax - bx
      const dy = ay - by
      const dz = az - bz
      if (dx * dx + dy * dy + dz * dz < 0.42) {
        linePositions.push(ax, ay, az, bx, by, bz)
      }
    }
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3))
    const lineMat = new THREE.LineBasicMaterial({
      color: '#d3f36a',
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const lines = new THREE.LineSegments(lineGeo, lineMat)
    group.add(lines)

    // Orbital rings
    const ringGroup = new THREE.Group()
    for (let r = 0; r < 3; r++) {
      const radius = 2.02 + r * 0.13
      const pts: THREE.Vector3[] = []
      const segments = 220
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2
        pts.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0))
      }
      const ringGeo = new THREE.BufferGeometry().setFromPoints(pts)
      const ringMat = new THREE.LineBasicMaterial({
        color: r === 1 ? '#d3f36a' : '#f1efe7',
        transparent: true,
        opacity: r === 1 ? 0.2 : 0.1,
      })
      const ring = new THREE.LineLoop(ringGeo, ringMat)
      ring.rotation.x = 1.15 + r * 0.22
      ring.rotation.y = r * 0.4
      ringGroup.add(ring)
    }
    group.add(ringGroup)

    const pointer = { x: 0, y: 0 }
    const target = { x: 0, y: 0 }

    const onPointerMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth - 0.5) * 0.45
      target.y = (e.clientY / window.innerHeight - 0.5) * 0.3
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    let visible = true
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.02 },
    )
    observer.observe(mount)

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount
      if (!w || !h) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      uniforms.uPixelRatio.value = renderer.getPixelRatio()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    const clock = new THREE.Clock()
    let raf = 0
    let running = true

    const render = () => {
      if (!running) return
      raf = requestAnimationFrame(render)
      const delta = clock.getDelta()
      pointer.x += (target.x - pointer.x) * 0.045
      pointer.y += (target.y - pointer.y) * 0.045

      if (visible && !document.hidden) {
        const time = clock.elapsedTime
        uniforms.uTime.value = time
        const slow = reduced ? 0 : 1
        group.rotation.y += delta * 0.075 * slow
        group.rotation.x = Math.sin(time * 0.12) * 0.06 * slow + pointer.y * 0.35
        group.rotation.y += pointer.x * 0.0015
        ringGroup.rotation.z += delta * 0.02 * slow
        renderer.render(scene, camera)
      }
    }

    if (reduced) {
      uniforms.uTime.value = 1.4
      group.rotation.y = 0.5
      group.rotation.x = -0.08
      renderer.render(scene, camera)
    } else {
      render()
    }

    return () => {
      running = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      observer.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          obj.geometry?.dispose()
          const m = obj.material
          if (Array.isArray(m)) m.forEach((mm) => mm.dispose())
          else m?.dispose()
        }
      })
      renderer.dispose()
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement)
      }
    }
  }, [reduced])

  return (
    <div ref={mountRef} className={`neural-field ${className ?? ''}`} aria-hidden="true">
      <div className="neural-field__fallback" />
    </div>
  )
}
