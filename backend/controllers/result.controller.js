import { Score } from "../models/Score.js";

export const getResultsByStudentIdController = async (req, res) => {
    try {
        const studentId = Number(req.params.studentId);
        const group = req.params.group;

        const entries = await Score.find({ studentId, group });

        if (!entries || entries.length === 0) {
            return res.json({ message: "No scores found", total: 0 });
        }

        // collect all judge scores
        const scores = entries.map(e => e.finalTotal);

        let combinedTotal = 0;

        if (scores.length > 2) {
            const sorted = [...scores].sort((a, b) => a - b);

            // remove lowest & highest
            const trimmed = sorted.slice(1, -1);

            combinedTotal = trimmed.reduce((sum, v) => sum + v, 0);
        } else {
            // fallback
            combinedTotal = scores.reduce((sum, v) => sum + v, 0);
        }

        const submittedCount = await Score.countDocuments({ studentId, group });

        res.json({
            studentId,
            judgesCount: entries.length,
            judgeScores: entries,
            group,
            combinedTotal,
            submittedCount
        });

    } catch (err) {
        res.status(500).json({ message: "Error fetching results" });
    }
}

export const getAllStudentsResultsController = async (req, res) => {
    try {
        const students = await Score.distinct("studentId");

        students.sort((a, b) => a - b);

        res.json(students);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Error fetching students" });
    }
}

export const getResultsByGroupController = async (req, res) => {
    try {
        const group = req.params.group;

        const data = await Score.find({ group });

        const map = {};

        // group by student
        data.forEach(entry => {
            const id = entry.studentId;

            if (!map[id]) {
                map[id] = {
                    studentId: id,
                    scores: [],        // 🔥 store all judge scores
                    judges: [],
                    submitted: 0
                };
            }

            map[id].scores.push(entry.finalTotal);
            map[id].judges.push(entry.judgeId);
            map[id].submitted += 1;
        });

        // process each student
        let result = Object.values(map).map(s => {
            const sorted = [...s.scores].sort((a, b) => a - b);

            let filtered = sorted;

            // remove lowest & highest
            if (sorted.length > 2) {
                filtered = sorted.slice(1, sorted.length - 1);
            }

            const totalScore = filtered.reduce((sum, v) => sum + v, 0);

            return {
                studentId: s.studentId,
                totalScore,
                judges: s.judges,
                submitted: s.submitted
            };
        });

        // sort leaderboard
        result.sort((a, b) => b.totalScore - a.totalScore);

        // rank assign
        result = result.map((s, i) => ({
            ...s,
            rank: i + 1
        }));

        res.json(result);

    } catch (err) {
        res.status(500).json({ message: "Error fetching leaderboard" });
    }
}

export const exportResults = async (req, res) => {
    try {
        const data = await Score.find({}, { _id: 0, __v: 0 }).lean();

        // GROUP BY student (group + studentId)
        const map = {};

        data.forEach(d => {
            const key = `${d.group}_${d.studentId}`;

            if (!map[key]) {
                map[key] = {
                    studentId: d.studentId,
                    group: d.group,
                    judgeScores: [],
                    entries: []
                };
            }

            map[key].judgeScores.push(d.finalTotal);
            map[key].entries.push(d);
        });

        // FINAL SCORE CALCULATION (drop highest & lowest)
        const finalData = Object.values(map).map(s => {
            const sorted = [...s.judgeScores].sort((a, b) => a - b);

            let filtered = sorted;

            if (sorted.length > 2) {
                filtered = sorted.slice(1, sorted.length - 1);
            }

            const combinedTotal = filtered.reduce((sum, v) => sum + v, 0);

            return {
                ...s,
                combinedTotal
            };
        });

        // CREATE EXCEL
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Yoga Scores");

        // HEADER
        const headers = [
            "Judge ID",
            "Student ID",
            "Group",
            "Total Drops",
            "Final Score (After Drop)"
        ];

        for (let i = 1; i <= 5; i++) {
            headers.push(
                `Pose ${i} Drop`,
                `Pose ${i} Total`,
                `Pose ${i} Accuracy`,
                `Pose ${i} Stability`,
                `Pose ${i} Hold`,
                `Pose ${i} Flow`,
                `Pose ${i} Expression`,
                `Pose ${i} Breath`,
                `Pose ${i} Focus`,
                `Pose ${i} Sequence`,
                `Pose ${i} Composure`,
                `Pose ${i} Dress`,
                `Pose ${i} Overall`
            );
        }

        worksheet.addRow(headers);

        // HEADER STYLE
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true };
        headerRow.alignment = { horizontal: "center" };

        // DATA INSERT
        finalData.forEach(student => {
            student.entries.forEach(d => {
                const poses = d.poseScores || [];

                const row = [
                    d.judgeId || "N/A",
                    d.studentId,
                    d.group,
                    poses.filter(p => p?.drop).length,
                    student.combinedTotal // 🔥 FINAL SCORE FIX
                ];

                for (let i = 0; i < 5; i++) {
                    const pose = poses[i] || {};
                    const isDrop = pose.drop === true;

                    row.push(
                        isDrop ? "Yes" : "No",
                        pose.poseTotal ?? 0,
                        pose.accuracy ?? 0,
                        pose.stability ?? 0,
                        pose.holdDuration ?? 0,
                        pose.aestheticFlow ?? 0,
                        pose.facialExpression ?? 0,
                        pose.breathControl ?? 0,
                        pose.mindfulness ?? 0,
                        pose.sequence ?? 0,
                        pose.yogicComposure ?? 0,
                        pose.dressCode ?? 0,
                        pose.overallPerformance ?? 0
                    );
                }

                const addedRow = worksheet.addRow(row);

                // CONDITIONAL STYLING
                addedRow.eachCell(cell => {
                    if (cell.value === "Yes") {
                        cell.fill = {
                            type: "pattern",
                            pattern: "solid",
                            fgColor: { argb: "FFFF9999" } // red
                        };
                    }

                    if (cell.value === "No") {
                        cell.fill = {
                            type: "pattern",
                            pattern: "solid",
                            fgColor: { argb: "FFCCFFCC" } // light green
                        };
                    }

                    if (typeof cell.value === "number" && cell.value >= 8) {
                        cell.font = { bold: true };
                    }
                });
            });
        });

        // AUTO WIDTH
        worksheet.columns.forEach(col => {
            col.width = 15;
        });

        // FREEZE HEADER
        worksheet.views = [{ state: "frozen", ySplit: 1 }];

        // SEND FILE
        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            "attachment; filename=Yoga_Scoring.xlsx"
        );

        await workbook.xlsx.write(res);
        res.end();

    } catch (err) {
        console.error("Export Error:", err);
        res.status(500).json({ message: "Excel export failed" });
    }
}