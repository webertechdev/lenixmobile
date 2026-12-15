"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QrCode } from "lucide-react";

interface QRScannerProps {
  onScan: (decodedText: string) => void;
}

export function QRScanner({ onScan }: QRScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const scannerRef = useRef<any>(null);
  const onScanRef = useRef(onScan);
  const readerId = `qr-reader-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  onScanRef.current = onScan;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const startScanner = async () => {
      try {
        const container = document.getElementById(readerId);
        if (!container) return;
        const { Html5QrcodeScanner } = await import("html5-qrcode");
        if (cancelled || scannerRef.current) return;
        const scanner = new Html5QrcodeScanner(readerId, { fps: 10, qrbox: { width: 250, height: 250 } }, false);
        scannerRef.current = scanner;
        scanner.render(
          async (decodedText: string) => {
            onScanRef.current(decodedText);
            try { await scanner.clear(); } catch { /* scanner may already be closed */ }
            scannerRef.current = null;
            setIsOpen(false);
          },
          () => {
            // Scanner frame errors are expected while searching for a code.
          },
        );
      } catch (error) {
        console.error("Unable to start QR scanner", error);
        setIsOpen(false);
      }
    };

    startScanner();
    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) scanner.clear().catch(() => undefined);
    };
  }, [isOpen, readerId]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" type="button" aria-label="Scan IMEI QR code" title="Scan IMEI QR code">
          <QrCode className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader><DialogTitle>Scan IMEI Barcode/QR</DialogTitle></DialogHeader>
        <div id={readerId} className="min-h-24 w-full" />
      </DialogContent>
    </Dialog>
  );
}
