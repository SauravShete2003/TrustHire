import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Info,
  Loader2,
  Presentation,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  MAX_DOCUMENT_BYTES,
  SUPPORTED_DOCUMENT_TYPES,
} from '../types';
import type { DocumentAnalysisResult, DocumentRiskLevel } from '../types';
import { analyzeDocumentWithAi } from '../utils/api';

interface SelectedFile {
  name: string;
  mimeType: string;
  label: string;
  sizeBytes: number;
  dataBase64: string;
}

const ACCEPT_ATTR = SUPPORTED_DOCUMENT_TYPES.map((t) => `${t.ext},${t.mimeType}`).join(',');

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function resolveDocumentSpec(file: File) {
  const lowerName = file.name.toLowerCase();
  return (
    SUPPORTED_DOCUMENT_TYPES.find((t) => t.mimeType === file.type) ??
    SUPPORTED_DOCUMENT_TYPES.find((t) => lowerName.endsWith(t.ext)) ??
    null
  );
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      if (commaIndex === -1) {
        reject(new Error('Could not read file contents.'));
        return;
      }
      resolve(result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function getRiskStyle(level: DocumentRiskLevel) {
  if (level === 'High Risk') {
    return {
      badge:
        'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900',
      Icon: ShieldAlert,
    };
  }
  if (level === 'Needs Review') {
    return {
      badge:
        'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
      Icon: AlertTriangle,
    };
  }
  return {
    badge:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
    Icon: ShieldCheck,
  };
}

function getFileIcon(label: string) {
  if (label === 'Excel') return FileSpreadsheet;
  if (label === 'PowerPoint') return Presentation;
  return FileText;
}

const SAMPLE_QUESTIONS = [
  'Are there any upfront fees, bonds, or clawback clauses?',
  'Summarize my exact CTC, fixed pay, and notice period.',
  'Does anything look unusual compared to a standard Indian offer letter?',
];

export function DocumentAnalyzer() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);
  const [question, setQuestion] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DocumentAnalysisResult | null>(null);

  const handleFilePicked = async (file: File | undefined | null) => {
    if (!file) return;
    setFileError(null);
    setApiError(null);

    const spec = resolveDocumentSpec(file);
    if (!spec) {
      setFileError(
        'Unsupported format. Upload a PDF (.pdf), Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) file.'
      );
      return;
    }

    if (file.size === 0) {
      setFileError('This file appears to be empty. Please choose another document.');
      return;
    }

    if (file.size > MAX_DOCUMENT_BYTES) {
      setFileError('File exceeds the 10 MB limit. Please upload a smaller document.');
      return;
    }

    try {
      const dataBase64 = await readFileAsBase64(file);
      setSelectedFile({
        name: file.name,
        mimeType: spec.mimeType,
        label: spec.label,
        sizeBytes: file.size,
        dataBase64,
      });
      setResult(null);
    } catch {
      setFileError('Could not read this file. Please try selecting it again.');
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setResult(null);
    setApiError(null);
    setFileError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleAnalyze = async (overrideQuestion?: string) => {
    if (!selectedFile) {
      setFileError('Upload a PDF, Word, Excel, or PowerPoint file first.');
      return;
    }
    const q = (overrideQuestion ?? question).trim();
    if (overrideQuestion !== undefined) {
      setQuestion(overrideQuestion);
    }

    setFileError(null);
    setApiError(null);
    setLoading(true);

    try {
      const analysis = await analyzeDocumentWithAi({
        fileName: selectedFile.name,
        mimeType: selectedFile.mimeType,
        dataBase64: selectedFile.dataBase64,
        question: q,
      });
      setResult(analysis);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not analyze this document. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const FileIcon = selectedFile ? getFileIcon(selectedFile.label) : FileText;

  return (
    <div className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1
          className="text-3xl font-bold tracking-[-0.015em] text-slate-900 dark:text-slate-50"
          style={{ textWrap: 'balance' }}
        >
          Analyze offer letters & job documents
        </h1>
        <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
          Upload a PDF, Word, Excel, or PowerPoint file to summarize key terms, extract structured details like CTC and notice period, and ask questions grounded in the file.
        </p>
      </div>

      {/* Upload + Question form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAnalyze();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="space-y-5">
          {/* Hidden native file input */}
          <input
            ref={inputRef}
            id="doc-upload-input"
            type="file"
            accept={ACCEPT_ATTR}
            onChange={(e) => handleFilePicked(e.target.files?.[0])}
            className="sr-only"
          />

          {!selectedFile ? (
            <label
              htmlFor="doc-upload-input"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilePicked(e.dataTransfer.files?.[0]);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors ${
                isDragging
                  ? 'border-teal-600 bg-teal-50/70 dark:border-teal-400 dark:bg-teal-950/40'
                  : 'border-slate-300 bg-slate-50/60 hover:border-teal-600 hover:bg-teal-50/30 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-teal-500 dark:hover:bg-teal-950/20'
              }`}
            >
              <Upload
                className="h-8 w-8 text-teal-700 dark:text-teal-400"
                aria-hidden="true"
              />
              <span className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                Choose a file or drag and drop it here
              </span>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                PDF (.pdf) · Word (.docx) · Excel (.xlsx) · PowerPoint (.pptx) · Max 10 MB
              </span>
            </label>
          ) : (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-700 dark:bg-slate-950/70">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                  <FileIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedFile.label} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatBytes(selectedFile.sizeBytes)}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveFile}
                aria-label={`Remove ${selectedFile.name}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {fileError && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-sm font-medium text-red-700 dark:text-red-400"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{fileError}</span>
            </p>
          )}

          <div>
            <label
              htmlFor="doc-question"
              className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Ask a question about this file{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="doc-question"
              rows={2}
              maxLength={800}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Are there any hidden fees, bond clauses, or suspicious email details in this offer letter?"
              className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {SAMPLE_QUESTIONS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setQuestion(sample)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:border-teal-800 dark:hover:bg-teal-950/60 dark:hover:text-teal-300"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={loading || !selectedFile}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing file…</span>
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Analyze document</span>
                </>
              )}
            </button>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Files are sent only for analysis and are never stored on a server.
            </p>
          </div>
        </div>
      </form>

      {/* Error banner */}
      {apiError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/80 dark:bg-red-950/40"
        >
          <div className="flex items-start gap-2.5 text-sm text-red-900 dark:text-red-200">
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            <p>{apiError}</p>
          </div>
          <button
            type="button"
            onClick={() => handleAnalyze()}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-800 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div
          aria-live="polite"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
        >
          <Loader2
            className="mx-auto h-7 w-7 animate-spin text-teal-700 dark:text-teal-400"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Reading document and extracting structured details…
          </p>
        </div>
      )}

      {/* Analysis result */}
      {result && !loading && (
        <section
          aria-label="Document analysis report"
          className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Header summary */}
          <div className="border-b border-slate-200 p-6 dark:border-slate-800">
            {(() => {
              const risk = getRiskStyle(result.riskLevel);
              const RiskIcon = risk.Icon;
              return (
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-sm font-semibold ${risk.badge}`}
                  >
                    <RiskIcon className="h-4 w-4" aria-hidden="true" />
                    {result.riskLevel}
                  </span>
                  {selectedFile && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedFile.name} · {selectedFile.label}
                    </span>
                  )}
                </div>
              );
            })()}
            <h2 className="mt-3 text-lg font-semibold text-slate-900 dark:text-slate-50">
              Summary
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {result.summary}
            </p>
          </div>

          {/* Grounded answer if the user asked a question */}
          {result.answer && (
            <div className="border-b border-slate-200 bg-teal-50/50 p-6 dark:border-slate-800 dark:bg-teal-950/25">
              <h3 className="text-sm font-semibold text-teal-900 dark:text-teal-200">
                Answer to your question
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {result.answer}
              </p>
            </div>
          )}

          {/* Structured extracted data */}
          {result.structuredData.length > 0 && (
            <div className="border-b border-slate-200 p-6 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Extracted details
              </h3>
              <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {result.structuredData.map((field, idx) => (
                  <div
                    key={`${field.label}-${idx}`}
                    className="border-b border-slate-100 pb-2.5 last:border-b-0 dark:border-slate-800/80"
                  >
                    <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {field.label}
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Key points + Red flags */}
          <div className="grid divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-slate-800">
            <div className="p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Key points
              </h3>
              {result.keyPoints.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  No additional bullet takeaways extracted.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {result.keyPoints.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Warning signs found
              </h3>
              {result.redFlags.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  No obvious scam or fee red flags stood out in this document.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {result.redFlags.map((item, idx) => (
                    <li key={idx} className="text-sm">
                      <p className="font-semibold text-red-800 dark:text-red-300">
                        {item.flag}
                      </p>
                      <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.why}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-b-xl border-t border-slate-200 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>
                This summary is an estimate grounded in the uploaded file. It is not legal advice — always verify offers with the company directly.
              </span>
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
