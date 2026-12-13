// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Page Analyse & Statistiques : indicateurs synthétiques, répartition par type
// d'article, activité des essais et suivi des échantillons en retard.
// ============================================================================

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, AlertTriangle, FlaskConical } from "lucide-react";
import type { Language, LabSample, LabTest } from "../types/lab";

type Props = {
  language: Language;
  dark: boolean;
  samples: LabSample[];
  tests: LabTest[];
};

const initialTimestamp = Date.now();

export default function Analytics({ language, dark, samples, tests }: Props) {
  const en = language === "en";
  const [now, setNow] = useState(initialTimestamp);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const card = dark
    ? "border border-[#3d4946] bg-[#202927] text-[#edf3f1]"
    : "border border-[#e0e8e5] bg-white text-[#333C3A]";
  const muted = dark ? "text-[#aab8b3]" : "text-[#687570]";
  const barBackground = dark ? "bg-[#35423e]" : "bg-[#e8efec]";

  const activeSamples = samples.filter((sample) =>
    ["new", "waiting", "authorized"].includes(sample.status),
  );
  const completedSamples = samples.filter((sample) => sample.status === "completed");

  // Vérification de dueAt avant conversion en date (évite l'erreur quand dueAt est null)
  const overdueSamples = activeSamples.filter((sample) =>
    sample.dueAt ? new Date(sample.dueAt).getTime() < now : false,
  );

  const completedTests = tests.filter((test) => test.status === "completed");
  const inProgressTests = tests.filter((test) => test.status === "in_progress");
  const plannedTests = tests.filter((test) => test.status === "planned");

  const sampleTypeStats = useMemo(() => {
    return [
      {
        name: "Article chaussant",
        count: samples.filter((s) => s.sampleType === "Article chaussant").length,
      },
      {
        name: "Article habillement",
        count: samples.filter((s) => s.sampleType === "Article habillement").length,
      },
      {
        name: "Tissu",
        count: samples.filter((s) => s.sampleType === "Tissu").length,
      },
    ];
  }, [samples]);

  const maxTypeCount = Math.max(1, ...sampleTypeStats.map((item) => item.count));

  const kpis = [
    {
      title: en ? "Total samples" : "Total échantillons",
      value: samples.length,
      icon: FlaskConical,
    },
    {
      title: en ? "Active samples" : "Échantillons en cours",
      value: activeSamples.length,
      icon: Clock,
    },
    {
      title: en ? "Completed samples" : "Échantillons terminés",
      value: completedSamples.length,
      icon: CheckCircle2,
    },
    {
      title: en ? "Overdue samples" : "Échantillons en retard",
      value: overdueSamples.length,
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {en ? "Analysis & statistics" : "Analyse & statistiques"}
        </h1>
        <p className={`mt-1 text-sm ${muted}`}>
          {en
            ? "Live overview of laboratory activity."
            : "Vue synthétique de l’activité du laboratoire."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className={`rounded-xl p-4 ${card}`}>
              <Icon className="h-5 w-5 text-[#2BA89B]" />
              <p className={`mt-3 text-sm ${muted}`}>{item.title}</p>
              <p className="mt-1 text-2xl font-semibold">{item.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={`rounded-xl p-5 ${card}`}>
          <h2 className="mb-5 text-lg font-semibold">
            {en ? "Samples by article type" : "Échantillons par type d’article"}
          </h2>
          <div className="space-y-5">
            {sampleTypeStats.map((item) => (
              <div key={item.name}>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span>{item.name}</span>
                  <span className="font-semibold">{item.count}</span>
                </div>
                <div className={`h-3 overflow-hidden rounded-full ${barBackground}`}>
                  <div
                    className="h-full rounded-full bg-[#2BA89B] transition-all"
                    style={{ width: `${(item.count / maxTypeCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={`rounded-xl p-5 ${card}`}>
          <h2 className="mb-5 text-lg font-semibold">
            {en ? "Test activity" : "Activité des essais"}
          </h2>
          {[
            { label: en ? "Planned" : "Planifiés", count: plannedTests.length },
            { label: en ? "In progress" : "En cours", count: inProgressTests.length },
            { label: en ? "Completed" : "Terminés", count: completedTests.length },
          ].map((item) => (
            <div
              key={item.label}
              className={`flex items-center justify-between border-b py-4 last:border-0 ${
                dark ? "border-[#3d4946]" : "border-[#edf1ef]"
              }`}
            >
              <span className={muted}>{item.label}</span>
              <span className="text-xl font-semibold">{item.count}</span>
            </div>
          ))}
          <div className={`mt-4 rounded-lg p-3 ${barBackground}`}>
            <p className={`text-xs ${muted}`}>
              {en ? "Total registered tests" : "Total des essais enregistrés"}
            </p>
            <p className="mt-1 text-xl font-semibold">{tests.length}</p>
          </div>
        </section>
      </div>

      <section className={`rounded-xl p-5 ${card}`}>
        <div className="mb-4 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          <h2 className="text-lg font-semibold">
            {en ? "Overdue samples" : "Échantillons en retard"}
          </h2>
        </div>
        {overdueSamples.length === 0 ? (
          <p className={`py-6 text-center text-sm ${muted}`}>
            {en ? "No overdue samples." : "Aucun échantillon en retard."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className={muted}>
                <tr>
                  <th className="px-3 py-3">{en ? "Reference" : "Référence"}</th>
                  <th className="px-3 py-3">{en ? "Client" : "Client"}</th>
                  <th className="px-3 py-3">{en ? "Designation" : "Désignation"}</th>
                  <th className="px-3 py-3">{en ? "Deadline" : "Échéance"}</th>
                </tr>
              </thead>
              <tbody>
                {overdueSamples.map((sample) => (
                  <tr
                    key={sample.id}
                    className={
                      dark ? "border-t border-[#3d4946]" : "border-t border-[#edf1ef]"
                    }
                  >
                    <td className="px-3 py-3 font-semibold text-[#2BA89B]">
                      {sample.referenceCode || sample.id}
                    </td>
                    <td className="px-3 py-3">{sample.clientName || sample.client || "—"}</td>
                    <td className="px-3 py-3">{sample.designation || sample.description || "—"}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-red-500">
                      {sample.dueAt
                        ? new Date(sample.dueAt).toLocaleString(en ? "en-GB" : "fr-FR")
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}