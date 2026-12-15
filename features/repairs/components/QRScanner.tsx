"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, QrCode, Upload } from "lucide-react";

interface QRScannerProps {
  onScan: (decodedText: string) => void;
}

interface CameraDevice {
  id: string;
  label: string;
}

function isValidImei(value: string): boolean {
  if (!/^\d{15}$/.test(value) || /^([0-9])\1+$/.test(value)) return false;
  let sum = 0;
  for (let index = 0; index < value.length; index += 1) {
    let digit = Number(value[index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

function extractImei(decodedText: string): string | null {
  const digits = decodedText.replace(/\D/g, "");
  for (let index = 0; index <= digits.length - 15; index += 1) {
    const candidate = digits.slice(index, index + 15);
    if (isValidImei(candidate)) return candidate;
  }
  return null;
}

export function QRScanner({ onScan }: QRScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [status, setStatus] = useState("Allow camera access, then point it at the IMEI QR code or barcode.");
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCamera, setSelectedCamera] = useState("");
  const scannerRef = useRef<any>(null);
  const onScanRef = useRef(onScan);
  const readerId = `qr-reader-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  onScanRef.current = onScan;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    let scanner: any = null;

    const waitForReader = async () => {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const element = document.getElementById(readerId);
        if (element) return element;
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
      return null;
    };

    const stopScanner = async () => {
      if (!scanner) return;
      try {
        if (scanner.isScanning) await scanner.stop();
      } catch {
        // The camera may already have stopped when the dialog was closed.
      }
      try {
        scanner.clear();
      } catch {
        // The reader may already have been removed from the dialog portal.
      }
      if (scannerRef.current === scanner) scannerRef.current = null;
    };

    const handleSuccess = async (decodedText: string) => {
      const imei = extractImei(decodedText);
      if (!imei) {
        if (!cancelled) setStatus("A code was detected, but it was not a valid 15-digit IMEI. Keep the full barcode inside the frame.");
        return;
      }
      if (cancelled) return;
      onScanRef.current(imei);
      await stopScanner();
      if (!cancelled) setIsOpen(false);
    };

    const startScanner = async () => {
      setIsStarting(true);
      setStatus("Starting camera and IMEI barcode reader…");
      try {
        const reader = await waitForReader();
        if (!reader || cancelled) return;

        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        const formats = [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.CODE_93,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.DATA_MATRIX,
        ];
        scanner = new Html5Qrcode(readerId, { verbose: false, formatsToSupport: formats });
        scannerRef.current = scanner;

        let availableCameras: CameraDevice[] = [];
        try {
          availableCameras = (await Html5Qrcode.getCameras()).map((camera: any, index: number) => ({
            id: camera.id,
            label: camera.label || `Camera ${index + 1}`,
          }));
        } catch {
          // Starting with facingMode below can still work when camera labels are unavailable.
        }

        if (cancelled) return;
        setCameras(availableCameras);
        const cameraId = selectedCamera || availableCameras[0]?.id || { facingMode: "environment" };
        const config = {
          fps: 10,
          qrbox: { width: 300, height: 160 },
          aspectRatio: 1.777778,
          disableFlip: false,
        };

        await scanner.start(cameraId, config, handleSuccess, () => undefined);
        try {
          await scanner.applyVideoConstraints({
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            advanced: [{ focusMode: "continuous" }],
          } as unknown as MediaTrackConstraints);
        } catch {
          // Some browsers do not expose focus controls; scanning still continues.
        }
        if (!cancelled) setStatus("Camera ready. Keep the complete IMEI barcode inside the frame.");
      } catch (error: any) {
        console.error("Unable to start QR scanner", error);
        if (!cancelled) {
          setStatus(error?.message || "Camera could not start. Check browser camera permission or use an image below.");
        }
      } finally {
        if (!cancelled) setIsStarting(false);
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      void stopScanner();
    };
  }, [isOpen, readerId, selectedCamera]);

  const decodeImageFile = async (file: File) => {
    setIsStarting(true);
    setStatus("Reading the captured IMEI barcode…");
    let fileScanner: any = null;
    try {
      const activeScanner = scannerRef.current;
      if (activeScanner?.isScanning) {
        await activeScanner.stop();
        activeScanner.clear();
        scannerRef.current = null;
      }
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      fileScanner = new Html5Qrcode(readerId, {
        verbose: false,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.CODE_93,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.DATA_MATRIX,
        ],
      });
      const decodedText = await fileScanner.scanFile(file, true);
      const imei = extractImei(decodedText);
      if (!imei) throw new Error("A code was found, but it is not a valid 15-digit IMEI. Use a clearer, closer image.");
      onScanRef.current(imei);
      setIsOpen(false);
    } catch (error: any) {
      setStatus(error?.message || "No valid 15-digit IMEI barcode was found in that image.");
    } finally {
      try { fileScanner?.clear(); } catch { /* image scanner is already closed */ }
      setIsStarting(false);
    }
  };

  const handleFileScan = async (file: File | undefined) => {
    if (file) await decodeImageFile(file);
  };

  const handleCapture = async () => {
    if (isStarting) return;
    const reader = document.getElementById(readerId);
    const video = reader?.querySelector("video") as HTMLVideoElement | null;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) {
      setStatus("Camera is not ready yet. Wait for the preview, then try Capture & Read again.");
      return;
    }

    setStatus("Capturing the current camera frame…");
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setStatus("Could not capture the camera frame. Please use Scan an image instead.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
    if (!blob) {
      setStatus("Could not capture the camera frame. Please try again.");
      return;
    }
    await decodeImageFile(new File([blob], "imei-camera-capture.jpg", { type: "image/jpeg" }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Button
        variant="outline"
        size="icon"
        type="button"
        aria-label="Scan IMEI QR code"
        title="Scan IMEI QR code"
        onClick={() => {
          setStatus("Starting camera and IMEI barcode reader…");
          setIsOpen(true);
        }}
      >
        <QrCode className="h-4 w-4" />
      </Button>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Scan IMEI QR code or barcode</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div id={readerId} className="min-h-[220px] w-full overflow-hidden rounded-md border bg-black" />
          <p className="text-sm text-muted-foreground">{isStarting ? "Please wait…" : status}</p>
          <Button type="button" className="w-full" disabled={isStarting} onClick={() => void handleCapture()}>
            <Camera className="mr-2 h-4 w-4" />
            Capture &amp; Read IMEI
          </Button>
          {cameras.length > 1 && (
            <label className="block space-y-1 text-sm">
              <span>Camera</span>
              <select
                className="h-10 w-full rounded-md border bg-background px-3"
                value={selectedCamera || cameras[0].id}
                onChange={(event) => setSelectedCamera(event.target.value)}
              >
                {cameras.map((camera) => <option key={camera.id} value={camera.id}>{camera.label}</option>)}
              </select>
            </label>
          )}
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm hover:bg-accent">
            <Upload className="h-4 w-4" />
            Scan an image instead
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={isStarting}
              onChange={(event) => void handleFileScan(event.target.files?.[0])}
            />
          </label>
        </div>
      </DialogContent>
    </Dialog>
  );
}
