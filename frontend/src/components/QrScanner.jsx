import { useEffect, useRef } from 'react'
import {
  Html5QrcodeScanner,
  Html5QrcodeSupportedFormats,
} from 'html5-qrcode'

export default function QrScanner({ onScan }) {
  const containerRef = useRef(null)

  useEffect(() => {
    const element = document.createElement('div')
    const scannerId = `qr-${crypto.randomUUID()}`
    element.id = scannerId
    containerRef.current.appendChild(element)

    let active = true
    let scanned = false
    let cleanupPromise

    const scanner = new Html5QrcodeScanner(
      scannerId,
      {
        fps: 10,
        qrbox: { width: 200, height: 200 },
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        rememberLastUsedCamera: false,
      },
      false,
    )

    function clearScanner() {
      if (!cleanupPromise) {
        cleanupPromise = scanner.clear().catch((error) => {
          console.warn('Could not finish scanner cleanup:', error)
        })
      }

      return cleanupPromise
    }

    scanner.render(
      (decodedText) => {
        if (!active || scanned) return

        scanned = true
        onScan(decodedText)
        void clearScanner()
      },
      () => {
        // Frames without a readable QR code are normal.
      },
    )

    return () => {
      active = false
      element.style.display = 'none'
      void clearScanner().finally(() => element.remove())
    }
  }, [onScan])

  return (
    <section aria-label="QR code scanner">
      <p>
        Allow camera access and point it at the bike’s QR code.
        If the camera is unavailable, enter the code manually.
      </p>
      <div ref={containerRef} />
    </section>
  )
}