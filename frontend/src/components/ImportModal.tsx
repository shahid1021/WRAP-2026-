import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Upload,
  Download,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  FileJson,
  Zap,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { WrappedData } from '../types';
import { validateWrappedJsonText } from '../utils/validateWrappedJson';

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
  const [showManual, setShowManual] = useState(false);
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
            className="w-full max-w-xl glass-panel rounded-3xl p-6 md:p-8 text-white max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <div className="text-[11px] uppercase tracking-[0.26em] text-[#00E5FF] font-semibold">
                  Auto-Scan Your PC
                </div>
                <h2 className="font-display text-2xl font-bold mt-1">
                  Create Your Own Wrapped
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Primary Auto-Scanner Card */}
            <div className="rounded-2xl border border-[#00E5FF]/30 bg-gradient-to-br from-[#0078FF]/18 via-[#08090D]/40 to-[#8B5CF6]/15 p-5">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#0078FF]/25 border border-[#00E5FF]/40 flex items-center justify-center shrink-0">
                  <Zap size={21} className="text-[#00E5FF]" />
                </div>
                <div>
                  <div className="font-display font-bold text-base">
                    One-Click Automatic Scanner
                  </div>
                  <p className="text-xs text-white/65 mt-1 leading-relaxed">
                    Run <code className="text-[#00E5FF]">WindowsWrapped-Scanner.exe</code> once — it scans
                    your Windows 11 laptop and <strong className="text-white">automatically opens your
                    Wrapped right in your browser</strong>. No JSON file to upload.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <a
                  href={SCANNER_RELEASE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white text-[#08090D] hover:bg-[#00E5FF] text-sm font-display font-bold transition min-w-[210px]"
                >
                  <Download size={16} /> Download Auto-Scanner (.exe)
                </a>
                <button
                  onClick={() => {
                    onClose();
                    onExploreDemo();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium transition"
                >
                  Explore Demo
                </button>
              </div>

              <div className="mt-4 text-[11px] text-white/55 space-y-1">
                <div>1. Download &amp; double-click <code className="text-white/80">WindowsWrapped-Scanner.exe</code> (no Python needed).</div>
                <div>2. It reads your usage locally (~10s) and opens your Wrapped automatically.</div>
                <div className="text-white/40 pt-1">
                  Why a tiny exe? Browsers block websites from reading Windows Registry &amp; power logs directly for your security.
                </div>
              </div>
            </div>

            {/* Collapsible manual JSON fallback */}
            <div className="mt-4">
              <button
                onClick={() => setShowManual((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 text-xs text-white/65 transition"
              >
                <span>Already have a windows-wrapped-2026.json file?</span>
                {showManual ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {showManual && (
                <div className="mt-3">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    onClick={() => inputRef.current?.click()}
                    className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
                      dragging
                        ? 'border-[#00E5FF] bg-[#00E5FF]/10'
                        : 'border-white/20 bg-white/[0.03] hover:border-white/40'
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
                        <CheckCircle2 size={28} className="mb-1.5" />
                        <p className="font-display font-semibold text-sm">Validated {successName}</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        {dragging ? (
                          <FileJson size={22} className="text-[#00E5FF] mb-2" />
                        ) : (
                          <Upload size={20} className="text-[#00E5FF] mb-2" />
                        )}
                        <p className="text-xs font-medium">
                          Drop <span className="text-[#00E5FF]">windows-wrapped-2026.json</span> here or click
                        </p>
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="mt-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/35 p-3 flex items-start gap-2 text-xs text-white/90">
                      <AlertCircle size={14} className="text-[#FF4D6D] shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-[11px] text-white/45">
              <ShieldCheck size={13} className="text-[#00E5FF] shrink-0" />
              <span>
                100% private. Your data stays in your browser&apos;s URL hash &amp; memory — never uploaded to any server.
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
