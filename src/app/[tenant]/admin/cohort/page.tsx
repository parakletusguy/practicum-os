import { requirePortalAccess } from "@/lib/portal-access";
import Link from "next/link";
import { db } from "@/lib/db";
import { isDemoMode } from "@/lib/runtime-mode";
import { rsuStudentIntakePath } from "@/modules/practicum-core/student-intake";
import { ArrowDown, ArrowUp, ArrowUpDown, Building2, ClipboardCheck, Search, Users } from "lucide-react";
import { actionStyle, formControlStyle } from "@/components/ui/action-styles";
import { CohortImportClient } from "./cohort-import-client";

interface CohortPageProps {
  params: Promise<{
    tenant: string;
  }>;
  searchParams?: Promise<{
    cycleId?: string;
    q?: string;
    sort?: string;
  }>;
}

export const dynamic = "force-dynamic";

const rosterCollator = new Intl.Collator("en-NG", { numeric: true, sensitivity: "base" });

export default async function CohortPage(props: CohortPageProps) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const tenantSlug = params.tenant;
  const hasStudentIntake = tenantSlug === "rsu" && !isDemoMode();

  const { tenant } = await requirePortalAccess(tenantSlug, "admin");

  // Active cycle or selected cycle
  const cycles = await db.practicumCycle.findMany({
    where: { tenantId: tenant.id },
    orderBy: { createdAt: "desc" },
  });

  const requestedCycleId = typeof searchParams?.cycleId === "string" ? searchParams.cycleId : undefined;
  const selectedCycleId = requestedCycleId || cycles[0]?.id;
  const currentCycle = cycles.find((c) => c.id === selectedCycleId);

  const students = currentCycle
    ? await db.cohortStudent.findMany({
        where: { cycleId: currentCycle.id },
        include: {
          person: true,
          allocation: {
            include: {
              hostOrg: true,
              fieldSupervisor: true,
            },
          },
        },
      })
    : [];

  const matchedCount = students.filter((s) => s.allocation).length;
  const pendingCount = students.length - matchedCount;
  const search = typeof searchParams?.q === "string" ? searchParams.q.trim().slice(0, 100) : "";
  const sort = searchParams?.sort;
  const levelSort = sort === "level-asc" || sort === "level-desc" ? sort : undefined;
  const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
  const visibleStudents = terms.length
    ? students.filter(({ matricNumber, person }) => {
        const student = `${person.firstName} ${person.lastName} ${matricNumber}`.toLowerCase();
        return terms.every((term) => student.includes(term));
      })
    : students;
  visibleStudents.sort((left, right) => {
    if (levelSort) {
      const leftLevel = left.level?.trim();
      const rightLevel = right.level?.trim();
      if (!leftLevel && rightLevel) return 1;
      if (leftLevel && !rightLevel) return -1;
      if (leftLevel && rightLevel) {
        const order = rosterCollator.compare(leftLevel, rightLevel);
        if (order) return levelSort === "level-desc" ? -order : order;
      }
    }

    return rosterCollator.compare(left.person.firstName.trim(), right.person.firstName.trim())
      || rosterCollator.compare(left.person.lastName.trim(), right.person.lastName.trim())
      || rosterCollator.compare(left.matricNumber, right.matricNumber)
      || left.id.localeCompare(right.id);
  });
  const rosterPath = `/${tenantSlug}/admin/cohort`;
  const rosterQuery = { cycleId: currentCycle?.id, q: search || undefined };
  const LevelSortIcon = levelSort === "level-desc" ? ArrowDown : levelSort === "level-asc" ? ArrowUp : ArrowUpDown;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Student roster
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            View the students enrolled in each practicum cycle.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasStudentIntake && (
            <Link href={rsuStudentIntakePath} className={actionStyle()}>
              <ClipboardCheck aria-hidden="true" className="size-4" /> Review registrations
            </Link>
          )}
          {currentCycle && <CohortImportClient tenantSlug={tenantSlug} cycleId={currentCycle.id} cycleName={currentCycle.name} />}
        </div>
      </div>

      {/* Cycle Selector & Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          {cycles.length > 1 ? (
            <form action={rosterPath} className="space-y-2">
              {levelSort && <input type="hidden" name="sort" value={levelSort} />}
              <label className="block text-sm font-medium">Practicum cycle
                <select name="cycleId" defaultValue={currentCycle?.id ?? ""} required className={formControlStyle}>
                  <option value="" disabled>Choose a cycle</option>
                  {cycles.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <button type="submit" className={actionStyle("secondary")}>Show roster</button>
            </form>
          ) : (
            <>
              <div className="text-sm font-medium text-slate-600">Practicum cycle</div>
              <div className="mt-1 break-words font-semibold text-slate-900">{currentCycle?.name ?? "No cycle selected"}</div>
            </>
          )}
          {currentCycle && (
            <div className="mt-1 text-xs font-semibold text-emerald-700">
              {currentCycle.academicYear} · {currentCycle.requiredHours} hours
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Enrolled
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {students.length} Students
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Placement Status
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">
            {matchedCount} Matched
          </div>
          <div className="text-xs text-amber-600 font-medium mt-1">
            {pendingCount} awaiting placement
          </div>
        </div>
      </div>

      {/* Student Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users aria-hidden="true" className="w-4 h-4 text-emerald-700" />
            <span className="text-sm font-bold text-slate-800">
              Enrolled Students ({students.length})
            </span>
          </div>

          {students.length > 0 && (
            <form action={rosterPath} role="search" aria-label="Search the roster" className="flex flex-wrap items-center gap-2">
              {currentCycle && <input type="hidden" name="cycleId" value={currentCycle.id} />}
              {levelSort && <input type="hidden" name="sort" value={levelSort} />}
              <label htmlFor="roster-search" className="sr-only">Student name or matriculation number</label>
              <input
                id="roster-search"
                type="search"
                name="q"
                defaultValue={search}
                maxLength={100}
                placeholder="Name or matriculation number"
                className={`${formControlStyle} mt-0 w-full sm:w-64`}
              />
              <button type="submit" className={actionStyle("secondary")}><Search aria-hidden="true" className="size-4" /> Search</button>
              {search && (
                <Link href={{ pathname: rosterPath, query: { cycleId: currentCycle?.id, sort: levelSort } }} className={actionStyle("secondary")}>Clear search</Link>
              )}
            </form>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-100">
                <th className="py-3 px-4" scope="col" aria-sort={levelSort ? undefined : "ascending"}>
                  <Link href={{ pathname: rosterPath, query: rosterQuery }} className="inline-flex items-center gap-1 hover:text-slate-900 focus-visible:underline" aria-label="Sort by student name A to Z">
                    Student Name {levelSort ? <ArrowUpDown aria-hidden="true" className="size-3" /> : <ArrowUp aria-hidden="true" className="size-3" />}
                  </Link>
                </th>
                <th className="py-3 px-4">Matriculation No.</th>
                <th className="py-3 px-4" scope="col" aria-sort={levelSort === "level-asc" ? "ascending" : levelSort === "level-desc" ? "descending" : undefined}>
                  <Link
                    href={{ pathname: rosterPath, query: { ...rosterQuery, sort: levelSort === "level-asc" ? "level-desc" : "level-asc" } }}
                    className="inline-flex items-center gap-1 hover:text-slate-900 focus-visible:underline"
                    aria-label={levelSort === "level-asc" ? "Sort by level, highest first" : "Sort by level, lowest first"}
                  >
                    Level / Specialty <LevelSortIcon aria-hidden="true" className="size-3" />
                  </Link>
                </th>
                <th className="py-3 px-4">Location Pref</th>
                <th className="py-3 px-4">Assigned Placement</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    {search && students.length > 0 ? "No students match your search." : currentCycle ? "No students enrolled in this cycle yet." : "Set up a practicum cycle to enroll students."}
                  </td>
                </tr>
              ) : (
                visibleStudents.map((student) => {
                  const hasAllocation = !!student.allocation;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {student.person.firstName} {student.person.lastName}
                        <div className="text-[11px] text-slate-400 font-normal">
                          {student.person.email}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                        {student.matricNumber}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="font-semibold text-slate-800">{student.level}</span>
                        <div className="text-[11px] text-slate-500">{student.specialty}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {student.locationPref ?? "Not provided"}
                      </td>
                      <td className="py-3.5 px-4">
                        {hasAllocation ? (
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                              {student.allocation?.hostOrg.name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Sup: {student.allocation?.fieldSupervisor?.firstName ?? "Pending"}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unallocated</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`inline-block font-bold text-[10px] uppercase px-2 py-0.5 rounded-full ${
                            hasAllocation
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {hasAllocation ? "Allocated" : "Pending Match"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
