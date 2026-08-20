import * as htmlToImage from "html-to-image";
import { jsPDF } from "jspdf";

/**
 * Captures target container element as a high-resolution PNG data URL
 */
export const getChartDataUrl = async (elementId: string, isDark: boolean = false): Promise<string | null> => {
  const node = document.getElementById(elementId);
  if (!node) {
    console.error(`Export error: Element #${elementId} not found in DOM.`);
    return null;
  }

  try {
    const dataUrl = await htmlToImage.toPng(node, {
      quality: 0.98,
      pixelRatio: 2,
      backgroundColor: isDark ? "#050811" : "#ffffff",
    });
    return dataUrl;
  } catch (error) {
    console.error("Failed to generate image from DOM:", error);
    return null;
  }
};

/**
 * Copies chart image directly to clipboard
 */
export const copyChartToClipboard = async (elementId: string, isDark: boolean = false): Promise<boolean> => {
  try {
    const dataUrl = await getChartDataUrl(elementId, isDark);
    if (!dataUrl) return false;

    const response = await fetch(dataUrl);
    const blob = await response.blob();

    if (!navigator.clipboard || !navigator.clipboard.write) {
      console.warn("Clipboard API not supported in this browser context.");
      return false;
    }

    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": blob }),
    ]);
    return true;
  } catch (err) {
    console.error("Failed to copy image to clipboard:", err);
    return false;
  }
};

/**
 * Downloads captured chart or dashboard as a PNG file
 */
export const downloadPNG = async (elementId: string, fileName: string = "chart.png", isDark: boolean = false) => {
  try {
    const dataUrl = await getChartDataUrl(elementId, isDark);
    if (!dataUrl) return;

    const link = document.createElement("a");
    link.download = fileName.endsWith(".png") ? fileName : `${fileName}.png`;
    link.href = dataUrl;
    link.click();
  } catch (err) {
    console.error("PNG Download failed:", err);
  }
};

/**
 * Generates a True Single-Page PDF Report (No split charts, No multi-page slicing)
 */
export const downloadPDF = async (
  elementId: string,
  title: string = "PlotsPilot_Report",
  isDark: boolean = false
) => {
  const container = document.getElementById(elementId);
  if (!container) {
    console.error(`Export error: Element #${elementId} not found in DOM.`);
    return;
  }

  // 1. Temporarily hide UI buttons and drag handles
  const buttonsToHide = container.querySelectorAll<HTMLElement>("[data-export-ignore='true']");
  buttonsToHide.forEach((el) => (el.style.visibility = "hidden"));

  try {
    // 2. Capture the full dashboard canvas at 2x resolution
    const dataUrl = await htmlToImage.toPng(container, {
      quality: 0.98,
      pixelRatio: 2,
      backgroundColor: isDark ? "#050811" : "#ffffff",
    });

    if (!dataUrl) return;

    const img = new Image();
    img.src = dataUrl;
    await new Promise((resolve) => {
      img.onload = resolve;
    });

    // 3. Create a Single-Page PDF sized exactly to the canvas aspect ratio
    // This eliminates page-split loops completely
    const pdf = new jsPDF({
      orientation: img.width >= img.height ? "landscape" : "portrait",
      unit: "pt",
      format: [img.width, img.height],
    });

    // 4. Fill background and render the entire canvas as a single unified page
    pdf.setFillColor(isDark ? 5 : 255, isDark ? 8 : 255, isDark ? 17 : 255);
    pdf.rect(0, 0, img.width, img.height, "F");
    pdf.addImage(dataUrl, "PNG", 0, 0, img.width, img.height, undefined, "FAST");

    pdf.save(`${title.replace(/[^a-z0-9]/gi, "_")}.pdf`);
  } catch (err) {
    console.error("PDF Export failed:", err);
  } finally {
    // 5. Restore hidden UI elements
    buttonsToHide.forEach((el) => (el.style.visibility = "visible"));
  }
};