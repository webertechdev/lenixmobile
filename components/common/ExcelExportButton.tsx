"use client";

import { Download, Loader2 } from "lucide-react";
import * as XLSX from "xlsx";
import { useState } from "react";

type ExcelExportButtonProps = {
  data?: Record<string, unknown>[];
  endpoint?: string;
  filename: string;
  sheetName?: string;
  label?: string;
};

export function ExcelExportButton({
  data,
  endpoint,
  filename,
  sheetName = "Sheet1",
  label = "Export Excel",
}: ExcelExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (endpoint) {
      try {
        setIsExporting(true);
        const query = window.location.search;
        const response = await fetch(`${endpoint}${query}`, { method: "GET" });

        if (!response.ok) {
          throw new Error("Failed to export the current repair list.");
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${filename}.xlsx`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } catch (error) {
        console.error("Export failed:", error);
      } finally {
        setIsExporting(false);
      }
      return;
    }

    if (!data?.length) return;

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, `${filename}.xlsx`);
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting || (!endpoint && !data?.length)}
      className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
    >
      {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      {isExporting ? "Exporting..." : label}
    </button>
  );
}
