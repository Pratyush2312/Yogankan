import { Router } from 'express';
import { logoutController } from '../controllers/judge.controller.js';

const router = Router();

router.post("/logout", logoutController);

export default router;