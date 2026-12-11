import { Score } from "../models/Score.js";

export const submitController = async (req, res) => {
    try {
        const { students, group } = req.body;
        // 🔴 ROLE CHECK
        if (!req.judgeId) {
            return res.status(403).json({
                status: "error",
                message: "Access denied: Only judges can submit scores"
            });
        }
        const judgeId = req.judgeId;

        // ✅ validations
        if (!group) {
            return res.status(400).json({
                status: "error",
                message: "Group required"
            });
        }

        if (!students || students.length === 0) {
            return res.status(400).json({
                status: "error",
                message: "No students data"
            });
        }

        // 🧠 helper
        const calculatePoseTotal = (pose) => {
            return Object.entries(pose)
                .filter(([_, val]) => typeof val === "number")
                .reduce((sum, [_, val]) => sum + val, 0);
        };

        const results = [];
        const duplicates = [];

        for (let s of students) {
            const { studentId, poseScores } = s;

            if (!studentId || !poseScores) continue;

            // 🔒 duplicate check
            const exists = await Score.findOne({ judgeId, studentId, group });

            if (exists) {
                duplicates.push(studentId);
                continue;
            }

            const poseScoresWithTotal = poseScores.map(pose => {
                const isDrop = pose.drop === true;

                if (isDrop) {
                    return {
                        ...pose,
                        drop: true,
                        poseTotal: 0
                    };
                }

                const poseTotal = calculatePoseTotal(pose);

                return {
                    ...pose,
                    drop: false,
                    poseTotal
                };
            });

            const finalTotal = poseScoresWithTotal.reduce(
                (sum, p) => sum + p.poseTotal,
                0
            );

            const score = new Score({
                judgeId,
                studentId,
                group,
                poseScores: poseScoresWithTotal,
                finalTotal
            });

            await score.save();

            results.push({
                studentId,
                finalTotal
            });
        }

        // 🎯 RESPONSE (important)
        res.json({
            status: "success",
            message: "Bulk scoring completed",
            saved: results,
            duplicates: duplicates
        });

    } catch (err) {
        console.error("Bulk Save Error:", err);
        res.status(500).json({
            status: "error",
            message: "Bulk save failed"
        });
    }
}

export const resetScores=async (req, res) => {
    try {
        await Score.deleteMany({});
        res.json({
            message: "All scores are deleted succesfully",
            status: "success"
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Error resetting scores" });
    }
}