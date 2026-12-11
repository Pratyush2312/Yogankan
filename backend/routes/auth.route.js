import express from 'express'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'
import { Judge } from '../models/Judge.js'
import { Admin } from '../models/Admin.js'
import authMiddleware from '../middleware/authmiddleware.js';
const router = express.Router()
dotenv.config()
const secretKey = process.env.JWT_SECRET
const expiresIn = process.env.JWT_EXPIRES
router.post('/login', async (req, res) => {
    res.clearCookie("token")
    const { judgeId, password } = req.body
    console.log(judgeId);
    const judge = await Judge.findOne({ judgeId })
    console.log(judge)
    if (!judge || judge.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" })
    }

    const token = jwt.sign({ judgeId,role:'judge' }, secretKey, { expiresIn: expiresIn })

    res.cookie("token", token, {
        httpOnly: true,
        sameSite: "none",
        secure: true, 
        maxAge: 24 * 60 * 60 * 1000 
    });

    res.json({
        status: 'success',
        judgeId,
        role: "judge",
    })
})

router.post('/admin/login', async (req, res) => {
    res.clearCookie("token");
    const { adminId, password } = req.body
    console.log(adminId);
    const admin = await Admin.findOne({ adminId })
    if (!admin || admin.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" })
    }
    const token = jwt.sign(
        { adminId, role:'admin' },
        secretKey,
        { expiresIn: expiresIn }
    );
    res.cookie("token", token, {
        httpOnly: true,
        sameSite: "none",
        secure: true,
        maxAge: 24 * 60 * 60 * 1000 
    });
    res.json({
        status: 'success',
        adminId,
        role: "admin",
    })
})

router.get("/me", authMiddleware, (req, res) => {
    return res.status(200).json({
        user: {
            role: req.user.role,
            judgeId: req.user.judgeId,
            adminId: req.user.adminId
        }
    });
});
export default router