import { useEffect, useState } from "react";
import { Activity, Beaker, CalendarDays, CheckCircle2, ClipboardCheck, ClipboardList, FileText, FlaskConical, Inbox, Languages, Menu, Moon, Settings, Shield, Sun, Users, X } from "lucide-react";
import type { ComponentType } from "react";
import type { Language, LabMethod, LabSample, LabTest, SampleStatus, TestStatus } from "./types/lab";
import Reception from "./pages/Reception";
import Tests from "./pages/Tests";
import Methods from "./pages/Methods";
import Planning from "./pages/Planning";
import Validation from "./pages/Validation";
import Reports from "./pages/Reports";
import Analytics from "./pages/Analytics";
import UsersPage from "./pages/Users";
import Audit from "./pages/Audit";
import { testSupabaseConnection, type SupabaseConnectionResult } from "./lib/supabase";

type Page = "dashboard" | "reception" | "tests" | "methods" | "planning" | "validation" | "reports" | "analytics" | "users" | "audit";
const STORAGE = { samples: "lab-manager-samples", tests: "lab-manager-tests", methods: "lab-manager-methods", language: "lab-manager-language", dark: "lab-manager-dark" };

function readStored<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; }
}

function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readStored(key, initial));
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be unavailable in private browsing. */ } }, [key, value]);
  return [value, setValue] as const;
}

const initialSamples: LabSample[] = [];
const initialTests: LabTest[] = [];
const initialMethods: LabMethod[] = [];

export default function App() {
  const [samples, setSamples] = useStoredState(STORAGE.samples, initialSamples);
  const [tests, setTests] = useStoredState(STORAGE.tests, initialTests);
  const [methods, setMethods] = useStoredState(STORAGE.methods, initialMethods);
  const [language, setLanguage] = useStoredState<Language>(STORAGE.language, "fr");
  const [dark, setDark] = useStoredState(STORAGE.dark, false);
  const [page, setPage] = useState<Page>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const fr = language === "fr";
  const nav: { id: Page; label: string; icon: ComponentType<{ size?: number }> }[] = [
    { id: "dashboard", label: fr ? "Tableau de bord" : "Dashboard", icon: Activity },
    { id: "reception", label: fr ? "Réception" : "Reception", icon: Inbox },
    { id: "tests", label: fr ? "Essais" : "Tests", icon: FlaskConical },
    { id: "methods", label: fr ? "Méthodes d'essai" : "Test methods", icon: Beaker },
    { id: "planning", label: fr ? "Planification" : "Planning", icon: CalendarDays },
    { id: "validation", label: fr ? "Validation" : "Validation", icon: ClipboardCheck },
    { id: "reports", label: fr ? "Rapports" : "Reports", icon: FileText },
    { id: "analytics", label: fr ? "Analyse" : "Analytics", icon: CheckCircle2 },
    { id: "users", label: fr ? "Utilisateurs" : "Users", icon: Users },
    { id: "audit", label: fr ? "Audit & traçabilité" : "Audit & traceability", icon: Shield },
  ];
  const title = nav.find((item) => item.id === page)?.label ?? "LAB MANAGER";
  const mutedClass = dark ? "text-gray-400" : "text-gray-500";

  function updateTestStatus(id: string, status: TestStatus) {
    setTests((old) => old.map((test) => test.id === id ? { ...test, status, completedAt: status === "completed" ? test.completedAt ?? new Date().toISOString() : null } : test));
  }
  function renderPage() {
    switch (page) {
      case "reception": return <Reception language={language} dark={dark} samples={samples} onAddSample={(sample) => setSamples((old) => [sample, ...old])} onUpdateStatus={(id: string, status: SampleStatus) => setSamples((old) => old.map((sample) => sample.id === id ? { ...sample, status, completedAt: status === "completed" ? new Date().toISOString() : sample.completedAt } : sample))} />;
      case "tests": return <Tests language={language} dark={dark} samples={samples} tests={tests} methods={methods} onAddTest={(test) => setTests((old) => [test, ...old])} onUpdateTest={updateTestStatus} />;
      case "methods": return <Methods language={language} dark={dark} methods={methods} onAddMethod={(method) => setMethods((old) => [method, ...old])} onToggleMethod={(id) => setMethods((old) => old.map((method) => method.id === id ? { ...method, status: method.status === "active" ? "inactive" : "active" } : method))} />;
      case "planning": return <Planning language={language} dark={dark} samples={samples} tests={tests} onAssignTest={(id, assignedTo) => setTests((old) => old.map((test) => test.id === id ? { ...test, assignedTo } : test))} onUpdateTest={updateTestStatus} />;
      case "validation": return <Validation language={language} dark={dark} samples={samples} tests={tests} />;
      case "reports": return <Reports language={language} dark={dark} samples={samples} tests={tests} />;
      case "analytics": return <Analytics language={language} dark={dark} samples={samples} tests={tests} />;
      case "users": return <UsersPage language={language} dark={dark} />;
      case "audit": return <Audit language={language} dark={dark} />;
      default: return <Dashboard language={language} dark={dark} samples={samples} tests={tests} onNavigate={setPage} />;
    }
  }

  return <div className={`min-h-screen ${dark ? "bg-[#18221F] text-gray-100" : "bg-[#EEF2F1] text-[#333C3A]"}`}>
    {sidebarOpen && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r transition-transform lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} ${dark ? "border-[#344440] bg-[#202B28]" : "border-gray-200 bg-white"}`}>
      <div className="flex h-16 items-center justify-between border-b border-gray-200/20 px-5"><div className="flex items-center gap-3"><div className="rounded-lg bg-[#1F6E5D] p-2 text-white"><FlaskConical size={20}/></div><span className="font-bold tracking-wide">LAB MANAGER</span></div><button className="lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">{nav.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setPage(id); setSidebarOpen(false); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm ${page === id ? "bg-[#1F6E5D] font-medium text-white" : dark ? "text-gray-300 hover:bg-[#293632]" : "text-gray-600 hover:bg-gray-100"}`}><Icon size={18}/>{label}</button>)}</nav>
      <div className={`border-t border-gray-200/20 p-4 text-xs ${mutedClass}`}>{fr ? "Système de gestion laboratoire" : "Laboratory management system"}</div>
    </aside>
    <main className="min-w-0 lg:pl-64"><header className={`sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 sm:px-6 ${dark ? "border-[#344440] bg-[#202B28]" : "border-gray-200 bg-white"}`}><div className="flex items-center gap-3"><button onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 lg:hidden" aria-label="Open menu"><Menu size={21}/></button><div><h2 className="font-semibold">{title}</h2><p className={`hidden text-xs sm:block ${mutedClass}`}>{fr ? "Gestion du laboratoire" : "Laboratory management"}</p></div></div><div className="flex items-center gap-2"><button onClick={() => setLanguage((value) => value === "fr" ? "en" : "fr")} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm"><Languages size={17}/>{language.toUpperCase()}</button><button onClick={() => setDark((value) => !value)} className="rounded-lg p-2" aria-label={fr ? "Changer le thème" : "Change theme"}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button></div></header><div className="p-4 sm:p-6 lg:p-8">{renderPage()}</div></main>
  </div>;
}

