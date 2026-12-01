import React, { useState, useRef } from "react";
import {
  Upload,
  FileSpreadsheet,
  Link,
  ClipboardPaste,
  Sparkles,
  ArrowRight,
} from "lucide-react";

interface Props {
  onFileSelected: (file: File) => void;
  onRawTextSubmitted?: (text: string) => void;
  onRemoteURLSubmitted?: (url: string) => void;
  onTrySample: (key: "saas" | "titanic" | "crypto" | "hr") => void;
  isDark?: boolean;
}

export const Dropzone: React.FC<Props> = ({
  onFileSelected,
  onRawTextSubmitted,
  onRemoteURLSubmitted,
  isDark = true,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [activeTab, setActiveTab] = useState<"file" | "paste" | "url">("file");
  const [pastedText, setPastedText] = useState("");
  const [remoteUrl, setRemoteUrl] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (
      file &&
      (file.name.endsWith(".csv") ||
        file.name.endsWith(".tsv") ||
        file.name.endsWith(".txt"))
    ) {
      onFileSelected(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pastedText.trim() && onRawTextSubmitted) {
      onRawTextSubmitted(pastedText);
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (remoteUrl.trim() && onRemoteURLSubmitted) {
      onRemoteURLSubmitted(remoteUrl);
    }
  };

  const cardBg = isDark
    ? "bg-slate-900/90 border-slate-800 text-slate-100 shadow-2xl"
    : "bg-white border-slate-200 text-slate-900 shadow-xl";

  const tabBarStyle = isDark
    ? "border-slate-800 bg-slate-950/40"
    : "border-slate-200 bg-slate-100/80";

  const inactiveTabStyle = isDark
    ? "text-slate-400 hover:text-white hover:bg-slate-800/60"
    : "text-slate-600 hover:text-slate-900 hover:bg-white/80";

  const dropzoneIdleStyle = isDark
    ? "border-slate-700/80 hover:border-blue-500/60 bg-slate-950/20"
    : "border-slate-300 hover:border-blue-500/70 bg-slate-50/80";

  const inputFieldStyle = isDark
    ? "border-slate-700 bg-slate-950/60 text-white placeholder-slate-500"
    : "border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400";

  const mutedTextStyle = isDark ? "text-slate-400" : "text-slate-500";

  const uploadTabs = [
    { id: "file" as const, label: "Upload File", icon: FileSpreadsheet },
    { id: "paste" as const, label: "Paste Text / TSV", icon: ClipboardPaste },
    { id: "url" as const, label: "Fetch from URL", icon: Link },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto py-12">
      {/* Hero Title */}
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold tracking-wide ${
            isDark
              ? "border-blue-500/30 bg-blue-500/10 text-blue-400"
              : "border-blue-500/30 bg-blue-50 text-blue-600"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Next-Gen In-Browser Data Studio</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
          Turn Raw CSVs into Interactive{" "}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500">
            BI Dashboards
          </span>
        </h1>
      </div>

      {/* Main Enlarged Ingestion Box with Generous Top Margin Spacing */}
      <div className={`mt-16 sm:mt-20 rounded-3xl border overflow-hidden transition-all ${cardBg}`}>
        {/* Upload Mode Navigation */}
        <div className={`flex border-b p-2.5 gap-2 ${tabBarStyle}`}>
          {uploadTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === id
                  ? "bg-blue-600 text-white shadow-md"
                  : inactiveTabStyle
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {/* Tab 1: File Dropzone */}
        {activeTab === "file" && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`p-16 sm:p-20 text-center cursor-pointer transition-all border-2 border-dashed m-5 rounded-2xl flex flex-col items-center justify-center gap-4 ${
              isDragOver
                ? "border-blue-500 bg-blue-500/10"
                : dropzoneIdleStyle
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <div
              className={`p-5 rounded-2xl border shadow-inner ${
                isDark
                  ? "bg-blue-600/10 border-blue-500/20 text-blue-400"
                  : "bg-blue-50 border-blue-200 text-blue-600"
              }`}
            >
              <Upload className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <p className="text-base sm:text-lg font-bold">
                Drop your CSV / TSV file here, or{" "}
                <span className="text-blue-600 dark:text-blue-400 underline underline-offset-2">
                  browse computer
                </span>
              </p>
              <p className={`text-xs sm:text-sm ${mutedTextStyle}`}>
                Supports Comma, Semicolon, and Tab-separated datasets up to 100,000+ rows
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Paste Raw CSV / TSV Text */}
        {activeTab === "paste" && (
          <form onSubmit={handlePasteSubmit} className="p-8 space-y-5">
            <textarea
              rows={8}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste raw CSV, TSV, or spreadsheet table copy here (e.g. Header1,Header2&#10;ValueA,100&#10;ValueB,200)..."
              className={`w-full text-xs font-mono p-4 rounded-2xl border outline-hidden focus:border-blue-500 ${inputFieldStyle}`}
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!pastedText.trim()}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition disabled:opacity-40 cursor-pointer shadow-md"
              >
                Parse &amp; Visualize <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Import via Remote URL */}
        {activeTab === "url" && (
          <form onSubmit={handleUrlSubmit} className="p-8 space-y-5">
            <div className="space-y-2">
              <label className={`text-xs font-bold uppercase ${mutedTextStyle}`}>
                Direct CSV Endpoint / Public Google Sheet Link
              </label>
              <input
                type="url"
                value={remoteUrl}
                onChange={(e) => setRemoteUrl(e.target.value)}
                placeholder="https://example.com/data/sample_dataset.csv"
                className={`w-full text-xs p-4 rounded-xl border outline-hidden focus:border-blue-500 font-mono ${inputFieldStyle}`}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!remoteUrl.trim()}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition disabled:opacity-40 cursor-pointer shadow-md"
              >
                Fetch &amp; Ingest Dataset <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};