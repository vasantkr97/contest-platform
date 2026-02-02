import type { Request, Response } from "express";
import { createContestSchema } from "../zod";
import { prisma } from "../db";
import type { AuthRequest } from "../middleware";

export const createContest = async (req: Request, res: Response) => {
    const validate = createContestSchema.safeParse(req.body)
    const user = (req as AuthRequest).user

    if (!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        })
    }

    const { title, description, startTime, endTime } = validate.data;

    try {
        const newContest = await prisma.contests.create({
            data: {
                title,
                creator_id: user.userId,
                description,
                start_time: startTime,
                end_time: endTime
            }
        })

        return res.status(201).json({
            success: true,
            data: {
                id: newContest.id,
                title: newContest.title,
                description: newContest.description,
                creatorId: newContest.creator_id,
                startTime: newContest.start_time,
                endTime: newContest.end_time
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


export const getContestById = async (req: Request, res: Response) => {
    const { contestId } = req.params as { contestId: string }

    try {
        const contest = await prisma.contests.findFirst({
            where: {
                id: contestId
            },
            include: {
                mcq_questions: true,
                dsa_problems: true
            }
        })

        if (!contest) {
            throw new Error("CONTEST_NOT_FOUND")
        }

        const mcqs = contest.mcq_questions.map(mcq => {
            return {
                id: mcq.id,
                questionText: mcq.question_text,
                options: mcq.options,
                points: mcq.points
            }
        })

        const dsaProblems = contest.dsa_problems.map(dsa => {
            return {
                id: dsa.id,
                title: dsa.title,
                description: dsa.description,
                tags: dsa.tags,
                points: dsa.points,
                timeLimit: dsa.time_limit,
                memoryLimit: dsa.memory_limit
            }
        })

        return res.status(200).json({
            success: true,
            data: {
                id: contest.id,
                title: contest.title,
                description: contest.description,
                startTime: contest.start_time,
                endTime: contest.end_time,
                creatorId: contest.creator_id,
                mcqs: mcqs,
                dsaProblems: dsaProblems
            },
            error: null
        })

    } catch (error: any) {
        if (error.message === "CONTEST_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                data: null,
                error: "CONTEST_NOT_FOUND"
            })
        }
    }
}


export const getDsaProblemById = async (req: Request, res: Response) => {
    const { problemId } = req.params as { problemId: string }

    try {
        const problem = await prisma.dsa_problem.findFirst({
            where: {
                id: problemId
            },
            include: {
                test_cases: true
            }
        })

        if (!problem) {
            throw new Error("PROBLEM_NOT_FOUND")
        };

        const visibleTestCases = problem.test_cases
            .filter(testCase => !testCase.is_hidden)
            .map(testCase => {
                return {
                    input: testCase.input,
                    expectedOutput: testCase.expected_output
                }
            })

        return res.status(200).json({
            success: true,
            data: {
                id: problem.id,
                contestId: problem.contest_id,
                title: problem.title,
                description: problem.description,
                tags: problem.tags,
                points: problem.points,
                timeLimit: problem.time_limit,
                memoryLimit: problem.memory_limit,
                visibleTestCases: visibleTestCases
            },
            error: null
        })
    } catch (error: any) {
        if (error.message === "PROBLEM_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                data: null,
                error: "PROBLEM_NOT_FOUND"
            })
        }
    }
};

