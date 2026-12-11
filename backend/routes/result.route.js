import { Router } from 'express'
import authMiddleware from '../middleware/authmiddleware.js';
import { exportResults, getAllStudentsResultsController, getResultsByGroupController, getResultsByStudentIdController } from '../controllers/result.controller.js';

const router = Router();

router.get("/students", authMiddleware, getAllStudentsResultsController)
router.get("/export",authMiddleware,exportResults);
router.get("/students/:group", authMiddleware,getResultsByGroupController);
router.get("/:group/:studentId", authMiddleware, getResultsByStudentIdController);

export default router;