function Dashboard({ language, dark, samples, tests, onNavigate }: { language: Language; dark: boolean; samples: LabSample[]; tests: LabTest[]; onNavigate: (page: Page) => void }) {
  const fr = language === "fr";
  const [connectionResult, setConnectionResult] = useState<SupabaseConnectionResult | null>(null);
  const [checkingConnection, setCheckingConnection] = useState(false);
  const cards = [
    { label: fr ? "Échantillons reçus" : "Samples received", value: samples.length, icon: Inbox, page: "reception" as Page },
    { label: fr ? "Essais enregistrés" : "Registered tests", value: tests.length, icon: ClipboardList, page: "tests" as Page },
    { label: fr ? "Essais en cours" : "Tests in progress", value: tests.filter((test) => test.status === "in_progress").length, icon: Settings, page: "planning" as Page },
    { label: fr ? "Essais terminés" : "Completed tests", value: tests.filter((test) => test.status === "completed").length, icon: CheckCircle2, page: "analytics" as Page },
  ];
  return <div className="space-y-6"><div><h1 className="text-2xl font-bold">{fr ? "Tableau de bord" : "Dashboard"}</h1><p className={`mt-1 text-sm ${dark ? "text-gray-400" : "text-gray-500"}`}>{fr ? "Vue d'ensemble de l'activité du laboratoire." : "Overview of laboratory activity."}</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, value, icon: Icon, page }) => <button key={label} onClick={() => onNavigate(page)} className={`rounded-xl border p-5 text-left ${dark ? "border-[#344440] bg-[#202B28]" : "border-gray-200 bg-white"}`}><div className="flex items-center justify-between"><span className="text-sm">{label}</span><Icon size={19} className="text-[#2BA89B]"/></div><p className="mt-3 text-3xl font-bold">{value}</p></button>)}</div><section className={`rounded-xl border p-5 ${dark ? "border-[#344440] bg-[#202B28]" : "border-gray-200 bg-white"}`}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{fr ? "Connexion à la base de données" : "Database connection"}</h2><p className={`mt-1 text-sm ${dark ? "text-gray-400" : "text-gray-500"}`}>{fr ? "Vérifie la table app_roles en lecture seule, en sélectionnant au maximum un code." : "Checks the app_roles table read-only by selecting at most one code."}</p></div><button disabled={checkingConnection} onClick={async () => { setCheckingConnection(true); setConnectionResult(null); const result = await testSupabaseConnection(language); setConnectionResult(result); setCheckingConnection(false); }} className="rounded-lg bg-[#1F6E5D] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{checkingConnection ? (fr ? "Vérification..." : "Checking...") : (fr ? "Tester la connexion" : "Test connection")}</button></div>{connectionResult && <p role="status" className={`mt-3 text-sm ${connectionResult.ok ? "text-emerald-600" : "text-red-500"}`}>{connectionResult.message}</p>}</section></div>;
}
