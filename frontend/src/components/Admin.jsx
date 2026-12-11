import { useState } from "react";
import toast from "react-hot-toast";
import PageWrapper from "./PageWrapper";
import Edit from "./Edit";
import { useNavigate } from "react-router";
import {
  FiDownload,
  FiLogOut,
  FiSearch,
  FiEdit2,
  FiUsers,
  FiRefreshCw,
  FiAlertTriangle,
  FiX,
} from "react-icons/fi";

const grp = ["A", "B", "C", "D", "E", "F", "G", "H", "P", "R", "YD"];

const URL = import.meta.env.VITE_BACKEND_URL;

const tabs = [
  { id: "search", label: "Student Results", icon: FiSearch },
  { id: "all", label: "Leaderboard", icon: FiUsers },
  { id: "edit", label: "Edit Scores", icon: FiEdit2 },
];

const Admin = () => {
  const [StudentId, setStudentId] = useState("");
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("search");
  const [allResults, setAllResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [group, setGroup] = useState("");
  const [leaderboardGroup, setLeaderboardGroup] = useState("");

  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const res = await fetch(`${URL}/admin/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Logout failed");
      }

      toast.success("Logged out successfully");
      navigate("/admin", { replace: true });
    } catch (err) {
      toast.error("Logout failed");
      console.error(err);
    }
  };

  const handleReset = async () => {
    if (resetting) return;

    setResetting(true);

    try {
      const res = await fetch(`${URL}/scores/reset`, {
        credentials: "include",
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Reset failed");
      }

      toast.success("Database reset successfully");

      setResult(null);
      setAllResults([]);
      setShowModal(false);
    } catch (err) {
      toast.error(err.message || "Error resetting database");
    } finally {
      setResetting(false);
    }
  };

  const fetchResults = async () => {
    if (loading) return;

    if (!StudentId.trim()) {
      toast.error("Please enter Student ID");
      return;
    }

    if (!group) {
      toast.error("Please select a group");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(
        `${URL}/results/${encodeURIComponent(group)}/${encodeURIComponent(StudentId.trim())}`,
        {
          credentials: "include",
        },
      );

      const data = await res.json();

      if (!res.ok || data.status === "error") {
        throw new Error(data.message || "Result not found");
      }

      setResult(data);
      toast.success("Student result fetched");
    } catch (err) {
      toast.error(err.message || "Error fetching results");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllResults = async (selectedGroup) => {
    setAllResults([]);

    if (!selectedGroup) return;

    setLoading(true);

    try {
      const res = await fetch(
        `${URL}/results/students/${encodeURIComponent(selectedGroup)}`,
        {
          credentials: "include",
        },
      );

      const data = await res.json();

      if (!res.ok || !Array.isArray(data)) {
        throw new Error(data.message || "Error fetching results");
      }

      const sortedResults = [...data].sort(
        (a, b) => b.totalScore - a.totalScore,
      );

      setAllResults(sortedResults);
    } catch (err) {
      toast.error(err.message || "Error fetching results");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    window.open(`${URL}/export`, "_blank", "noopener,noreferrer");
  };

  const inputClass =
    "w-full h-11 rounded-md border border-[#D6DDD1] bg-white px-3 text-sm text-[#263C2D] outline-none focus:border-[#356B46] focus:ring-2 focus:ring-[#356B46]/10";

  const primaryButton =
    "inline-flex items-center justify-center gap-2 rounded-md bg-[#285C3C] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E492F] disabled:cursor-not-allowed disabled:opacity-50";

  const secondaryButton =
    "inline-flex items-center justify-center gap-2 rounded-md border border-[#D6DDD1] bg-white px-4 py-2.5 text-sm font-medium text-[#285C3C] transition-colors hover:bg-[#EEF2E9] disabled:opacity-50";

  return (
    <PageWrapper>
      <div className="min-h-screen bg-[#FAF3E0] text-[#263C2D]">
        {/* HEADER */}
        <header className="border-b border-[#DEDCCD] bg-[#FFFDF7]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-4 py-5 sm:px-8">
            <div>
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#285C3C]">
                Yogankan
              </h1>

              <p className="mt-1 text-xs text-[#737D70]">
                Competition Administration
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={handleExport} className={secondaryButton}>
                <FiDownload size={16} />
                Export Data
              </button>

              <button onClick={handleLogout} className={secondaryButton}>
                <FiLogOut size={16} />
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* MAIN CONTENT */}
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
          {/* PAGE TITLE */}
          <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-widest text-[#737D70]">
                Administration
              </p>

              <h2 className="font-serif text-3xl font-semibold text-[#285C3C] sm:text-4xl">
                Competition Results
              </h2>

              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#737D70]">
                Review student performances, manage scores and monitor
                group-wise results.
              </p>
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-transparent px-4 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50">
              <FiRefreshCw size={15} />
              Reset Scores
            </button>
          </div>

          {/* TAB NAVIGATION */}
          <nav
            aria-label="Admin navigation"
            className="mb-7 flex gap-5 overflow-x-auto border-b border-[#D6D8C9] sm:gap-8">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                disabled={loading}
                onClick={() => setActiveTab(id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-1 pb-4 text-sm font-medium transition-colors disabled:opacity-60 ${
                  activeTab === id
                    ? "border-[#285C3C] text-[#285C3C]"
                    : "border-transparent text-[#737D70] hover:text-[#285C3C]"
                }`}>
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>

          {/* STUDENT SEARCH */}
          {activeTab === "search" && (
            <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
              {/* SEARCH FORM */}
              <section className="rounded-lg border border-[#DEDCCD] bg-white">
                <div className="border-b border-[#E8E9E1] px-5 py-5">
                  <h3 className="text-lg font-semibold">Find a student</h3>

                  <p className="mt-1 text-sm text-[#737D70]">
                    Search by group and student ID.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchResults();
                  }}
                  className="flex flex-col gap-5 p-5">
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="student-group"
                      className="text-sm font-medium">
                      Group
                    </label>

                    <select
                      id="student-group"
                      value={group}
                      disabled={loading}
                      onChange={(e) => {
                        setGroup(e.target.value);
                        setResult(null);
                      }}
                      className={inputClass}>
                      <option value="">Select group</option>

                      {grp.map((g) => (
                        <option key={g} value={g}>
                          Group {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="student-id" className="text-sm font-medium">
                      Student ID
                    </label>

                    <input
                      id="student-id"
                      type="text"
                      inputMode="numeric"
                      value={StudentId}
                      disabled={loading}
                      placeholder="Enter student ID"
                      onChange={(e) => {
                        setStudentId(e.target.value);
                        setResult(null);
                      }}
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={primaryButton}>
                    {loading ? (
                      <FiRefreshCw size={16} className="animate-spin" />
                    ) : (
                      <FiSearch size={16} />
                    )}

                    {loading ? "Searching..." : "Find Result"}
                  </button>
                </form>
              </section>

              {/* RESULT SECTION */}
              <section className="min-h-[340px] rounded-lg border border-[#DEDCCD] bg-white">
                <div className="border-b border-[#E8E9E1] px-6 py-5">
                  <h3 className="text-lg font-semibold">Student Result</h3>

                  <p className="mt-1 text-sm text-[#737D70]">
                    Individual judge scores and combined total.
                  </p>
                </div>

                {loading ? (
                  <div className="flex min-h-[260px] flex-col items-center justify-center gap-3">
                    <FiRefreshCw
                      size={24}
                      className="animate-spin text-[#285C3C]"
                    />

                    <p className="text-sm text-[#737D70]">
                      Fetching student result...
                    </p>
                  </div>
                ) : result ? (
                  <div className="p-5 sm:p-6">
                    {/* RESULT SUMMARY */}
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-5 rounded-md border border-[#DDE5D8] bg-[#F3F6EF] p-5">
                      <div>
                        <p className="text-xs text-[#737D70]">Student ID</p>

                        <h4 className="mt-1 text-2xl font-semibold">
                          {result.studentId}
                        </h4>

                        <p className="mt-1 text-sm text-[#737D70]">
                          Group {group}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-xs text-[#737D70]">Combined Total</p>

                        <p className="mt-1 text-4xl font-semibold tabular-nums text-[#285C3C]">
                          {result.combinedTotal ?? "—"}
                        </p>
                      </div>
                    </div>

                    {/* JUDGE SCORES */}
                    <div className="overflow-hidden rounded-md border border-[#E8E9E1]">
                      <div className="flex justify-between bg-[#F7F8F4] px-4 py-3 text-xs font-medium uppercase tracking-wide text-[#737D70]">
                        <span>Judge</span>
                        <span>Final Score</span>
                      </div>

                      {result.judgeScores?.length > 0 ? (
                        result.judgeScores.map((entry, index) => (
                          <div
                            key={entry._id || index}
                            className="flex items-center justify-between border-t border-[#E8E9E1] px-4 py-3.5">
                            <span className="text-sm font-medium">
                              Judge {entry.judgeId}
                            </span>

                            <span className="text-sm font-semibold tabular-nums text-[#285C3C]">
                              {entry.finalTotal}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="p-5 text-center text-sm text-[#737D70]">
                          No judge scores available.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-[#EEF2E9] text-[#285C3C]">
                      <FiSearch size={22} />
                    </div>

                    <h4 className="font-medium">No student selected</h4>

                    <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#737D70]">
                      Select a group and enter a student ID to view their
                      competition results.
                    </p>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* LEADERBOARD */}
          {activeTab === "all" && (
            <section className="overflow-hidden rounded-lg border border-[#DEDCCD] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E9E1] p-5 sm:p-6">
                <div>
                  <h3 className="text-xl font-semibold">Group Leaderboard</h3>

                  <p className="mt-1 text-sm text-[#737D70]">
                    Student rankings based on combined scores.
                  </p>
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <select
                    aria-label="Leaderboard group"
                    value={leaderboardGroup}
                    disabled={loading}
                    onChange={(e) => {
                      const value = e.target.value;

                      setLeaderboardGroup(value);
                      fetchAllResults(value);
                    }}
                    className={`${inputClass} sm:w-44`}>
                    <option value="">Select group</option>

                    {grp.map((g) => (
                      <option key={g} value={g}>
                        Group {g}
                      </option>
                    ))}
                  </select>

                  <button
                    aria-label="Refresh leaderboard"
                    title="Refresh leaderboard"
                    disabled={loading || !leaderboardGroup}
                    onClick={() => fetchAllResults(leaderboardGroup)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#D6DDD1] text-[#285C3C] hover:bg-[#EEF2E9] disabled:opacity-40">
                    <FiRefreshCw
                      size={17}
                      className={loading ? "animate-spin" : ""}
                    />
                  </button>
                </div>
              </div>

              {/* LEADERBOARD SUMMARY */}
              {leaderboardGroup && !loading && (
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-[#E8E9E1] bg-[#F7F8F4] px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-xs text-[#737D70]">Selected Group</p>

                    <p className="mt-1 font-semibold">{leaderboardGroup}</p>
                  </div>

                  <div>
                    <p className="text-xs text-[#737D70]">Total Students</p>

                    <p className="mt-1 font-semibold tabular-nums">
                      {allResults.length}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#737D70]">Fully Evaluated</p>

                    <p className="mt-1 font-semibold tabular-nums">
                      {
                        allResults.filter((s) => Number(s.submitted) === 5)
                          .length
                      }
                    </p>
                  </div>
                </div>
              )}

              {loading ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center gap-3">
                  <FiRefreshCw
                    size={24}
                    className="animate-spin text-[#285C3C]"
                  />

                  <p className="text-sm text-[#737D70]">
                    Loading leaderboard...
                  </p>
                </div>
              ) : allResults.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] border-collapse text-left text-sm">
                    <thead className="border-b border-[#E8E9E1] bg-[#F7F8F4]">
                      <tr className="text-xs font-medium uppercase tracking-wide text-[#737D70]">
                        <th className="px-6 py-4">Rank</th>
                        <th className="px-6 py-4">Student ID</th>
                        <th className="px-6 py-4">Total Score</th>
                        <th className="px-6 py-4">Submitted</th>
                        <th className="px-6 py-4">Judges</th>
                      </tr>
                    </thead>

                    <tbody>
                      {allResults.map((s, index) => (
                        <tr
                          key={s.studentId}
                          className="border-b border-[#E8E9E1] transition-colors last:border-b-0 hover:bg-[#F7F8F4]">
                          <td className="px-6 py-4">
                            <span
                              className={`font-semibold tabular-nums ${
                                index === 0
                                  ? "text-[#927329]"
                                  : "text-[#737D70]"
                              }`}>
                              {String(index + 1).padStart(2, "0")}
                            </span>
                          </td>

                          <td className="px-6 py-4 font-medium">
                            {s.studentId}
                          </td>

                          <td className="px-6 py-4 font-semibold tabular-nums text-[#285C3C]">
                            {s.totalScore}
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex gap-1">
                                {Array.from({ length: 5 }, (_, i) => (
                                  <span
                                    key={i}
                                    className={`h-1.5 w-3 rounded-sm ${
                                      i < Number(s.submitted)
                                        ? "bg-[#356B46]"
                                        : "bg-[#E1E5DC]"
                                    }`}
                                  />
                                ))}
                              </div>

                              <span className="text-xs tabular-nums text-[#737D70]">
                                {s.submitted}/5
                              </span>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              {s.judges?.map((j, i) => (
                                <span
                                  key={i}
                                  className="rounded border border-[#DDE5D8] bg-[#F3F6EF] px-2 py-1 text-xs font-medium text-[#285C3C]">
                                  {j}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex min-h-[280px] flex-col items-center justify-center px-6 text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-[#EEF2E9] text-[#285C3C]">
                    <FiUsers size={22} />
                  </div>

                  <h4 className="font-medium">
                    {leaderboardGroup
                      ? "No results available"
                      : "Select a group"}
                  </h4>

                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#737D70]">
                    {leaderboardGroup
                      ? "No student scores are currently available for this group."
                      : "Choose a group to view student rankings and judge submissions."}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* EDIT SCORES */}
          {activeTab === "edit" && (
            <section className="rounded-lg border border-[#DEDCCD] bg-white">
              <div className="border-b border-[#E8E9E1] px-5 py-5 sm:px-6">
                <h3 className="text-xl font-semibold">Edit Scores</h3>

                <p className="mt-1 text-sm text-[#737D70]">
                  Review and modify previously submitted scores.
                </p>
              </div>

              <div className="p-4 sm:p-6">
                <Edit />
              </div>
            </section>
          )}

          {/* FOOTER */}
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-[#DEDCCD] py-5 text-xs text-[#737D70]">
            <span>Yogankan Competition Management</span>

            <span>Administration Portal</span>
          </footer>
        </main>

        {/* RESET CONFIRMATION MODAL */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="reset-title"
              aria-describedby="reset-description"
              className="w-full max-w-md rounded-lg border border-[#DEDCCD] bg-white">
              <div className="flex items-center justify-between border-b border-[#E8E9E1] px-5 py-4">
                <h3 id="reset-title" className="font-semibold">
                  Reset Competition Scores
                </h3>

                <button
                  aria-label="Close confirmation"
                  disabled={resetting}
                  onClick={() => setShowModal(false)}
                  className="rounded p-1 text-[#737D70] hover:bg-gray-100 disabled:opacity-50">
                  <FiX size={20} />
                </button>
              </div>

              <div className="p-5">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-md bg-red-50 text-red-700">
                  <FiAlertTriangle size={22} />
                </div>

                <h4 className="font-semibold text-red-700">
                  This action cannot be undone.
                </h4>

                <p
                  id="reset-description"
                  className="mt-2 text-sm leading-relaxed text-[#737D70]">
                  All submitted scores across every group and judge will be
                  permanently deleted from the database.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E8E9E1] px-5 py-4">
                <button
                  disabled={resetting}
                  onClick={() => setShowModal(false)}
                  className={secondaryButton}>
                  Cancel
                </button>

                <button
                  disabled={resetting}
                  onClick={handleReset}
                  className="flex items-center justify-center gap-2 rounded-md bg-red-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50">
                  {resetting && (
                    <FiRefreshCw size={15} className="animate-spin" />
                  )}

                  {resetting ? "Resetting..." : "Confirm Reset"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default Admin;
