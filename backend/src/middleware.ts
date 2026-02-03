import type { Request, Response, NextFunction } from 'express'
import jwt from "jsonwebtoken"
import dotenv from "dotenv";
import { handleError } from './utils/errors';

dotenv.config()

export interface AuthRequest extends Request {
    user: {
        userId: number;
        role: string;
    }
}

const JWT_SECRET = process.env.JWT_SECRET || "vasanth"

export const authentication = async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization

    if (!header || !header.startsWith("Bearer ")) {
        return handleError(res, new Error("UNAUTHORIZED"))
    }

    const token = header.split(" ")[1]
    console.log("token:", token)

    if (!token) {
        return handleError(res, new Error("UNAUTHORIZED"))
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET)

        if (!decoded) {
            throw new Error("UNAUTHORIZED")
        }

        (req as AuthRequest).user = decoded as { userId: number, role: string }
        next()
    } catch (error: any) {
        return handleError(res, error)
    }
}

export const authorize = (roles: string[]) => (req: Request, res: Response, next: NextFunction) => {

    const user = (req as AuthRequest).user

    if (!user || !roles.includes(user.role)) {
        return handleError(res, new Error("FORBIDDEN"))
    }
    next()
}


