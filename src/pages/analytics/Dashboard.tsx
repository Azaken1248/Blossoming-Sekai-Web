import React, { useState } from "react";
import AccessNotice from "../../components/AccessNotice";
import { ControlPanel } from "../../components/ControlPanel";
import Navbar from "../../components/Navbar";
import { SITE_NAV } from "../../components/navItems";
import { useAsync } from "../../hooks/useAsync";
import { getAll, getData, getPage, refusalOf, type Page, type Refusal } from "../../lib/api";
import {
  filterMembers,
  hiatusPlan,
  matchesSearch,
  memberTotals,
  statsPlan,
  strikeBucketsPlan,
  strikeRiskPlan,
  strikeSpreadPlan,
  taskRiskPlan,
  taskTotals,
  type ChartPlan,
  type MemberTotals,
  type TaskTotals,
} from "../../lib/insights";
import { formatDate } from "../../lib/format";
import type { Assignment, GroupStat, Member } from "../../lib/types";
import { ChartAnalysis, type ChartTab } from "./sections/ChartAnalysis";
import { DataTable } from "./sections/DataTable";
import { StatsGrid } from "./sections/StatsGrid";

const MEMBERS_PATH = "/analytics/users?limit=200";

type Mode = "assignments" | "users";

interface Filters {
  readonly status: string;
  readonly taskType: string;
  readonly hasExtended: string;
  readonly isOnHiatus: string;
  readonly hasStrikes: string;
  readonly sort: string;
}

const NO_FILTERS: Filters = { status: "", taskType: "", hasExtended: "", isOnHiatus: "", hasStrikes: "", sort: "-createdAt" };

const EMPTY_TASK_TOTALS: TaskTotals = { totalTasks: 0, totalExtensions: 0, completionRate: "0%" };
const EMPTY_MEMBER_TOTALS: MemberTotals = { activeMembers: 0, cleanRecords: 0, usersOnHiatus: 0, totalStrikes: 0 };

const SEPARATOR = "|";

const loadPlan = async (key: string): Promise<ChartPlan> => {
  const [mode, tab, groupBy = ""] = key.split(SEPARATOR);
  if (mode === "assignments") {
    if (tab === "predictor") {
      return taskRiskPlan(await getAll<Assignment>("/analytics/assignments?status=PENDING&limit=200"), new Date());
    }
    const stats = await getData<GroupStat[]>(`/analytics/stats?groupBy=${encodeURIComponent(groupBy)}`);
    return statsPlan(stats, tab === "extensions" ? "extensions" : "distribution");
  }
  const members = await getAll<Member>(MEMBERS_PATH);
  if (tab === "predictor") return strikeRiskPlan(members);
  if (tab === "extensions") return strikeSpreadPlan(members);
  return groupBy === "hiatus" ? hiatusPlan(members) : strikeBucketsPlan(members);
};

const taskQuery = (filters: Filters) => {
  const query = new URLSearchParams();
  for (const name of ["status", "taskType", "hasExtended", "sort"] as const) {
    if (filters[name]) query.append(name, filters[name]);
  }
  query.append("limit", "100");
  return `/analytics/assignments?${query.toString()}`;
};

const taskText = (task: Assignment) =>
  `${task.taskType ?? ""} ${task.roleName ?? ""} ${task.userId?.username ?? task.discordUserId ?? ""} ${task.status ?? ""} ${formatDate(task.deadline)}`;

const memberText = (member: Member) =>
  `${member.username ?? ""} ${member.discordId} ${member.strikes ?? 0} ${member.isOnHiatus ? "hiatus" : "active"}`;

interface TaskBundle {
  readonly path: string;
  readonly page: Page<Assignment>;
  readonly memberCount: number;
  readonly totals: TaskTotals;
}

const VERSION = "#";

