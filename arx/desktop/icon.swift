import AppKit

let source = URL(fileURLWithPath: ".github/arx-mark-dark.svg")
guard let image = NSImage(contentsOf: source) else { fatalError("Missing ARX mark") }
for size in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let width = size * scale
        let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: width,
            bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
            colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
        let bounds = NSRect(x: 0, y: 0, width: CGFloat(width), height: CGFloat(width))
        NSColor.white.setFill()
        NSBezierPath(roundedRect: bounds.insetBy(dx: bounds.width / 16, dy: bounds.height / 16),
                     xRadius: bounds.width / 5, yRadius: bounds.height / 5).fill()
        image.draw(in: bounds)
        NSGraphicsContext.restoreGraphicsState()
        let suffix = scale == 2 ? "@2x" : ""
        let path = "arx.iconset/icon_\(size)x\(size)\(suffix).png"
        try bitmap.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
    }
}
