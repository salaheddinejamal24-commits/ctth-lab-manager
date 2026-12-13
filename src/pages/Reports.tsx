import { useMemo, useState } from "react";
import { FileText, Search, Download, Plus, FileCheck } from "lucide-react";
import type { Language, LabSample, LabTest } from "../types/lab";

type ReportStatus = "draft" | "review" | "approved" | "issued";
type Report = {
  id: string;
  sampleId: string;
  title: string;
  type: string;
  status: ReportStatus;
  createdAt: string;
};

type Props = {
  language: Language;
  dark: boolean;
  samples: LabSample[];
  tests: LabTest[];
};

const KEY = "lab-manager-reports";

function readReports(): Report[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as Report[];
  } catch {
    return [];
  }
}

const reportLabels: Record<ReportStatus, { fr: string; en: string }> = {
  draft: { fr: "Brouillon", en: "Draft" },
  review: { fr: "En vérification", en: "Under review" },
  approved: { fr: "Approuvé", en: "Approved" },
  issued: { fr: "Émis", en: "Issued" },
};

export default function Reports({ language, dark, samples, tests }: Props) {
  const en = language === "en";
  const [reports, setReports] = useState<Report[]>(readReports);
  const [search, setSearch] = useState("");
  const [sampleId, setSampleId] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Rapport d’essai");

  const card = dark ? "border border-[#3d4946] bg-[#202927] text-[#edf3f1]" : "border border-[#e0e8e5] bg-white text-[#333C3A]";
  const input = dark ? "w-full rounded-lg border border-[#46534f] bg-[#293431] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2BA89B]" : "w-full rounded-lg border border-[#d8e2de] bg-white px-3 py-2.5 text-sm text-[#333C3A] outline-none focus:border-[#2BA89B]";
  const muted = dark ? "text-[#aab8b3]" : "text-[#687570]";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((report) => !q || [report.id, report.sampleId, report.title, report.type].some((v) => v.toLowerCase().includes(q)));
  }, [reports, search]);

  function save(next: Report[]) {
    setReports(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }

  function addReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sampleId || !title.trim()) return;
    const report: Report = {
      id: `RPT-${new Date().getFullYear()}-${String(reports.length + 1).padStart(3, "0")}`,
      sampleId,
      title: title.trim(),
      type,
      status: "draft",
      createdAt: new Date().toISOString(),
    };
    save([report, ...reports]);
    setSampleId("");
    setTitle("");
  }

  function updateStatus(id: string, status: ReportStatus) {
    save(reports.map((report) => report.id === id ? { ...report, status } : report));
  }

  function exportRegister() {
    const header = ["Reference", "Sample", "Title", "Type", "Status", "Created"];
    const rows = reports.map((r) => [r.id, r.sampleId, r.title, r.type, reportLabels[r.status][language], r.createdAt]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(";")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "lab-manager-reports.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const issuedCount = reports.filter((r) => r.status === "issued").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">{en ? "Reports & documents" : "Rapports & documents"}</h1>
          <p className={`mt-1 text-sm ${muted}`}>{en ? "Manage report preparation, review and issue." : "Gérer la préparation, la vérification et l’émission des rapports."}</p>
        </div>
        <button type="button" onClick={exportRegister} className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm ${dark ? "border-[#46534f]" : "border-[#d8e2de]"}`}>
          <Download className="h-4 w-4" />{en ? "Export register" : "Exporter le registre"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl p-4 ${card}`}><FileText className="h-5 w-5 text-[#2BA89B]" /><p className={`mt-3 text-sm ${muted}`}>{en ? "Total reports" : "Total rapports"}</p><p className="mt-1 text-2xl font-semibold">{reports.length}</p></div>
        <div className={`rounded-xl p-4 ${card}`}><FileCheck className="h-5 w-5 text-[#2BA89B]" /><p className={`mt-3 text-sm ${muted}`}>{en ? "Issued reports" : "Rapports émis"}</p><p className="mt-1 text-2xl font-semibold">{issuedCount}</p></div>
        <div className={`rounded-xl p-4 ${card}`}><Search className="h-5 w-5 text-[#2BA89B]" /><p className={`mt-3 text-sm ${muted}`}>{en ? "Tests registered" : "Essais enregistrés"}</p><p className="mt-1 text-2xl font-semibold">{tests.length}</p></div>
      </div>

      <section className={`rounded-xl p-5 ${card}`}>
        <h2 className="mb-4 text-lg font-semibold">{en ? "Create report record" : "Créer un dossier de rapport"}</h2>
        <form onSubmit={addReport} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm"><span>{en ? "Sample" : "Échantillon"} *</span>
            <select className={input} value={sampleId} onChange={(e) => setSampleId(e.target.value)} required>
              <option value="">{en ? "Select a sample" : "Sélectionner un échantillon"}</option>
              {samples.map((s) => <option key={s.id} value={s.id}>{s.id} — {s.client}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm"><span>{en ? "Document type" : "Type de document"}</span>
            <select className={input} value={type} onChange={(e) => setType(e.target.value)}>
              <option value="Rapport d’essai">{en ? "Test report" : "Rapport d’essai"}</option>
              <option value="Fiche de validation">{en ? "Validation record" : "Fiche de validation"}</option>
              <option value="Fiche de vérification">{en ? "Verification record" : "Fiche de vérification"}</option>
              <option value="Document interne">{en ? "Internal document" : "Document interne"}</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm md:col-span-2"><span>{en ? "Document title" : "Titre du document"} *</span>
            <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F6E5D] px-4 py-2.5 text-sm font-medium text-white md:col-span-2"><Plus className="h-4 w-4" />{en ? "Create record" : "Créer le dossier"}</button>
        </form>
      </section>

      <section className={`rounded-xl p-5 ${card}`}>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold">{en ? "Document register" : "Registre des documents"}</h2>
          <input className={`${input} sm:max-w-xs`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={en ? "Search documents..." : "Rechercher un document..."} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className={muted}><tr><th className="px-3 py-3">{en ? "Reference" : "Référence"}</th><th className="px-3 py-3">{en ? "Sample" : "Échantillon"}</th><th className="px-3 py-3">{en ? "Title" : "Titre"}</th><th className="px-3 py-3">{en ? "Type" : "Type"}</th><th className="px-3 py-3">{en ? "Status" : "Statut"}</th></tr></thead>
            <tbody>
              {filtered.map((r) => <tr key={r.id} className={dark ? "border-t border-[#3d4946]" : "border-t border-[#edf1ef]"}>
                <td className="px-3 py-3 font-semibold text-[#2BA89B]">{r.id}</td><td className="px-3 py-3">{r.sampleId}</td><td className="px-3 py-3">{r.title}</td><td className="px-3 py-3">{r.type}</td>
                <td className="px-3 py-3"><select className={`${input} min-w-[145px]`} value={r.status} onChange={(e) => updateStatus(r.id, e.target.value as ReportStatus)}>{(Object.keys(reportLabels) as ReportStatus[]).map((s) => <option key={s} value={s}>{reportLabels[s][language]}</option>)}</select></td>
              </tr>)}
              {filtered.length === 0 && <tr><td colSpan={5} className={`px-3 py-8 text-center ${muted}`}>{en ? "No reports found." : "Aucun rapport trouvé."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}