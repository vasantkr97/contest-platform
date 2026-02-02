import z from "zod";


export const signupSchema = z.object({
    name: z.string(),
    email: z.string().email(),
    password: z.string(),
    role: z.enum(["contestee", "creator"]).optional()
})

export const loginSchema = z.object({
    email: z.string().email(),
    password: z.string()
})


export const createContestSchema = z.object({
    title: z.string(),
    description: z.string(),
    startTime: z.string(),
    endTime: z.string()
});


export const createmcqContestSchema = z.object({
    questionText: z.string(),
    options: z.array(z.string()),
    correctOptionIndex: z.number(),
    points: z.number()
})


export const createDsaContestSchema = z.object({
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    points: z.number(),
    timeLimit: z.number(),
    memoryLimit: z.number(),
    testCases: z.array(
        z.object({
            input: z.string(),
            expectedOutput: z.string(),
            isHidden: z.boolean()
        })
    ),
})

export const mcqSubmitSchema = z.object({
    selectedOptionIndex: z.number().int().min(0)
});

export const dsaSubmitSchema = z.object({
    code: z.string(),
    language: z.string()
});

