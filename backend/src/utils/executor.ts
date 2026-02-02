import dotenv from "dotenv";

dotenv.config();

// Judge0 Language IDs (Common ones)
// Full list: https://ce.judge0.com/languages
const LANGUAGE_IDS: Record<string, number> = {
    "javascript": 63, // JavaScript (Node.js 12.14.0)
    "python": 71,     // Python (3.8.1)
    "cpp": 54,        // C++ (GCC 9.2.0)
    "java": 62,       // Java (OpenJDK 13.0.1)
    "c": 50,          // C (GCC 9.2.0)
};

const JUDGE0_API_URL = process.env.JUDGE0_API_URL || "http://localhost:2358";

interface ExecutionResult {
    output: string;
    error: string | null;
    executionTime: number;
    isTimeout: boolean;
    memory: number;
}

export const executeCode = async (language: string, code: string, input: string, expectedOutput?: string): Promise<ExecutionResult> => {
    const languageId = LANGUAGE_IDS[language.toLowerCase()];

    if (!languageId) {
        return {
            output: "",
            error: "Unsupported language",
            executionTime: 0,
            isTimeout: false,
            memory: 0
        };
    }

    // Prepare submission data
    // Using base64 encoding is recommended for Judge0
    const submissionData = {
        source_code: Buffer.from(code).toString('base64'),
        language_id: languageId,
        stdin: Buffer.from(input).toString('base64'),
        expected_output: expectedOutput ? Buffer.from(expectedOutput).toString('base64') : undefined,
    };

    try {
        // Submit to Judge0 with wait=true to get result immediately (for synchronous flow)
        // In production, you might want to submit asynchronously and poll or use callbacks
        const response = await fetch(`${JUDGE0_API_URL}/submissions?base64_encoded=true&wait=true`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                // "X-RapidAPI-Key": JUDGE0_API_KEY, // Not required for local
                // "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com" 
                // Adjust headers based on whether you assume Self-hosted or RapidAPI
                // If self-hosted, remove RapidAPI headers usually or Auth headers if needed
            },
            body: JSON.stringify(submissionData)
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Judge0 API Error: ${response.status} - ${errText}`);
        }

        const result = await response.json();

        // Decode results
        const output = result.stdout ? Buffer.from(result.stdout, 'base64').toString('utf-8') : "";
        const compileOutput = result.compile_output ? Buffer.from(result.compile_output, 'base64').toString('utf-8') : "";
        const stderr = result.stderr ? Buffer.from(result.stderr, 'base64').toString('utf-8') : "";

        let error = null;
        if (result.status.id !== 3) { // 3 is "Accepted"
            error = result.status.description;
            if (compileOutput) error += `\n${compileOutput}`;
            if (stderr) error += `\n${stderr}`;
        }

        return {
            output: output.trim(),
            error: error,
            executionTime: result.time ? parseFloat(result.time) * 1000 : 0, // Judge0 returns seconds
            memory: result.memory || 0,
            isTimeout: result.status.id === 5 // 5 is Time Limit Exceeded
        };

    } catch (err: any) {
        return {
            output: "",
            error: err.message || "Internal Execution Error",
            executionTime: 0,
            isTimeout: false,
            memory: 0
        };
    }
};
