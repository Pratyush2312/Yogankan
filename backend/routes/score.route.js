import { Router } from 'express';
import { resetScores, submitController } from '../controllers/score.controller.js';
import authMiddleware from '../middleware/authmiddleware.js';
import authorizationMiddleware from '../middleware/authorization.js';
const router = Router();

router.post("/submit", authMiddleware,authorizationMiddleware('judge'), submitController);
router.delete("/reset", authMiddleware, resetScores);
export default router;