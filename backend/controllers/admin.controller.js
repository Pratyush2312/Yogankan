import { Score } from "../models/Score.js";

export const updateScores = async (req, res) => {
    try {
        const { judgeId, studentId, group, poseIndex, updatedPose } = req.body;

        const record = await Score.findOne({ judgeId, studentId, group });
        if (!record) {
            return res.json({ status: "error", message: "Record not found" });
        }

        const poseTotal = Object.values(updatedPose)
            .filter(v => typeof v === "number")
            .reduce((a, b) => a + b, 0);

        updatedPose.poseTotal = poseTotal;

        record.poseScores.set(poseIndex, updatedPose);

        record.finalTotal = record.poseScores.reduce(
            (sum, p) => sum + (p.poseTotal || 0),
            0
        );

        await record.save();

        res.json({
            status: "success",
            message: "Pose updated successfully",
            poseTotal,
            finalTotal: record.finalTotal
        });

    } catch (err) {
        res.status(500).json({ status: "error", message: err.message });
    }
}

export const logoutController = (req, res) => {
    res.clearCookie("token", {
        sameSite: "lax",
        secure: false
    })
    res.json(
        { status: "logged out" }
    )
}

export const getPoseScores = async (req, res) => {
    try {
        const { group, studentId, judgeId, poseIndex } = req.params;

        const index = Number(poseIndex);
        const id = Number(studentId);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index > 4 ||
            !Number.isSafeInteger(id) ||
            id <= 0
        ) {
            return res.status(400).json({
                status: "error",
                message: "Invalid student ID or pose index"
            });
        }

        const score = await Score.findOne({
            group,
            studentId: id,
            judgeId
        });

        if (!score) {
            return res.status(404).json({
                status: "error",
                message: "No scoring record found"
            });
        }

        const pose = score.poseScores[index];

        if (!pose) {
            return res.status(404).json({
                status: "error",
                message: "Pose not found"
            });
        }

        return res.status(200).json({
            status: "success",
            pose
        });

    } catch (err) {
        console.error("Fetch Pose Error:", err);

        return res.status(500).json({
            status: "error",
            message: "Failed to fetch pose scores"
        });
    }
};