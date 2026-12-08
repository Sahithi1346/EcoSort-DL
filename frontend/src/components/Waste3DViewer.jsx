import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function Waste3DViewer({ wasteType, imageUrl }) {
  const mountRef = useRef(null)
  const targetRot = useRef({ x: 0.12, y: 0.35 })
  const isHovering = useRef(false)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth || 400
    const height = container.clientHeight || 224

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 0.1, 3.2)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    // Studio 3-point lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0x0d281c, 1.25))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5)
    keyLight.position.set(3, 4, 5)
    scene.add(keyLight)
    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.85)
    rimLight.position.set(-4, 2, -3)
    scene.add(rimLight)

    const group = new THREE.Group()
    scene.add(group)

    const buildTexturedSlab = (tex) => {
      const aspect = tex?.image ? tex.image.width / tex.image.height : 1.3
      const h = 1.65
      const w = Math.min(2.4, Math.max(1.1, h * aspect))
      const depth = 0.18

      const sideMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.35,
        metalness: 0.25,
      })
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.28,
        metalness: 0.08,
      })

      const geo = new THREE.BoxGeometry(w, h, depth, 16, 16, 1)
      const mesh = new THREE.Mesh(geo, [
        sideMat,
        sideMat,
        sideMat,
        sideMat,
        faceMat,
        faceMat,
      ])
      group.add(mesh)

      // Subtle glowing emerald frame around the 3D object
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.55 }),
      )
      group.add(edges)
    }

    if (imageUrl) {
      const loader = new THREE.TextureLoader()
      loader.load(
        imageUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          buildTexturedSlab(tex)
        },
        undefined,
        () => buildTexturedSlab(null),
      )
    } else {
      buildTexturedSlab(null)
    }

    let animId
    const animate = () => {
      animId = requestAnimationFrame(animate)
      if (!isHovering.current) {
        targetRot.current.y += 0.008
        targetRot.current.x += (0.12 - targetRot.current.x) * 0.04
      }
      group.rotation.y += (targetRot.current.y - group.rotation.y) * 0.1
      group.rotation.x += (targetRot.current.x - group.rotation.x) * 0.1
      renderer.render(scene, camera)
    }
    animate()

    const ro = new ResizeObserver(() => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      if (w > 0 && h > 0) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    ro.observe(container)

    return () => {
      cancelAnimationFrame(animId)
      ro.disconnect()
      renderer.dispose()
    }
  }, [imageUrl, wasteType])

  return (
    <div
      onMouseEnter={() => {
        isHovering.current = true
      }}
      onMouseLeave={() => {
        isHovering.current = false
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const nx = (e.clientX - rect.left) / rect.width - 0.5
        const ny = (e.clientY - rect.top) / rect.height - 0.5
        targetRot.current.y = nx * Math.PI * 2
        targetRot.current.x = ny * Math.PI * 0.65
      }}
      className="relative h-56 w-full cursor-grab active:cursor-grabbing rounded-xl bg-gradient-to-b from-[#0e3423] via-[#071f15] to-[#04120c] overflow-hidden border border-emerald-500/20"
    >
      <div ref={mountRef} className="h-full w-full" />
      <span className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-0.5 text-[10px] font-bold text-[#064e3b] shadow-xs capitalize">
        3D View {wasteType ? `· ${wasteType}` : ''}
      </span>
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center">
        <div className="h-5 w-44 rounded-[100%] border border-emerald-400/70 shadow-[0_0_14px_rgba(52,211,153,0.55)]" />
        <span className="-mt-2.5 bg-[#05150e] px-2 text-[10px] font-bold tracking-wider text-emerald-300">
          ← 360° →
        </span>
      </div>
    </div>
  )
}