const loadTaskBundle = async (key: string): Promise<TaskBundle> => {
  const applied = JSON.parse(key.slice(0, key.lastIndexOf(VERSION))) as Filters;
  const path = taskQuery(applied);
  const [page, everyone, stats] = await Promise.all([
    getPage<Assignment>(path),
    getAll<Member>(MEMBERS_PATH),
    getData<GroupStat[]>("/analytics/stats?groupBy=status"),
  ]);
  return { path, page, memberCount: everyone.length, totals: taskTotals(stats) };
};

const loadEveryone = () => getAll<Member>(MEMBERS_PATH);

interface More {
  readonly key: string;
  readonly items: readonly Assignment[];
  readonly next: string | null;
}

const Dashboard = () => {
  const [mode, setMode] = useState<Mode>("assignments");
  const [chartTab, setChartTab] = useState<ChartTab>("distribution");
  const [groupBy, setGroupBy] = useState("status");
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [applied, setApplied] = useState<Filters>(NO_FILTERS);
  const [version, setVersion] = useState(0);
  const [more, setMore] = useState<More | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const isTasks = mode === "assignments";
  const taskKey = isTasks ? `${JSON.stringify(applied)}${VERSION}${version}` : null;
  const taskData = useAsync(taskKey, loadTaskBundle);
  const memberData = useAsync(isTasks ? null : `members${VERSION}${version}`, loadEveryone);
  const plan = useAsync([mode, chartTab, groupBy, version].join(SEPARATOR), loadPlan);

  const error = taskData.error ?? memberData.error;
  const refusal: Refusal | null = refusalOf(error);
  const isLoading = taskData.loading || memberData.loading;

  const extra = more && more.key === taskKey ? more : null;
  const tasks = [...(taskData.data?.page.items ?? []), ...(extra?.items ?? [])];
  const nextCursor = extra ? extra.next : (taskData.data?.page.next ?? null);
  const everyone = memberData.data ?? [];

  const taskStats = taskData.data?.totals ?? EMPTY_TASK_TOTALS;
  const memberStats: MemberTotals = isTasks
    ? { ...EMPTY_MEMBER_TOTALS, activeMembers: taskData.data?.memberCount ?? 0 }
    : memberTotals(everyone);

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setChartTab("distribution");
    setGroupBy(next === "assignments" ? "status" : "hiatus");
    setSearchTerm("");
  };

  const loadMoreTasks = async () => {
    if (!nextCursor || !taskData.data || !taskKey) return;
    setIsLoadingMore(true);
    try {
      const page = await getPage<Assignment>(taskData.data.path, nextCursor);
      setMore({ key: taskKey, items: [...(extra?.items ?? []), ...page.items], next: page.next });
    } catch (loadError) {
      console.error(loadError);
    }
    setIsLoadingMore(false);
  };

  const handleFilterChange = (event: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = event.target;
    setFilters((before) => ({ ...before, [name]: value }));
  };

  const shownTasks = tasks.filter((task) => matchesSearch(taskText(task), searchTerm));
  const shownRoster = filterMembers(everyone, applied).filter((member) => matchesSearch(memberText(member), searchTerm));

  return (
    <>
      <Navbar title="Sekai Analytics" mobileTitle="Analytics" items={SITE_NAV} />

      {refusal ? (
        <main className="px-4">
          <AccessNotice refusal={refusal} />
        </main>
      ) : error ? (
        <main className="flex min-h-[60vh] items-center justify-center px-4 text-center text-(--ctp-subtext0)">
          <p>
            <i className="fa-solid fa-plug-circle-xmark mr-2" aria-hidden="true"></i>
            Analytics could not be loaded. Please try again.
          </p>
        </main>
      ) : (
        <main className="mx-auto grid w-full max-w-350 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-8">
          <ControlPanel>
            <ControlPanel.ModeSwitcher
              active={mode}
              onChange={(id) => switchMode(id === "users" ? "users" : "assignments")}
              modes={[
                { id: "assignments", label: "Tasks", icon: "fa-solid fa-list-check" },
                { id: "users", label: "Users", icon: "fa-solid fa-users" },
              ]}
            />

            <ControlPanel.Header icon="fa-solid fa-sliders" title="Miku's Filters" />

            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                setApplied(filters);
              }}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {isTasks ? (
                  <>
                    <ControlPanel.FormGroup label="Task Status">
                      <ControlPanel.Select name="status" value={filters.status} onChange={handleFilterChange}>
                        <option value="">All Statuses</option>
                        <option value="PENDING">Pending</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="LATE">Late</option>
                        <option value="EXCUSED">Excused</option>
                      </ControlPanel.Select>
                    </ControlPanel.FormGroup>
                    <ControlPanel.FormGroup label="Task Type (Exact)">
                      <ControlPanel.Input
                        type="text"
                        name="taskType"
                        value={filters.taskType}
                        onChange={handleFilterChange}
                        placeholder="e.g. ART, MIXING"
                      />
                    </ControlPanel.FormGroup>
                    <ControlPanel.FormGroup label="Has Extended?">
                      <ControlPanel.Select name="hasExtended" value={filters.hasExtended} onChange={handleFilterChange}>
                        <option value="">Any</option>
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </ControlPanel.Select>
                    </ControlPanel.FormGroup>
                  </>
                ) : (
                  <>
                    <ControlPanel.FormGroup label="Hiatus Status">
                      <ControlPanel.Select name="isOnHiatus" value={filters.isOnHiatus} onChange={handleFilterChange}>
                        <option value="">Any</option>
                        <option value="true">On Hiatus</option>
                        <option value="false">Active</option>
                      </ControlPanel.Select>
                    </ControlPanel.FormGroup>
                    <ControlPanel.FormGroup label="Has Strikes?">
                      <ControlPanel.Select name="hasStrikes" value={filters.hasStrikes} onChange={handleFilterChange}>
                        <option value="">Any</option>
                        <option value="yes">Yes (&gt; 0)</option>
                        <option value="no">No (Clean)</option>
                      </ControlPanel.Select>
                    </ControlPanel.FormGroup>
                  </>
                )}

                <ControlPanel.FormGroup label="Sort By">
                  <ControlPanel.Select name="sort" value={filters.sort} onChange={handleFilterChange}>
                    <option value="-createdAt">Newest First</option>
                    <option value="createdAt">Oldest First</option>
                  </ControlPanel.Select>
                </ControlPanel.FormGroup>
              </div>

              <div className="mt-2 flex flex-col gap-3">
                <ControlPanel.Button type="submit" variant="primary" icon="fa-solid fa-magnifying-glass">
                  Apply Filters
                </ControlPanel.Button>
                <ControlPanel.Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setFilters(NO_FILTERS);
                    setApplied(NO_FILTERS);
                  }}
                >
                  Reset
                </ControlPanel.Button>
              </div>
            </form>
          </ControlPanel>

          {isLoading ? (
            <div className="flex min-h-[50vh] items-center justify-center">
              <div className="text-center">
                <i className="fa-solid fa-spinner fa-spin mb-4 block text-4xl text-(--miku-primary)"></i>
                <p className="text-lg text-(--ctp-subtext0)">Miku is loading your data...</p>
              </div>
            </div>
          ) : (
            <div className="flex min-w-0 flex-col gap-6 lg:gap-8">
              <StatsGrid isTasks={isTasks} stats={{ ...taskStats, ...memberStats }} />

              <ChartAnalysis
                isTasks={isTasks}
                chartTab={chartTab}
                setChartTab={setChartTab}
                groupBy={groupBy}
                setGroupBy={setGroupBy}
                plan={plan.data}
                onRefresh={() => setVersion((current) => current + 1)}
              />

              {isTasks ? (
                <DataTable
                  mode="assignments"
                  rows={shownTasks}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  hasMore={nextCursor !== null}
                  isLoadingMore={isLoadingMore}
                  onLoadMore={() => void loadMoreTasks()}
                />
              ) : (
                <DataTable mode="users" rows={shownRoster} searchTerm={searchTerm} onSearchChange={setSearchTerm} />
              )}
            </div>
          )}
        </main>
      )}
    </>
  );
};

export default Dashboard;
