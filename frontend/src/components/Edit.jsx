import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  FiSave,
  FiRefreshCw,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";

const URL = import.meta.env.VITE_BACKEND_URL;

const categories = [
  { key: "accuracy", label: "Accuracy & Alignment", max: 20 },
  { key: "stability", label: "Stability", max: 10 },
  { key: "holdDuration", label: "Hold Duration", max: 10 },
  { key: "aestheticFlow", label: "Aesthetic Flow", max: 10 },
  { key: "facialExpression", label: "Facial Expression", max: 5 },
  { key: "breathControl", label: "Breath Control", max: 5 },
  { key: "mindfulness", label: "Mindfulness / Focus", max: 5 },
  { key: "sequence", label: "Sequence", max: 10 },
  { key: "yogicComposure", label: "Yogic Composure", max: 10 },
  { key: "dressCode", label: "Discipline & Dress Code", max: 5 },
  { key: "overallPerformance", label: "Overall Performance", max: 10 },
];

const groups = ["A", "B", "C", "D", "E", "F", "G", "H", "P", "R", "YD"];

const judges = ["J1", "J2", "J3", "J4", "J5"];

const emptyPose = Object.fromEntries(categories.map(({ key }) => [key, ""]));

const MAX_SCORE = categories.reduce((sum, category) => sum + category.max, 0);

const calculateTotal = (pose) =>
  categories.reduce((sum, { key }) => sum + (Number(pose?.[key]) || 0), 0);

const formatScore = (score) => Number(score.toFixed(2));

