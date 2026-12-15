"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QrCode, Upload } from "lucide-react";

interface QRScannerProps {
  onScan: (decodedText: string) => void;
}

interface CameraDevice {
  id: string;
  label: string;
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
      if (cancelled || !decodedText.trim()) return;
      onScanRef.current(decodedText.trim());
      await stopScanner();
      if (!cancelled) setIsOpen(false);
    };

    const startScanner = async () => {
      setIsStarting(true);
      setStatus("Starting camera…");
      try {
        const reader = await waitForReader();
        if (!reader || cancelled) return;

        const { Html5Qrcode } = await import("html5-qrcode");
        scanner = new Html5Qrcode(readerId);
        scannerRef.current = scanner;

        let availableCameras: CameraDevice[] = [];
        try {
          availableCameras = (await Html5Qrcode.getCameras()).map((camera: any) => ({
            id: camera.id,
            label: camera.label || `Camera ${availableCameras.length + 1}`,
          }));
        } catch {
          // Starting with facingMode below can still work when camera labels are unavailable.
        }

        if (cancelled) return;
        setCameras(availableCameras);
        const cameraId = selectedCamera || availableCameras[0]?.id || { facingMode: "environment" };
        const config = {
          fps: 10,
          qrbox: { width: 250, height: 180 },
          aspectRatio: 1.777778,
          disableFlip: false,
        };

        await scanner.start(cameraId, config, handleSuccess, () => undefined);
        if (!cancelled) setStatus("Camera ready. Point it at the IMEI QR code or barcode.");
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

  const handleFileScan = async (file: File | undefined) => {
    if (!file) return;
    setIsStarting(true);
    setStatus("Reading the selected image…");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const fileScanner = new Html5Qrcode(readerId);
      const decodedText = await fileScanner.scanFile(file, true);
      onScanRef.current(decodedText.trim());
      setIsOpen(false);
    } catch (error: any) {
      setStatus(error?.message || "No QR code or barcode was found in that image.");
    } finally {
      setIsStarting(false);
    }
  };

  const handleCameraChange = (cameraId: string) => {
    setSelectedCamera(cameraId);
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
          setStatus("Starting camera…");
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
          {cameras.length > 1 && (
            <label className="block space-y-1 text-sm">
              <span>Camera</span>
              <select
                className="h-10 w-full rounded-md border bg-background px-3"
                value={selectedCamera || cameras[0].id}
                onChange={(event) => handleCameraChange(event.target.value)}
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
