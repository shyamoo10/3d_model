import * as THREE from 'three'

let fabricBump = null
let knitBump = null

function canvasTexture(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  draw(ctx, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.NoColorSpace
  return texture
}

export function getFabricBump() {
  if (fabricBump) return fabricBump
  fabricBump = canvasTexture(128, (ctx, size) => {
    const image = ctx.createImageData(size, size)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 118 + Math.random() * 48
      image.data[i] = v
      image.data[i + 1] = v
      image.data[i + 2] = v
      image.data[i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
    // soften the grain so it reads as cloth, not noise
    ctx.globalAlpha = 0.55
    ctx.drawImage(ctx.canvas, 0, 0)
  })
  fabricBump.repeat.set(7, 7)
  return fabricBump
}

export function getKnitBump() {
  if (knitBump) return knitBump
  knitBump = canvasTexture(128, (ctx, size) => {
    ctx.fillStyle = '#8a8a8a'
    ctx.fillRect(0, 0, size, size)
    for (let x = 0; x < size; x += 8) {
      const g = ctx.createLinearGradient(x, 0, x + 8, 0)
      g.addColorStop(0, '#5f5f5f')
      g.addColorStop(0.5, '#d0d0d0')
      g.addColorStop(1, '#5f5f5f')
      ctx.fillStyle = g
      ctx.fillRect(x, 0, 8, size)
    }
    for (let y = 0; y < size; y += 10) {
      ctx.fillStyle = 'rgba(40,40,40,0.18)'
      ctx.fillRect(0, y, size, 2)
    }
  })
  knitBump.repeat.set(10, 6)
  return knitBump
}

/** Mix a hex colour toward black (negative) or white (positive). */
export function shade(hex, amount) {
  const c = new THREE.Color(hex)
  if (amount >= 0) c.lerp(new THREE.Color('#ffffff'), amount)
  else c.lerp(new THREE.Color('#000000'), -amount)
  return `#${c.getHexString()}`
}

export function makeFaceTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
