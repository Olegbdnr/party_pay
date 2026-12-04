
"use client";

import { useEffect, useRef, useState } from "react";
import type { Html5Qrcode as Html5QrcodeType } from "html5-qrcode";

type ScannerStatus = "idle" | "scanning" | "success" | "error";

export default function QRScannerPage() {
  const scannerRef = useRef<Html5QrcodeType | null>(null);
  const scannedRef = useRef(false);

  const [status, setStatus] = useState<ScannerStatus>("idle");
  const [result, setResult] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [error, setError] = useState("");

  function validateUrl(value: string): string | null {
    try {
      const url = new URL(value.trim());

      if (url.protocol !== "https:" && url.protocol !== "http:") {
        return null;
      }

      return url.href;
    } catch {
      return null;
    }
  }

  async function stopScanner() {
    const scanner = scannerRef.current;

    if (!scanner) return;

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch (err) {
      console.error("Scanner stop error:", err);
    }
  }

  async function handleScan(decodedText: string) {
    if (scannedRef.current) return;

    scannedRef.current = true;

    const url = validateUrl(decodedText);

    await stopScanner();

    if (!url) {
      setError("QR-код не містить коректного HTTP(S) посилання.");
      setStatus("error");
      return;
    }

    setResult(url);
    setStatus("success");
  }

  async function startScanner() {
    setError("");
    setResult("");
    scannedRef.current = false;

    try {
      const { Html5Qrcode } = await import("html5-qrcode");

      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;
      setStatus("scanning");

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          void handleScan(decodedText);
        },
        () => {
          // QR-код ще не знайдений — це нормальна ситуація.
        }
      );

    } catch (err) {
      console.error("Scanner start error:", err);
      setError(
        "Не вдалося запустити камеру. Перевір дозвіл на використання камери та спробуй ще раз."
      );
      setStatus("error");
    }
  }

  async function resetScanner() {
    await stopScanner();

    scannerRef.current = null;
    scannedRef.current = false;

    setResult("");
    setError("");
    setManualUrl("");
    setStatus("idle");
  }

  function handleManualSubmit() {
    const url = validateUrl(manualUrl);

    if (!url) {
      setError("Введи коректне посилання.");
      setStatus("error");
      return;
    }

    setResult(url);
    setError("");
    setStatus("success");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(result);
    } catch {
      setError("Не вдалося скопіювати посилання.");
    }
  }

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;

      if (scanner?.isScanning) {
        void scanner.stop().catch(console.error);
      }
    };
  }, []);

  return (
    <main className="scanner-page">
      <div className="scanner-container">
        <header className="scanner-header">
          <span className="scanner-label">RECEIPT SCANNER</span>
          <h1>QR Scanner</h1>
          <p>
            Відскануй QR-код на чеку, щоб отримати посилання на нього.
          </p>
        </header>

        <section className="scanner-card">
          {status !== "success" && (
            <>
              <div className="camera-container">
                <div id="qr-reader" />

                {status === "idle" && (
                  <div className="camera-placeholder">
                    <div className="camera-icon">▦</div>
                    <p>Камера ще не запущена</p>
                  </div>
                )}
              </div>

              <div className="scanner-info">
                {status === "scanning" && (
                  <p className="status-text">
                    Наведи камеру на QR-код чека
                  </p>
                )}

                {status === "idle" && (
                  <p className="status-text">
                    Натисни кнопку нижче, щоб почати сканування
                  </p>
                )}

                {status === "error" && (
                  <p className="error-text">{error}</p>
                )}
              </div>

              <button
                className="primary-button"
                onClick={startScanner}
                disabled={status === "scanning"}
              >
                {status === "scanning"
                  ? "Сканування..."
                  : "Запустити сканер"}
              </button>
            </>
          )}

          {status === "success" && (
            <div className="result-container">
              <div className="success-icon">✓</div>

              <h2>QR-код успішно зчитано!</h2>
              <p>Знайдено посилання:</p>

              <div className="result-url">{result}</div>

              <button
                className="primary-button"
                onClick={copyLink}
              >
                Копіювати посилання
              </button>

              <a
                className="secondary-button"
                href={result}
                target="_blank"
                rel="noopener noreferrer"
              >
                Відкрити посилання ↗
              </a>

              <button
                className="text-button"
                onClick={resetScanner}
              >
                Сканувати ще раз
              </button>
            </div>
          )}
        </section>

        {status !== "success" && (
          <section className="manual-section">
            <div className="separator">
              <span>АБО</span>
            </div>

            <h3>Вставити посилання вручну</h3>

            <div className="manual-input-group">
              <input
                type="url"
                placeholder="https://..."
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
              />

              <button onClick={handleManualSubmit}>
                →
              </button>
            </div>

            {status === "error" && (
              <p className="error-text">{error}</p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
