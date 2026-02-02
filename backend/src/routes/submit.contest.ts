import type { Request, Response } from "express";
import { prisma } from "../db";
import type { AuthRequest } from "../middleware";
import { dsaSubmitSchema, mcqSubmitSchema } from "../zod";
import { executeCode } from "../utils/executor";


export const mcqSubmit = async (req: Request, res: Response) => {
    const { contestId, questionId } = req.params as { contestId: string, questionId: string }
    const validate = mcqSubmitSchema.safeParse(req.body)
    const userId = (req as AuthRequest).user.userId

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
            throw new Error("CONTEST_NOT_ACTIVE")
        }

        if (contest.creator_id === userId) {
            throw new Error("FORBIDDEN")
        }

        const now = new Date()
        if (now < contest.start_time || now > contest.end_time) {
            throw new Error("CONTEST_NOT_ACTIVE")
        }

        const validQuestion = await prisma.mcq_question.findFirst({
            where: {
                id: questionId
            },
            include: {
                mcq_submissions: true
            }
        })

        if (!validQuestion) {
            throw new Error("QUESTION_NOT_FOUND")
        }

        if (validQuestion.contest_id !== contestId) {
            throw new Error("QUESTION_NOT_FOUND")
        }

        const submission = await prisma.mcq_submission.findFirst({
            where: {
                question_id: questionId,
                user_id: userId
            }
        })

        if (submission) {
            throw new Error("ALREADY_SUBMITTED")
        }

        const { selectedOptionIndex } = validate.data;

        const correctIndex = validQuestion.correct_option_index

        const isCorrect = correctIndex === selectedOptionIndex ? true : false

        const submit = await prisma.mcq_submission.create({
            data: {
                user_id: userId,
                question_id: questionId,
                selected_option_index: selectedOptionIndex,
                is_correct: isCorrect,
                points_earned: validQuestion.points,
                submitted_at: new Date()
            }
        })

        if (!isCorrect) {
            return res.status(201).json({
                success: true,
                data: {
                    isCorrect: isCorrect,
                    pointsEarned: 0
                },
                error: null
            })
        }

        return res.status(201).json({
            success: true,
            data: {
                isCorrect: isCorrect,
                pointsEarned: validQuestion.points
            },
            error: null
        })
    } catch (error: any) {
        if (error.message === "INVALID_REQUEST") {
            return res.status(400).json({
                success: false,
                data: null,
                error: "INVALID_REQUEST"
            })
        }

        if (error.message === "ALREADY_SUBMITTED") {
            return res.status(400).json({
                success: false,
                data: null,
                error: "ALREADY_SUBMITTED"
            })
        }

        if (error.message === "QUESTION_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                data: null,
                error: "QUESTION_NOT_FOUND"
            })
        }

        if (error.message === "CONTEST_NOT_ACTIVE") {
            return res.status(400).json({
                success: false,
                data: null,
                error: "CONTEST_NOT_ACTIVE"
            })
        }

        if (error.message === "FORBIDDEN") {
            return res.status(403).json({
                success: false,
                data: null,
                error: "FORBIDDEN"
            })
        }
    }

}

export const dsaSubmit = async (req: Request, res: Response) => {
    const { problemId } = req.params as { problemId: string };
    const validate = dsaSubmitSchema.safeParse(req.body);
    const userId = (req as AuthRequest).user.userId;

    try {
        if (!validate.success) {
            throw new Error("INVALID_REQUEST")
        }

        const problem = await prisma.dsa_problem.findFirst({
            where: {
                id: problemId
            },
            include: {
                contests: true,
                test_cases: true
            }
        })

        if (!problem) {
            throw new Error("PROBLEM_NOT_FOUND")
        }

        const contest = problem.contests

        if (!contest) {
            throw new Error("CONTEST_NOT_ACTIVE");
        }

        if (contest.creator_id === userId) {
            throw new Error("FORBIDDEN")
        }
        
        const now = new Date()

        if (now < contest.start_time || now > contest.end_time) {
            throw new Error("CONTEST_NOT_ACTIVE");
        }

        const { code, language } = validate.data;

        if (!code) {
            throw new Error("INVALID_REQUEST")
        }

        let testCasesPassed = 0;
        let totalExecutionTime = 0;
        let finalStatus = "";
        const totalTestCases = problem.test_cases.length

        for (const testCase of problem.test_cases) {
            const result = await executeCode(language, code, testCase.input)

            totalExecutionTime += result.executionTime

            if (totalExecutionTime > problem.time_limit) {
                finalStatus = "time_limit_exceeded"
                break;
            }

            if (result.error) {
                finalStatus = "runtime_error"
                break
            }
            const expected = testCase.expected_output.trim();
            const actual = result.output.trim();

            if (expected === actual) {
                testCasesPassed++;
            }
        };

        if (finalStatus !== "runtime_error" && finalStatus !== "time_limit_exceeded") {
            finalStatus = totalTestCases === testCasesPassed ? "accepted" : "wrong_answer"
        }
    
        const pointsEarned = finalStatus === "accepted" ? problem.points : Math.floor((testCasesPassed / totalTestCases)*problem.points)

        const submission = await prisma.dsa_submission.create({
            data: {
                user_id: userId,
                problem_id: problemId,
                code: code,
                language: language,
                status: finalStatus,
                points_earned: pointsEarned,
                test_cases_passed: testCasesPassed,
                total_test_cases: totalTestCases,
                execution_time: totalExecutionTime,
                submitted_at: new Date()
            }
        })

        return res.status(201).json({
            success: true,
            data :{
                status: submission.status,
                pointsEarned: submission.points_earned,
                testCasesPassed: submission.test_cases_passed,
                totalTestCases: submission.total_test_cases
            },
            error: null
        })
    } catch (error: any) {
        if (error.message === "CONTEST_NOT_ACTIVE") {
            return res.status(400).json({
                success: false,
                data: null,
                error: "CONTEST_NOT_ACTIVE"
            })
        }
        if (error.message === "PROBLEM_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                data: null,
                error: "PROBLEM_NOT_FOUND"
            })
        }
        if (error.message === "INVALID_REQUEST") {
            return res.status(400).json({
                success: false,
                data: null,
                error: "INVALID_REQUEST"
            })
        }
        if (error.message === "FORBIDDEN") {
            return res.status(403).json({
                success: false,
                data: null,
                error: "FORBIDDEN"
            })
        }
    }
}


