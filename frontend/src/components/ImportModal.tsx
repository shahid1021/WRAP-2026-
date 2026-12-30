import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Download, ShieldCheck, AlertCircle, CheckCircle2, FileJson } from 'lucide-react';
import type { WrappedData } from '../types';
import { validateWrappedJsonText } from '../utils/validateWrappedJson';

// GitHub Releases download URL (user uploads the compiled WindowsWrapped-Scanner.exe to latest release)
export const SCANNER_RELEASE_URL =
  'https://github.com/shahid1021/WRAP-2026-/releases/latest/download/WindowsWrapped-Scanner.exe';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (data: WrappedData) => void;
  onExploreDemo: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  open,
  onClose,
  onImported,
  onExploreDemo,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successName, setSuccessName] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setSuccessName(null);
    if (!file.name.toLowerCase().endsWith('.json')) {
      setError('Please select a .json file (windows-wrapped-2026.json).');
      return;
    }
    try {
      const text = await file.text();
      const result = validateWrappedJsonText(text, file.size);
      if (!result.ok || !result.data) {
        setError(result.error || 'Validation failed.');
        return;
      }
      setSuccessName(file.name);
      setTimeout(() => {
        onImported(result.data!);
        setSuccessName(null);
      }, 450);
    } catch {
      setError('Could not read the selected file.');
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#08090D]/85 backdrop-blur-xl flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl glass-panel rounded-3xl p-6 md:p-8 text-white"
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <div className="text-[11px] uppercase tracking-[0.26em] text-[#00E5FF] font-semibold">
                  Generate My Wrapped
                </div>
                <h2 className="font-display text-2xl font-bold mt-1">
                  Import Your Windows Report
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close import modal"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Drag-and-drop zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${
                dragging
                  ? 'border-[#00E5FF] bg-[#00E5FF]/10'
                  : 'border-white/20 bg-white/[0.03] hover:border-white/40 hover:bg-white/[0.05]'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) processFile(f);
                  e.target.value = '';
                }}
              />
              {successName ? (
                <div className="flex flex-col items-center text-[#C6FF00]">
                  <CheckCircle2 size={36} className="mb-2" />
                  <p className="font-display font-semibold">Validated {successName}</p>
                  <p className="text-xs text-white/60 mt-1">Launching your Wrapped...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#0078FF]/20 border border-[#0078FF]/40 flex items-center justify-center mb-3">
                    {dragging ? (
                      <FileJson size={24} className="text-[#00E5FF]" />
                    ) : (
                      <Upload size={22} className="text-[#00E5FF]" />
                    )}
                  </div>
                  <p className="font-display font-semibold text-base">
                    Drop <span className="text-[#00E5FF]">windows-wrapped-2026.json</span> here
                  </p>
                  <p className="text-xs text-white/50 mt-1">or click to browse · max 10 MB</p>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/35 p-3 flex items-start gap-2.5 text-xs text-white/90">
                <AlertCircle size={15} className="text-[#FF4D6D] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Quick steps */}
            <div className="mt-5 rounded-2xl bg-white/[0.03] border border-white/10 p-4 text-xs text-white/65 space-y-1.5">
              <div className="font-semibold text-white/85 mb-1">How to generate your report:</div>
              <div>1. Download <code className="text-[#00E5FF]">WindowsWrapped-Scanner.exe</code> below.</div>
              <div>2. Run it on Windows 11 (no Python required) and save <code className="text-white/90">windows-wrapped-2026.json</code>.</div>
              <div>3. Drop that JSON file above to launch your personalized Wrapped.</div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={SCANNER_RELEASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#0078FF] hover:bg-[#0078FF]/90 text-xs font-semibold transition min-w-[190px]"
              >
                <Download size={14} /> Download Windows Scanner
              </a>
              <button
                onClick={() => {
                  onClose();
                  onExploreDemo();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium transition"
              >
                Explore Demo
              </button>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-[11px] text-white/45">
              <ShieldCheck size={13} className="text-[#00E5FF] shrink-0" />
              <span>
                Processed 100% in your browser. Your JSON report is never uploaded to Vercel, GitHub, or any server.
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
