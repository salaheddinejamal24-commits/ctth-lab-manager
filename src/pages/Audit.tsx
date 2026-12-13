import { useMemo, useState } from "react";
import { Shield, Search, Activity, CalendarDays } from "lucide-react";
import type { Language } from "../types/lab";

type AuditEvent = {
  id: string;
  action: string;
  module: string;
  actor: string;
  details: string;
  createdAt: string;
};

type Props = { language: Language; dark: boolean };

const KEY = "lab-manager-audit-events";

function readEvents(): AuditEvent[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as AuditEvent[];
  } catch {
    return [];
  }
}

export default function Audit({ language, dark }: Props) {
  const en = language === "en";
  const [events, setEvents] = useState<AuditEvent[]>(readEvents);
  const [search, setSearch] = useState("");
  const [actor, setActor] = useState("");
  const [module, setModule] = useState("Réception");
  const [action, setAction] = useState("Création");
  const [details, setDetails] = useState("");

  const card = dark ? "border border-[#3d4946] bg-[#202927] text-[#edf3f1]" : "border border-[#e0e8e5] bg-white text-[#333C3A]";
  const input = dark ? "w-full rounded-lg border border-[#46534f] bg-[#293431] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2BA89B]" : "w-full rounded-lg border border-[#d8e2de] bg-white px-3 py-2.5 text-sm text-[#333C3A] outline-none focus:border-[#2BA89B]";
  const muted = dark ? "text-[#aab8b3]" : "text-[#687570]";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => !q || [e.action, e.module, e.actor, e.details].some((v) => v.toLowerCase().includes(q)));
  }, [events, search]);

  function addEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!actor.trim() || !details.trim()) return;
    const next: AuditEvent = {
      id: crypto.randomUUID(),
      action,
      module,
      actor: actor.trim(),
      details: details.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated = [next, ...events];
    setEvents(updated);
    localStorage.setItem(KEY, JSON.stringify(updated));
    setDetails("");
  }

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">{en ? "Audit & traceability" : "Audit & traçabilité"}</h1><p className={`mt-1 text-sm ${muted}`}>{en ? "Consult and record laboratory activity." : "Consulter et enregistrer les activités du laboratoire."}</p></div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl p-4 ${card}`}><Activity className="h-5 w-5 text-[#2BA89B]" /><p className={`mt-3 text-sm ${muted}`}>{en ? "Recorded events" : "Événements enregistrés"}</p><p className="mt-1 text-2xl font-semibold">{events.length}</p></div>
        <div className={`rounded-xl p-4 ${card}`}><CalendarDays className="h-5 w-5 text-[#2BA89B]" /><p className={`mt-3 text-sm ${muted}`}>{en ? "Today's events" : "Événements aujourd’hui"}</p><p className="mt-1 text-2xl font-semibold">{events.filter((e) => new Date(e.createdAt).toDateString() === new Date().toDateString()).length}</p></div>
        <div className={`rounded-xl p-4 ${card}`}><Shield className="h-5 w-5 text-[#2BA89B]" /><p className={`mt-3 text-sm ${muted}`}>{en ? "Modules tracked" : "Modules suivis"}</p><p className="mt-1 text-2xl font-semibold">{new Set(events.map((e) => e.module)).size}</p></div>
      </div>

      <section className={`rounded-xl p-5 ${card}`}>
        <h2 className="mb-4 text-lg font-semibold">{en ? "Record an event" : "Enregistrer un événement"}</h2>
        <form onSubmit={addEvent} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm"><span>{en ? "User / actor" : "Utilisateur / auteur"} *</span><input className={input} value={actor} onChange={(e) => setActor(e.target.value)} required /></label>
          <label className="space-y-1.5 text-sm"><span>{en ? "Module" : "Module"}</span><select className={input} value={module} onChange={(e) => setModule(e.target.value)}>{["Réception", "Essais", "Méthodes", "Planning", "Validation", "Rapports", "Administration"].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="space-y-1.5 text-sm"><span>{en ? "Action" : "Action"}</span><select className={input} value={action} onChange={(e) => setAction(e.target.value)}>{["Création", "Modification", "Suppression", "Approbation", "Émission", "Connexion"].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="space-y-1.5 text-sm md:col-span-2"><span>{en ? "Details" : "Détails"} *</span><textarea className={`${input} min-h-24`} value={details} onChange={(e) => setDetails(e.target.value)} required /></label>
          <button className="rounded-lg bg-[#1F6E5D] px-4 py-2.5 text-sm font-medium text-white md:col-span-2">{en ? "Save event" : "Enregistrer l’événement"}</button>
        </form>
      </section>

      <section className={`rounded-xl p-5 ${card}`}>
        <div className="mb-4 flex items-center gap-2"><h2 className="text-lg font-semibold">{en ? "Activity history" : "Historique des activités"}</h2></div>
        <div className="relative mb-4"><Search className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${muted}`} /><input className={`${input} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={en ? "Search history..." : "Rechercher dans l’historique..."} /></div>
        <div className="space-y-3">
          {filtered.map((event) => <div key={event.id} className={`rounded-lg border p-4 ${dark ? "border-[#3d4946]" : "border-[#e8eeeb]"}`}><div className="flex flex-wrap justify-between gap-2"><div className="font-semibold">{event.action} — {event.module}</div><span className={`text-xs ${muted}`}>{new Date(event.createdAt).toLocaleString(en ? "en-GB" : "fr-FR")}</span></div><p className="mt-2 text-sm">{event.details}</p><p className={`mt-2 text-xs ${muted}`}>{en ? "Recorded by" : "Enregistré par"}: {event.actor}</p></div>)}
          {filtered.length === 0 && <p className={`py-8 text-center text-sm ${muted}`}>{en ? "No activity found." : "Aucune activité trouvée."}</p>}
        </div>
      </section>
    </div>
  );
}