export const leaderBoard = async (req: Request, res: Response) => {
    const { contestId } = req.params as { contestId: string }

    try {
        const contest = await prisma.contests.findFirst({
            where: {
                id: contestId
            }
        });

        if (!contest) {
            throw new Error("CONTEST_NOT_FOUND")
        };

        // 1. Aggregations
        // Sum MCQ points per user for this contest
        const mcqAggregates = await prisma.mcq_submission.groupBy({
            by: ["user_id"],
            where: {
                mcq_question: {
                    contest_id: contestId
                }
            },
            _sum: {
                points_earned: true
            }
        })
    
        // Max DSA points per user per problem for this contest
        const dsaAggregator = await prisma.dsa_submission.groupBy({
            by: ["user_id", "problem_id"],
            where: {
                dsa_problem: {
                    contest_id: contestId
                }
            },
            _max: {
                points_earned: true
            }
        })

        // 2. User Resolution
        let userIds = new Set<number>()
        mcqAggregates.forEach(agg => userIds.add(agg.user_id))
        dsaAggregator.forEach(agg => userIds.add(agg.user_id))

        const users = await prisma.user.findMany({
            where: {
                id: { in: Array.from(userIds)}
            },
            select: {
                id: true,
                name: true
            }
        })

        const userMap = new Map(users.map(u => [u.id, u.name]))

        // 3. Calculate Scores
        const leaderboardData: { userId: number; name: string; totalPoints: number }[] = []

        for (const userId of userIds) {
            let totalPoints = 0;

            // Add MCQ Points
            const mcqStats = mcqAggregates.find(m => m.user_id === userId);
            if (mcqStats && mcqStats._sum.points_earned) {
                totalPoints += mcqStats._sum.points_earned;
            }

            // Add DSA Points (Sum of max score for each problem)
            const userDsaStats = dsaAggregator.filter(d => d.user_id === userId);
            for (const stat of userDsaStats) {
                if (stat._max.points_earned) {
                    totalPoints += stat._max.points_earned
                }
            }

            leaderboardData.push({
                userId: userId,
                name: userMap.get(userId) || "Unknown",
                totalPoints
            });
        }

        // 4. Sort Leaderboard (Descending by totalPoints)
        leaderboardData.sort((a, b) => b.totalPoints - a.totalPoints);

        // 5. Assign Ranks (Handling Ties)
        let lastPoints = -1;
        let lastRank = 0;

        const rankedLeaderboard = leaderboardData.map((entry, index) => {
            let rank = index + 1
            
            // If points are same as previous user, share the rank
            if (entry.totalPoints === lastPoints) {
                rank = lastRank;
            }

            lastPoints = entry.totalPoints;
            lastRank = rank;

            return { ...entry, rank }
        });

        // 6. Return Response
        return res.status(200).json({
            success: true,
            data: rankedLeaderboard,
            error: null
        });

    } catch(error: any) {
        if (error.message === "CONTEST_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                data: null,
                error: "CONTEST_NOT_FOUND"
            })
        }
        
        return res.status(500).json({
             success: false,
             data: null,
             error: "INTERNAL_SERVER_ERROR"
        });
    }
}