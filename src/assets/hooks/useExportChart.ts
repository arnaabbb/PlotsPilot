import { toPng, toBlob } from "html-to-image";
import jsPDF from "jspdf";

export const useExportChart = (containerId: string, isDark: boolean) => {
  const filterIgnoredNodes = (node: HTMLElement) => {
    if (node?.classList?.contains("react-resizable-handle")) return false;
    if (node?.getAttribute?.("data-export-ignore") === "true") return false;
    if (node?.closest?.('[data-export-ignore="true"]')) return false;
    return true;
  };

  const getExportOptions = (node: HTMLElement) => ({
    backgroundColor: isDark ? "#020617" : "#f8fafc",
    cacheBust: true,
    pixelRatio: 1.5, // Crisp resolution without memory bloat
    width: node.scrollWidth,
    height: node.scrollHeight,
    style: {
      transform: "none",
      margin: "0",
    },
    filter: filterIgnoredNodes,
  });

  const exportAsPNG = async (fileName = "plotpilot_dashboard.png") => {
    const node = document.getElementById(containerId);
    if (!node) return;

    try {
      const dataUrl = await toPng(node, getExportOptions(node));
      const link = document.createElement("a");
      link.download = fileName;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to export PNG:", err);
    }
  };

  const exportAsPDF = async (fileName = "plotpilot_report.pdf") => {
    const container = document.getElementById(containerId);
    if (!container) return;

    try {
      // 1. Single snapshot capture for the entire PDF export process
      const fullCanvasDataUrl = await toPng(container, getExportOptions(container));
      
      const img = new Image();
      img.src = fullCanvasDataUrl;
      await new Promise((resolve) => (img.onload = resolve));

      const cards = Array.from(
        container.querySelectorAll<HTMLElement>(".react-grid-item")
      );

      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "pt",
        format: "a4",
      });

      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();
      const margin = 24;
      const contentWidth = pdfPageWidth - margin * 2;
      const contentHeight = pdfPageHeight - margin * 2;

      // Fast single-page fallback for studio mode
      if (cards.length === 0) {
        pdf.addImage(fullCanvasDataUrl, "PNG", margin, margin, contentWidth, contentHeight, undefined, "FAST");
        pdf.save(fileName);
        return;
      }

      // Group cards by vertical position
      const containerRect = container.getBoundingClientRect();
      const rowsMap: { [key: number]: HTMLElement[] } = {};

      cards.forEach((card) => {
        const topOffset = Math.round(card.getBoundingClientRect().top - containerRect.top);
        const rowKey = Object.keys(rowsMap).find(
          (k) => Math.abs(Number(k) - topOffset) < 40
        );
        if (rowKey) {
          rowsMap[Number(rowKey)].push(card);
        } else {
          rowsMap[topOffset] = [card];
        }
      });

      const sortedRowTops = Object.keys(rowsMap)
        .map(Number)
        .sort((a, b) => a - b);

      const scale = img.width / container.scrollWidth;
      const ROWS_PER_PAGE = 2;

      // 2. Fast in-memory slicing
      for (let i = 0; i < sortedRowTops.length; i += ROWS_PER_PAGE) {
        if (i > 0) pdf.addPage();

        const currentRows = sortedRowTops.slice(i, i + ROWS_PER_PAGE);
        const pageCards = currentRows.flatMap((r) => rowsMap[r]);

        const minTop = Math.min(...pageCards.map((c) => c.getBoundingClientRect().top));
        const maxBottom = Math.max(...pageCards.map((c) => c.getBoundingClientRect().bottom));

        const sliceTop = (minTop - containerRect.top) * scale;
        const sliceHeight = (maxBottom - minTop) * scale;

        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = img.width;
        sliceCanvas.height = sliceHeight;
        const ctx = sliceCanvas.getContext("2d");

        if (ctx) {
          ctx.drawImage(
            img,
            0,
            sliceTop,
            img.width,
            sliceHeight,
            0,
            0,
            img.width,
            sliceHeight
          );

          const pageSliceUrl = sliceCanvas.toDataURL("image/png");
          const renderHeight = (sliceHeight / scale) * (contentWidth / container.scrollWidth);

          pdf.addImage(
            pageSliceUrl,
            "PNG",
            margin,
            margin,
            contentWidth,
            Math.min(renderHeight, contentHeight),
            undefined,
            "FAST"
          );
        }
      }

      pdf.save(fileName);
    } catch (err) {
      console.error("Failed to export PDF:", err);
    }
  };

  const copyToClipboard = async (): Promise<boolean> => {
    const node = document.getElementById(containerId);
    if (!node) return false;

    try {
      const blob = await toBlob(node, getExportOptions(node));
      if (!blob) return false;

      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      return true;
    } catch (err) {
      console.error("Failed to copy image:", err);
      return false;
    }
  };

  return { exportAsPNG, exportAsPDF, copyToClipboard };
};