import React, { useEffect, useMemo, useState } from "react";
import {
  INVITATION,
  PREFIXES,
  type Prefix,
  SINHALA_ADDRESS,
  type SinhalaAddressKey,
  DEFAULT_ADDRESS_FOR_PREFIX,
  type MessageLanguage,
  buildDisplayName,
  buildInviteUrl,
  buildMessage,
} from "./invitation";

interface HistoryItem {
  id: string;
  displayName: string;
  address: SinhalaAddressKey;
  url: string;
  createdAt: string;
}

const HISTORY_KEY = "generatedInviteLinks";

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable — history just won't persist */
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older mobile browsers / non-secure contexts
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }
}

const fieldClass =
  "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all";

export default function Admin() {
  const [prefix, setPrefix] = useState<Prefix>("Mr.");
  const [guestName, setGuestName] = useState("");
  const [address, setAddress] = useState<SinhalaAddressKey>(DEFAULT_ADDRESS_FOR_PREFIX["Mr."]);
  const [lang, setLang] = useState<MessageLanguage>("both");

  const [generated, setGenerated] = useState<{ displayName: string; address: SinhalaAddressKey; url: string } | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => setHistory(loadHistory()), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const onPrefixChange = (p: Prefix) => {
    setPrefix(p);
    setAddress(DEFAULT_ADDRESS_FOR_PREFIX[p]);
  };

  const liveDisplayName = buildDisplayName(prefix, guestName);

  const message = useMemo(
    () => (generated ? buildMessage(generated.displayName, generated.address, generated.url, lang) : ""),
    [generated, lang],
  );

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveDisplayName) return;
    const url = buildInviteUrl(window.location.origin, liveDisplayName, address);
    setGenerated({ displayName: liveDisplayName, address, url });

    const item: HistoryItem = {
      id: crypto.randomUUID?.() ?? String(Date.now()),
      displayName: liveDisplayName,
      address,
      url,
      createdAt: new Date().toLocaleString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    const next = [item, ...history.filter((h) => h.url !== url)].slice(0, 200);
    setHistory(next);
    saveHistory(next);
  };

  const copy = async (text: string, label: string) => {
    setToast((await copyText(text)) ? label : "Copy failed — please copy manually");
  };

  const removeHistory = (id: string) => {
    const next = history.filter((h) => h.id !== id);
    setHistory(next);
    saveHistory(next);
  };

  const { brideEn, groomEn } = INVITATION.couple;

  return (
    <div className="h-[100dvh] overflow-y-auto bg-slate-50 py-10 px-4 font-numeric">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-amber-700/70">Invitation Link Generator</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-800">
            {groomEn} &amp; {brideEn}
          </h1>
        </header>

        {/* Form */}
        <form
          onSubmit={handleGenerate}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-600">Select Prefix</label>
              <select value={prefix} onChange={(e) => onPrefixChange(e.target.value as Prefix)} className={fieldClass}>
                {PREFIXES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-slate-600">Guest Name</label>
              <input
                type="text"
                placeholder="e.g. Sanjaya"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className={`${fieldClass} placeholder:text-slate-400`}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-600">සිංහල ආමන්ත්‍රණය</label>
              <select
                value={address}
                onChange={(e) => setAddress(e.target.value as SinhalaAddressKey)}
                className={`${fieldClass}`}
                style={{ fontFamily: "'Abhaya Libre', sans-serif" }}
              >
                {(Object.keys(SINHALA_ADDRESS) as SinhalaAddressKey[]).map((k) => (
                  <option key={k} value={k}>
                    {SINHALA_ADDRESS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-600">Message Language</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["si", "සිංහල"],
                    ["en", "English"],
                    ["both", "Both"],
                  ] as [MessageLanguage, string][]
                ).map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setLang(v)}
                    className={`py-3 rounded-xl border text-sm font-semibold transition-colors ${
                      lang === v
                        ? "bg-amber-600 border-amber-600 text-white"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:border-amber-400"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {liveDisplayName && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 space-y-1">
              <p>
                <span className="font-semibold">Greeting:</span> Dear {liveDisplayName} ❤️
              </p>
              <p style={{ fontFamily: "'Abhaya Libre', sans-serif" }} className="text-base">
                {liveDisplayName} {SINHALA_ADDRESS[address]} සෙනෙහසින් ආරාධනා කරමු.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3.5 rounded-xl transition-colors shadow-sm active:scale-[0.99]"
            >
              Generate Link
            </button>
            <button
              type="button"
              disabled={!generated}
              onClick={() => generated && copy(generated.url, "Link copied!")}
              className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold py-3.5 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Copy Link Only
            </button>
            <button
              type="button"
              disabled={!generated}
              onClick={() => generated && copy(message, "Message copied!")}
              className="border border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3.5 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Copy Full Message
            </button>
          </div>
        </form>

        {/* Result */}
        {generated && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 space-y-4">
            <div>
              <p className="text-sm font-semibold text-slate-600 mb-2">Generated Link</p>
              <a
                href={generated.url}
                target="_blank"
                rel="noreferrer"
                className="block break-all rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-amber-700 hover:underline text-sm"
              >
                {generated.url}
              </a>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600 mb-2">Message Preview</p>
              <pre
                className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 border border-slate-200 px-4 py-4 text-sm text-slate-800 leading-relaxed"
                style={{ fontFamily: "'Abhaya Libre', 'Montserrat', sans-serif" }}
              >
                {message}
              </pre>
            </div>
          </div>
        )}

        {/* History */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Recently Generated</h2>
          {history.length === 0 ? (
            <p className="text-center py-6 text-slate-400 text-sm">No links generated yet.</p>
          ) : (
            <ul className="space-y-3">
              {history.map((h) => (
                <li
                  key={h.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-100 bg-slate-50/50"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{h.displayName}</p>
                    <p className="text-xs text-slate-500 mt-1">{h.createdAt}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => copy(h.url, "Link copied!")}
                      className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm rounded-lg"
                    >
                      Copy Link
                    </button>
                    <button
                      onClick={() => copy(buildMessage(h.displayName, h.address, h.url, lang), "Message copied!")}
                      className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm rounded-lg"
                    >
                      Copy Message
                    </button>
                    <button
                      onClick={() => removeHistory(h.id)}
                      className="px-3 py-2 text-slate-400 hover:text-red-500 hover:bg-red-50 text-sm rounded-lg"
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-slate-900 text-white text-sm px-5 py-2.5 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
