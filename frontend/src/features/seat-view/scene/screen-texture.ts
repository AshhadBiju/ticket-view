import { CanvasTexture, SRGBColorSpace } from 'three'

/** Picks a stable hue from the movie title so every film gets its own colours. */
function hueFromText(text: string): number {
    return [...text].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 360, 17)
}

/**
 * Draws a simple "title card" for the movie onto a canvas, used as the image on
 * the 3D screen. No real poster or trailer is needed.
 */
export function createScreenTexture(
    movieTitle: string,
    aspectRatio: number,
    fontFamily: string
): CanvasTexture {
    const width = 2048
    const height = Math.round(width / aspectRatio)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')!

    const hue = hueFromText(movieTitle)

    // Sky-like gradient background.
    const background = context.createLinearGradient(0, 0, 0, height)
    background.addColorStop(0, `hsl(${hue}, 55%, 12%)`)
    background.addColorStop(0.65, `hsl(${(hue + 30) % 360}, 60%, 28%)`)
    background.addColorStop(1, `hsl(${(hue + 50) % 360}, 75%, 52%)`)
    context.fillStyle = background
    context.fillRect(0, 0, width, height)

    // A glowing "sun" on the horizon.
    const glow = context.createRadialGradient(
        width * 0.5,
        height * 0.95,
        0,
        width * 0.5,
        height * 0.95,
        height * 0.8
    )
    glow.addColorStop(0, `hsla(${(hue + 50) % 360}, 95%, 75%, 0.9)`)
    glow.addColorStop(1, 'hsla(0, 0%, 0%, 0)')
    context.fillStyle = glow
    context.fillRect(0, 0, width, height)

    // Distant hills silhouette.
    context.fillStyle = `hsl(${hue}, 40%, 7%)`
    context.beginPath()
    context.moveTo(0, height)
    for (let x = 0; x <= width; x += width / 12) {
        const y = height * (0.78 + 0.08 * Math.sin(x / 180 + hue))
        context.lineTo(x, y)
    }
    context.lineTo(width, height)
    context.closePath()
    context.fill()

    // Title.
    const fontSize = Math.min(
        height * 0.2,
        (width * 1.4) / Math.max(movieTitle.length, 6)
    )
    context.font = `700 ${fontSize}px ${fontFamily}`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.shadowColor = 'rgba(0, 0, 0, 0.6)'
    context.shadowBlur = fontSize * 0.25
    context.fillStyle = 'rgba(255, 255, 255, 0.95)'
    context.fillText(movieTitle.toUpperCase(), width / 2, height * 0.45)

    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 4
    return texture
}
