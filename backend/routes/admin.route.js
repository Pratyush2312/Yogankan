import { Router } from 'express';
import { getPoseScores, logoutController, updateScores } from '../controllers/admin.controller.js';
import authMiddleware from '../middleware/authmiddleware.js';
import authorizationMiddleware from '../middleware/authorization.js';

const router = Router();

router.put("/update", authMiddleware, authorizationMiddleware('admin'), updateScores);
router.post("/logout", logoutController);
router.get(
    "/scores/:group/:studentId/:judgeId/:poseIndex",
    authMiddleware,
    authorizationMiddleware("admin"),
    getPoseScores
);

export default router;