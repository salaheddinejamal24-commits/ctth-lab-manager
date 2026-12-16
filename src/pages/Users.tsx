import { useMemo, useState } from "react";
import { UserPlus, Trash2, ShieldCheck, Edit3, Check, X } from "lucide-react";
import type { Language } from "../types/lab";

export type MemberAvailabilityStatus = "Actif" | "Malade" | "Congé";

export type LabUserRecord = {
  id: string;
  fullName: string;
  initials: string;
  roleTitle: string;
  email: string;
  password: string;
  status: MemberAvailabilityStatus;
  activeAccount: boolean;
};

type Props = {
  language: Language;
  dark: boolean;
  currentUserRoles?: string[];
  currentUserEmail?: string;
};

const INITIAL_LAB_USERS: LabUserRecord[] = [
  {
    id: "u-1",
    fullName: "Salah Eddine Jamal",
    initials: "SG",
    roleTitle: "Technicien laboratoire",
    email: "s.jamal@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-2",
    fullName: "Salma Talhi",
    initials: "ST",
    roleTitle: "Technicien laboratoire",
    email: "s.talhi@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-3",
    fullName: "Naoual XXXX",
    initials: "NX",
    roleTitle: "Technicien laboratoire",
    email: "naoual.xxxx@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-4",
    fullName: "Imane Mehyoul",
    initials: "IM",
    roleTitle: "Technicien laboratoire",
    email: "i.mehyoul@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-5",
    fullName: "Loubna XXXX",
    initials: "LX",
    roleTitle: "Technicien laboratoire",
    email: "loubna.xxxx@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-6",
    fullName: "Sanaa Houti",
    initials: "SH",
    roleTitle: "Chargée de stock",
    email: "s.houti@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-7",
    fullName: "Sanaa Beha",
    initials: "SB",
    roleTitle: "Technicien laboratoire",
    email: "s.beha@ctth-labo.ma",
    password: "••••••••••••",
    status: "Congé",
    activeAccount: true,
  },
  {
    id: "u-8",
    fullName: "Asmaa XXXX",
    initials: "AX",
    roleTitle: "Responsable laboratoire",
    email: "asmaa.xxxx@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-9",
    fullName: "Zakaria Tiquitar",
    initials: "ZT",
    roleTitle: "Cadre laboratoire",
    email: "z.tiquitar@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-10",
    fullName: "Ahlam XXXX",
    initials: "AX",
    roleTitle: "Préparation rapport LIMS",
    email: "ahlam.xxxx@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-11",
    fullName: "Amina El Kazzar",
    initials: "AEK",
    roleTitle: "Responsable relation client",
    email: "a.elkazzar@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-12",
    fullName: "Ikram XXXX",
    initials: "IX",
    roleTitle: "Réception",
    email: "ikram.xxxx@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
  {
    id: "u-13",
    fullName: "Wafae XXXX",
    initials: "WX",
    roleTitle: "Contrôle qualité",
    email: "wafae.xxxx@ctth-labo.ma",
    password: "••••••••••••",
    status: "Actif",
    activeAccount: true,
  },
];

export default function Users({
  language,
  dark,
  currentUserRoles = [],
  currentUserEmail = "",
}: Props) {
  const fr = language === "fr";
  const isAdmin =
    currentUserRoles.includes("admin") ||
    currentUserRoles.includes("administrateur") ||
    currentUserRoles.length === 0;

  const [users, setUsers] = useState<LabUserRecord[]>(INITIAL_LAB_USERS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<LabUserRecord | null>(null);

  const [newFullName, setNewFullName] = useState("");
  const [newInitials, setNewInitials] = useState("");
  const [newRoleTitle, setNewRoleTitle] = useState("Technicien laboratoire");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newStatus, setNewStatus] = useState<MemberAvailabilityStatus>("Actif");

  const card = dark
    ? "bg-[#202B28] border-[#344440] text-gray-100"
    : "bg-white border-gray-200 text-[#333C3A]";

  const muted = dark ? "text-gray-400" : "text-gray-500";

  const visibleUsers = useMemo(() => {
    if (isAdmin) return users;
    return users.filter(
      (u) => u.activeAccount && (!currentUserEmail || u.email === currentUserEmail)
    );
  }, [isAdmin, users, currentUserEmail]);

  function startEdit(user: LabUserRecord) {
    setEditingId(user.id);
    setDraft({ ...user });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
  }

  function saveEdit() {
    if (!draft) return;
    setUsers((prev) => prev.map((u) => (u.id === draft.id ? draft : u)));
    setEditingId(null);
    setDraft(null);
  }

  function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    const cleanName = newFullName.trim();
    const cleanEmail = newEmail.trim();
    if (!cleanName || !cleanEmail) return;

    const created: LabUserRecord = {
      id: `u-${crypto.randomUUID()}`,
      fullName: cleanName,
      initials: newInitials.trim().toUpperCase() || "XX",
      roleTitle: newRoleTitle.trim() || "Technicien laboratoire",
      email: cleanEmail,
      password: newPassword.trim() || "••••••••••••",
      status: newStatus,
      activeAccount: true,
    };

    setUsers((prev) => [created, ...prev]);
    setNewFullName("");
    setNewInitials("");
    setNewEmail("");
    setNewPassword("");
    setNewStatus("Actif");
  }

  function toggleAccountActive(id: string) {
    if (!isAdmin) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, activeAccount: !u.activeAccount } : u
      )
    );
  }

  function deleteUser(id: string) {
    if (!isAdmin) return;
    setUsers((prev) => prev.filter((u) => u.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className={`rounded-xl border p-5 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-[#1F6E5D]" />
            <h1 className="text-lg font-bold">
              {fr ? "Utilisateurs" : "Users"}
            </h1>
          </div>
          <span className={`text-xs ${muted}`}>
            {isAdmin
              ? fr
                ? "Mode Administrateur : gestion complète"
                : "Administrator mode: full control"
              : fr
              ? "Profil utilisateur"
              : "User profile"}
          </span>
        </div>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleAddUser}
          className={`rounded-xl border p-5 space-y-3 ${card}`}
        >
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1F6E5D]">
            <UserPlus size={16} />
            {fr ? "Ajouter un utilisateur" : "Add user"}
          </div>

          <div className="grid gap-2 md:grid-cols-6">
            <input
              type="text"
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              placeholder="Nom & Prénom (ex: Salma Talhi)"
              className="md:col-span-2 rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newInitials}
              onChange={(e) => setNewInitials(e.target.value)}
              placeholder="Initiales (ex: ST / XX)"
              className="rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newRoleTitle}
              onChange={(e) => setNewRoleTitle(e.target.value)}
              placeholder="Poste"
              className="rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-xs"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email"
              className="rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mot de passe"
              className="rounded-lg border border-gray-300/60 bg-transparent px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <select
              value={newStatus}
              onChange={(e) =>
                setNewStatus(e.target.value as MemberAvailabilityStatus)
              }
              className="rounded-lg border border-gray-300/60 bg-transparent px-3 py-1.5 text-xs"
            >
              <option value="Actif" className="text-black">
                Actif
              </option>
              <option value="Malade" className="text-black">
                Malade
              </option>
              <option value="Congé" className="text-black">
                Congé
              </option>
            </select>

            <button
              type="submit"
              className="rounded-lg bg-[#1F6E5D] px-4 py-2 text-xs font-medium text-white hover:bg-[#18584A]"
            >
              {fr ? "+ Ajouter" : "+ Add"}
            </button>
          </div>
        </form>
      )}

      <div className={`rounded-xl border overflow-x-auto ${card}`}>
        <table className="w-full text-left text-xs">
          <thead className={dark ? "bg-[#293632]" : "bg-gray-50"}>
            <tr>
              <th className="p-3">Nom &amp; Prénom</th>
              {isAdmin && <th className="p-3">Initiales</th>}
              <th className="p-3">Poste</th>
              <th className="p-3">Email</th>
              {isAdmin && <th className="p-3">Mot de passe</th>}
              {isAdmin && <th className="p-3">État</th>}
              {isAdmin && <th className="p-3">Compte</th>}
              {isAdmin && <th className="p-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {visibleUsers.map((u) => {
              const isEditing = isAdmin && editingId === u.id && draft;
              return (
                <tr key={u.id} className="border-t border-gray-300/20">
                  <td className="p-3 font-medium">
                    {isEditing ? (
                      <input
                        type="text"
                        value={draft.fullName}
                        onChange={(e) =>
                          setDraft({ ...draft, fullName: e.target.value })
                        }
                        className="w-40 rounded border border-gray-300/60 bg-transparent px-2 py-1 text-xs"
                      />
                    ) : (
                      u.fullName
                    )}
                  </td>

                  {isAdmin && (
                    <td className="p-3 font-mono">
                      {isEditing ? (
                        <input
                          type="text"
                          value={draft.initials}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              initials: e.target.value.toUpperCase(),
                            })
                          }
                          className="w-16 rounded border border-gray-300/60 bg-transparent px-2 py-1 text-xs"
                        />
                      ) : (
                        u.initials
                      )}
                    </td>
                  )}

                  <td className="p-3">
                    {isEditing ? (
                      <input
                        type="text"
                        value={draft.roleTitle}
                        onChange={(e) =>
                          setDraft({ ...draft, roleTitle: e.target.value })
                        }
                        className="w-44 rounded border border-gray-300/60 bg-transparent px-2 py-1 text-xs"
                      />
                    ) : (
                      u.roleTitle
                    )}
                  </td>

                  <td className="p-3">
                    {isEditing ? (
                      <input
                        type="email"
                        value={draft.email}
                        onChange={(e) =>
                          setDraft({ ...draft, email: e.target.value })
                        }
                        className="w-48 rounded border border-gray-300/60 bg-transparent px-2 py-1 text-xs"
                      />
                    ) : (
                      u.email
                    )}
                  </td>

                  {isAdmin && (
                    <td className="p-3 font-mono">
                      {isEditing ? (
                        <input
                          type="text"
                          value={draft.password}
                          onChange={(e) =>
                            setDraft({ ...draft, password: e.target.value })
                          }
                          className="w-28 rounded border border-gray-300/60 bg-transparent px-2 py-1 text-xs"
                        />
                      ) : (
                        u.password
                      )}
                    </td>
                  )}

                  {isAdmin && (
                    <td className="p-3">
                      {isEditing ? (
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              status: e.target.value as MemberAvailabilityStatus,
                            })
                          }
                          className="rounded border border-gray-300/60 bg-transparent px-2 py-1 text-xs"
                        >
                          <option value="Actif" className="text-black">
                            Actif
                          </option>
                          <option value="Malade" className="text-black">
                            Malade
                          </option>
                          <option value="Congé" className="text-black">
                            Congé
                          </option>
                        </select>
                      ) : (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium">
                          {u.status}
                        </span>
                      )}
                    </td>
                  )}

                  {isAdmin && (
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => toggleAccountActive(u.id)}
                        className={`rounded border px-2 py-0.5 text-[11px] ${
                          u.activeAccount
                            ? "border-emerald-500/50 text-emerald-600"
                            : "border-amber-500/50 text-amber-600"
                        }`}
                      >
                        {u.activeAccount ? "Activé" : "Désactivé"}
                      </button>
                    </td>
                  )}

                  {isAdmin && (
                    <td className="p-3 text-right whitespace-nowrap space-x-1">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="inline-flex items-center rounded bg-[#1F6E5D] p-1 text-white"
                          >
                            <Check size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center rounded border border-gray-300/60 p-1"
                          >
                            <X size={13} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(u)}
                            className="inline-flex items-center rounded border border-gray-300/60 p-1 hover:bg-gray-500/10"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteUser(u.id)}
                            className="inline-flex items-center rounded border border-rose-500/40 p-1 text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