const Edit = () => {
  const [group, setGroup] = useState("");
  const [studentId, setStudentId] = useState("");
  const [selectedJudge, setSelectedJudge] = useState("J1");
  const [poseIndex, setPoseIndex] = useState(0);

  const [editedPose, setEditedPose] = useState({ ...emptyPose });
  const [originalPose, setOriginalPose] = useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [loadedKey, setLoadedKey] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const recordKey = `${group}/${studentId}/${selectedJudge}/${poseIndex}`;

  const validSelection =
    Boolean(group) &&
    Boolean(studentId.trim()) &&
    Number.isSafeInteger(Number(studentId)) &&
    Number(studentId) > 0;

  const recordLoaded = loadedKey === recordKey && originalPose !== null;

  const totalScore = calculateTotal(editedPose);

  const originalTotal = calculateTotal(originalPose);

  const scoreDifference = formatScore(totalScore - originalTotal);

  const filledFields = categories.filter(
    ({ key }) => editedPose[key] !== "",
  ).length;

  const changedFields = recordLoaded
    ? categories.filter(({ key }) => editedPose[key] !== originalPose[key])
        .length
    : 0;

  const hasChanges = changedFields > 0;

  const canEdit = recordLoaded && !loading && !saving;

  const validScores = categories.every(({ key, max }) => {
    const value = editedPose[key];

    return value !== "" && Number.isFinite(value) && value >= 0 && value <= max;
  });

  // Fetch existing pose scores from the database
  useEffect(() => {
    setEditedPose({ ...emptyPose });
    setOriginalPose(null);
    setLoadedKey(null);
    setFetchError("");
    setLoading(false);

    if (!validSelection) return;

    const controller = new AbortController();

    setLoading(true);

    const fetchPoseScores = async () => {
      try {
        const res = await fetch(
          `${URL}/admin/scores/${encodeURIComponent(group)}/${Number(studentId)}/${encodeURIComponent(selectedJudge)}/${poseIndex}`,
          {
            method: "GET",
            credentials: "include",
            signal: controller.signal,
          },
        );

        const data = await res.json();

        if (!res.ok || data.status !== "success" || !data.pose) {
          throw new Error(data.message || "Unable to fetch pose scores");
        }

        if (controller.signal.aborted) return;

        const existingPose = Object.fromEntries(
          categories.map(({ key }) => {
            const value = data.pose[key];

            return [
              key,
              value === null || value === undefined || value === ""
                ? ""
                : Number(value),
            ];
          }),
        );

        setOriginalPose(existingPose);
        setEditedPose({ ...existingPose });
        setLoadedKey(recordKey);
      } catch (err) {
        if (!controller.signal.aborted) {
          setFetchError(err.message || "Error fetching existing scores");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    // Avoid making a request on every keystroke
    const timeout = setTimeout(fetchPoseScores, 400);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [
    group,
    studentId,
    selectedJudge,
    poseIndex,
    recordKey,
    validSelection,
    refreshKey,
  ]);

  const handleChange = (field, value) => {
    if (!canEdit) return;

    setEditedPose((prev) => ({
      ...prev,
      [field]: value === "" ? "" : Number(value),
    }));
  };

  const resetFields = () => {
    if (!recordLoaded) return;

    setEditedPose({ ...originalPose });
  };

  const refreshScores = () => {
    if (saving || loading || !validSelection) return;

    if (
      hasChanges &&
      !window.confirm("Discard unsaved changes and reload scores?")
    ) {
      return;
    }

    setLoadedKey(null);
    setRefreshKey((prev) => prev + 1);
  };

  // Prevent accidental loss of unsaved changes
  const changeSelection = (setter, value) => {
    if (saving) return;

    if (hasChanges && !window.confirm("Discard unsaved changes?")) {
      return;
    }

    setLoadedKey(null);
    setter(value);
  };

  const validate = () => {
    if (!validSelection) {
      toast.error("Select a group and enter a valid student ID");
      return false;
    }

    if (!recordLoaded) {
      toast.error("Load the existing scores first");
      return false;
    }

    if (!hasChanges) {
      toast.error("No changes to save");
      return false;
    }

    for (const category of categories) {
      const value = editedPose[category.key];

      if (value === "") {
        toast.error(`Enter score for ${category.label}`);
        return false;
      }

      if (!Number.isFinite(value) || value < 0 || value > category.max) {
        toast.error(`${category.label} must be between 0 and ${category.max}`);
        return false;
      }
    }

    return true;
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (saving || loading || !validate()) return;

    const payload = {
      judgeId: selectedJudge,
      studentId: Number(studentId),
      group,
      poseIndex,
      updatedPose: editedPose,
    };

    setSaving(true);

    try {
      const res = await fetch(`${URL}/admin/update`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Update failed");
      }

      toast.success("Pose updated successfully");

      // Fetch the latest persisted scores from the database
      setLoadedKey(null);
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      toast.error(err.message || "Server error while updating");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "h-11 w-full rounded-md border border-[#D6DDD1] bg-white px-3 text-sm text-[#263C2D] outline-none transition-colors focus:border-[#356B46] focus:ring-2 focus:ring-[#356B46]/10 disabled:opacity-50";

  const labelClass = "text-sm font-medium text-[#263C2D]";

  const secondaryButton =
    "inline-flex items-center justify-center gap-2 rounded-md border border-[#D6DDD1] px-4 py-2.5 text-sm font-medium text-[#285C3C] hover:bg-[#F7F8F4] disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-7 text-[#263C2D]">
      {/* RECORD SELECTION */}
      <section>
        <div className="mb-4">
          <h3 className="font-semibold">Select scoring record</h3>

          <p className="mt-1 text-sm text-[#737D70]">
            Select a student, judge and pose to load existing scores.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* GROUP */}
          <div className="flex flex-col gap-2">
            <label htmlFor="edit-group" className={labelClass}>
              Group
            </label>

            <select
              id="edit-group"
              value={group}
              disabled={saving}
              onChange={(e) => changeSelection(setGroup, e.target.value)}
              className={inputClass}>
              <option value="">Select group</option>

              {groups.map((g) => (
                <option key={g} value={g}>
                  Group {g}
                </option>
              ))}
            </select>
          </div>

          {/* STUDENT ID */}
          <div className="flex flex-col gap-2">
            <label htmlFor="edit-student" className={labelClass}>
              Student ID
            </label>

            <input
              id="edit-student"
              type="number"
              min="1"
              step="1"
              placeholder="Enter student ID"
              value={studentId}
              disabled={saving}
              onChange={(e) => changeSelection(setStudentId, e.target.value)}
              className={inputClass}
            />
          </div>

          {/* JUDGE */}
          <div className="flex flex-col gap-2">
            <label htmlFor="edit-judge" className={labelClass}>
              Judge
            </label>

            <select
              id="edit-judge"
              value={selectedJudge}
              disabled={saving}
              onChange={(e) =>
                changeSelection(setSelectedJudge, e.target.value)
              }
              className={inputClass}>
              {judges.map((j) => (
                <option key={j} value={j}>
                  Judge {j}
                </option>
              ))}
            </select>
          </div>

          {/* POSE */}
          <div className="flex flex-col gap-2">
            <label htmlFor="edit-pose" className={labelClass}>
              Pose
            </label>

            <select
              id="edit-pose"
              value={poseIndex}
              disabled={saving}
              onChange={(e) =>
                changeSelection(setPoseIndex, Number(e.target.value))
              }
              className={inputClass}>
              {[0, 1, 2, 3, 4].map((i) => (
                <option key={i} value={i}>
                  Pose {i + 1}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="border-t border-[#E8E9E1]" />

      {/* LOADING STATE */}
      {loading && (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-3">
          <FiRefreshCw size={24} className="animate-spin text-[#285C3C]" />

          <p className="text-sm text-[#737D70]">Fetching existing scores...</p>
        </div>
      )}

      {/* ERROR STATE */}
      {!loading && fetchError && (
        <div className="flex min-h-[240px] flex-col items-center justify-center px-5 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-red-50 text-red-700">
            <FiAlertCircle size={24} />
          </div>

          <h3 className="font-semibold">Unable to load scoring record</h3>

          <p className="mt-2 max-w-sm text-sm text-[#737D70]">{fetchError}</p>

          <button
            type="button"
            onClick={refreshScores}
            className={`${secondaryButton} mt-5`}>
            <FiRefreshCw size={15} />
            Try Again
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && !fetchError && !recordLoaded && (
        <div className="flex min-h-[240px] flex-col items-center justify-center px-5 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-[#EEF2E9] text-[#285C3C]">
            <FiAlertCircle size={24} />
          </div>

          <h3 className="font-semibold">No scoring record selected</h3>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#737D70]">
            Select a group and enter a valid student ID. The existing pose
            scores will be loaded automatically.
          </p>
        </div>
      )}

      {/* SCORING SECTION */}
      {recordLoaded && !loading && (
        <>
          <section>
            {/* SECTION HEADER */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold">Scoring criteria</h3>

                <div className="mt-1 flex items-center gap-1.5 text-sm text-[#285C3C]">
                  <FiCheckCircle size={14} />
                  Existing scores loaded from database
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving || !hasChanges}
                  onClick={resetFields}
                  className={secondaryButton}>
                  Restore Original
                </button>

                <button
                  type="button"
                  disabled={saving || loading}
                  onClick={refreshScores}
                  title="Reload scores from database"
                  aria-label="Reload scores from database"
                  className="flex h-10 w-10 items-center justify-center rounded-md border border-[#D6DDD1] text-[#285C3C] hover:bg-[#F7F8F4] disabled:opacity-50">
                  <FiRefreshCw size={16} />
                </button>
              </div>
            </div>

            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
              {/* SCORE TABLE */}
              <div className="overflow-x-auto rounded-md border border-[#E8E9E1]">
                <table className="w-full min-w-[460px] border-collapse text-left">
                  <thead className="border-b border-[#E8E9E1] bg-[#F7F8F4]">
                    <tr className="text-xs font-medium text-[#737D70]">
                      <th className="px-4 py-3">Criterion</th>

                      <th className="w-16 px-2 py-3 text-center">Max</th>

                      <th className="w-20 px-2 py-3 text-center">Original</th>

                      <th className="w-24 px-3 py-3 text-center">Revised</th>
                    </tr>
                  </thead>

                  <tbody>
                    {categories.map((cat, index) => {
                      const value = editedPose[cat.key];

                      const changed = value !== originalPose[cat.key];

                      const invalid =
                        value === "" ||
                        !Number.isFinite(value) ||
                        value < 0 ||
                        value > cat.max;

                      return (
                        <tr
                          key={cat.key}
                          className={`border-b border-[#E8E9E1] last:border-b-0 ${
                            changed ? "bg-[#F3F6EF]" : "bg-white"
                          }`}>
                          {/* CRITERION */}
                          <td className="px-4 py-3">
                            <label
                              htmlFor={`score-${cat.key}`}
                              className="flex items-center gap-3 text-sm">
                              <span className="hidden text-xs tabular-nums text-[#929B8F] sm:inline">
                                {String(index + 1).padStart(2, "0")}
                              </span>

                              <span>{cat.label}</span>
                            </label>
                          </td>

                          {/* MAX SCORE */}
                          <td className="px-2 py-3 text-center text-sm tabular-nums text-[#737D70]">
                            {cat.max}
                          </td>

                          {/* ORIGINAL DATABASE SCORE */}
                          <td className="px-2 py-3 text-center text-sm tabular-nums text-[#737D70]">
                            {originalPose[cat.key] === ""
                              ? "—"
                              : originalPose[cat.key]}
                          </td>

                          {/* REVISED SCORE */}
                          <td className="px-3 py-3">
                            <input
                              id={`score-${cat.key}`}
                              type="number"
                              min={0}
                              max={cat.max}
                              step="any"
                              placeholder="—"
                              value={value}
                              disabled={!canEdit}
                              aria-invalid={invalid}
                              onChange={(e) =>
                                handleChange(cat.key, e.target.value)
                              }
                              className={`h-9 w-full rounded-md border bg-white px-2 text-center text-sm tabular-nums outline-none disabled:opacity-50 ${
                                invalid
                                  ? "border-red-400 text-red-700 focus:border-red-600"
                                  : changed
                                    ? "border-[#356B46] font-medium text-[#285C3C] focus:ring-2 focus:ring-[#356B46]/10"
                                    : "border-[#D6DDD1] focus:border-[#356B46] focus:ring-2 focus:ring-[#356B46]/10"
                              }`}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>

                  {/* TABLE TOTAL */}
                  <tfoot className="border-t border-[#DDE5D8] bg-[#F3F6EF]">
                    <tr className="text-sm font-semibold">
                      <td className="px-4 py-4">Total Score</td>

                      <td className="px-2 py-4 text-center tabular-nums">
                        {MAX_SCORE}
                      </td>

                      <td className="px-2 py-4 text-center tabular-nums text-[#737D70]">
                        {formatScore(originalTotal)}
                      </td>

                      <td className="px-3 py-4 text-center tabular-nums text-[#285C3C]">
                        {formatScore(totalScore)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* SUMMARY */}
              <aside className="flex flex-col gap-4">
                <div className="rounded-md border border-[#DDE5D8] bg-[#F3F6EF] p-5">
                  <p className="text-sm font-medium text-[#737D70]">
                    Revised Pose Total
                  </p>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-4xl font-semibold tabular-nums tracking-tight text-[#285C3C]">
                      {formatScore(totalScore)}
                    </span>

                    <span className="text-sm text-[#737D70]">
                      / {MAX_SCORE}
                    </span>
                  </div>

                  {/* SCORE PROGRESS */}
                  <div className="mt-4 h-1.5 overflow-hidden rounded-sm bg-[#DDE5D8]">
                    <div
                      className="h-full bg-[#356B46] transition-all"
                      style={{
                        width: `${Math.min(
                          Math.max((totalScore / MAX_SCORE) * 100, 0),
                          100,
                        )}%`,
                      }}
                    />
                  </div>

                  {/* SCORE COMPARISON */}
                  <div className="mt-5 flex flex-col gap-3 border-t border-[#DDE5D8] pt-4 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Original Total</span>

                      <span className="font-medium tabular-nums">
                        {formatScore(originalTotal)}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Difference</span>

                      <span
                        className={`font-semibold tabular-nums ${
                          scoreDifference > 0
                            ? "text-[#285C3C]"
                            : scoreDifference < 0
                              ? "text-red-700"
                              : "text-[#737D70]"
                        }`}>
                        {scoreDifference > 0 ? "+" : ""}
                        {scoreDifference}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Modified Criteria</span>

                      <span className="font-medium tabular-nums">
                        {changedFields}/{categories.length}
                      </span>
                    </div>
                  </div>

                  {/* RECORD DETAILS */}
                  <div className="mt-5 flex flex-col gap-3 border-t border-[#DDE5D8] pt-4 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Group</span>

                      <span className="font-medium">{group}</span>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Student</span>

                      <span className="break-all font-medium">{studentId}</span>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Judge</span>

                      <span className="font-medium">{selectedJudge}</span>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Pose</span>

                      <span className="font-medium">{poseIndex + 1}</span>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-[#737D70]">Criteria Entered</span>

                      <span className="font-medium tabular-nums">
                        {filledFields}/{categories.length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* NOTICE */}
                <div className="flex items-start gap-3 rounded-md border border-[#E5DCC5] bg-[#FFFDF7] p-4">
                  <FiAlertCircle
                    size={17}
                    className="mt-0.5 shrink-0 text-[#927329]"
                  />

                  <p className="text-xs leading-relaxed text-[#737D70]">
                    Modified criteria are highlighted in green. Verify the
                    selected scoring record before saving.
                  </p>
                </div>
              </aside>
            </div>
          </section>

          {/* ACTIONS */}
          <div className="flex flex-col gap-4 border-t border-[#E8E9E1] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-[#737D70]">
              {hasChanges ? (
                <span className="font-medium text-[#285C3C]">
                  {changedFields} unsaved{" "}
                  {changedFields === 1 ? "change" : "changes"}
                </span>
              ) : (
                <span>No unsaved changes</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving || !hasChanges}
                onClick={resetFields}
                className={`${secondaryButton} flex-1 sm:flex-none`}>
                Discard
              </button>

              <button
                type="submit"
                disabled={
                  saving ||
                  loading ||
                  !recordLoaded ||
                  !hasChanges ||
                  !validScores
                }
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#285C3C] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E492F] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none">
                {saving ? (
                  <FiRefreshCw size={16} className="animate-spin" />
                ) : (
                  <FiSave size={16} />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </>
      )}
    </form>
  );
};

export default Edit;
