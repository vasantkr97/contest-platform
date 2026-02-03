import type { Request, Response } from "express";
import { createDsaContestSchema, createmcqContestSchema, mcqSubmitSchema } from "../zod";
import { prisma } from "../db";
import { handleError } from "../utils/errors";


export const createmcqContest = async (req: Request, res: Response) => {
    const validate = createmcqContestSchema.safeParse(req.body);
    const { contestId } = req.params as { contestId: string }

    try {
        if (!validate.success) {
            throw new Error("INVALID_REQUEST")
        }
        const contest = await prisma.contests.findFirst({
            where: {
                id: contestId
            }
        })

        if (!contest) {
            throw new Error("CONTEST_NOT_FOUND")
        }

        const { questionText, options, correctOptionIndex, points } = validate.data

        if (correctOptionIndex < 0 || correctOptionIndex > options.length || options.length == 0) {
            throw new Error("INVALID_REQUEST")
        }

        const createmcqs = await prisma.mcq_question.create({
            data: {
                contest_id: contestId,
                question_text: questionText,
                options: options,
                correct_option_index: correctOptionIndex,
                points: points
            }
        })

        return res.status(201).json({
            success: true,
            data: {
                id: createmcqs.id,
                contestId: createmcqs.contest_id
            },
            error: null
        })
    } catch (error: any) {
        return handleError(res, error)
    }
}




export const createDsaContest = async (req: Request, res: Response) => {
    const validate = createDsaContestSchema.safeParse(req.body)
    const { contestId } = req.params as { contestId: string }

    try {
        if (!validate.success) {
            throw new Error("INVALID_REQUEST")
        }

        const contest = await prisma.contests.findFirst({
            where: {
                id: contestId
            }
        })

        if (!contest) {
            throw new Error("CONTEST_NOT_FOUND")
        }

        const { title, description, tags, points, timeLimit, memoryLimit, testCases } = validate.data

        if (testCases.length === 0) {
            throw new Error("INVALID_REQUEST")
        }

        const createDsaProblem = await prisma.dsa_problem.create({
            data: {
                title: title,
                description: description,
                contest_id: contestId,
                tags: tags,
                points: points,
                time_limit: timeLimit,
                memory_limit: memoryLimit,
                test_cases: {
                    create: testCases.map(
                        ({ input, expectedOutput, isHidden }) =>
                        ({
                            input: input,
                            expected_output: expectedOutput,
                            is_hidden: isHidden
                        })
                    ),
                }
            }
        })

        return res.status(201).json({
            success: true,
            data: {
                id: createDsaProblem.id,
                contestId: contestId
            },
            error: null
        })

    } catch (error: any) {
        return handleError(res, error)
    }
}
