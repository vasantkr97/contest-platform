import type { Request, Response } from "express";
import { loginSchema, signupSchema } from "../zod";
import { prisma } from "../db";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken"
import "dotenv/config"

const JWT_SECRET = process.env.JWT_SECRET || "vasanth"

export const signup = async (req: Request, res: Response) => {
    const validate = signupSchema.safeParse(req.body)

    if (!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        })
    }

    const { name, email, password, role } = validate.data;

    try {
        const existingUser = await prisma.user.findFirst({
            where: { 
                email
            }
        })

        if (existingUser) {
            return res.status(400).json({
                success: false,
                data: null,
                error: "EMAIL_ALREADY_EXISTS"
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: role === "creator" ? "creator" : "contestee"
            }
        })

        return res.status(201).json({
            success: true,
            data: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            },
            error: null
        })

    } catch (error) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        })
    }
}

export const login = async (req: Request, res: Response) => {
    const validate = loginSchema.safeParse(req.body)

    if(!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        })
    }

    const { email, password } = validate.data

    try {
        const existingUser = await prisma.user.findFirst({
            where: {
                email
            }
        })

        if (!existingUser) {
            throw new Error("INVALID_CREDENTIALS")
        }

        const checkPassword = await bcrypt.compare(password, existingUser.password)

        if (!checkPassword) {
            throw new Error("INVALID_CREDENTIALS")
        }

        const token = jwt.sign({ userId: existingUser.id, role: existingUser.role }, JWT_SECRET)

        return res.status(200).json({
            success: true,
            data: {
                "token": token
            },
            error: null
        });

    } catch (error: any) {
        if (error.message === "INVALID_CREDENTIALS") {
            return res.status(401).json({
                success: false,
                data: null,
                error: "INVALID_CREDENTIALS"
            })
        }
    }
}