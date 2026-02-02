import express from "express" 
import cors from "cors"
import cookieParser from "cookie-parser"
import * as auth from "./routes/auth"
import * as contest from "./routes/contest"
import * as create from "./routes/create.contest"
import * as submit from "./routes/submit.contest"
import { authentication, authorize } from "./middleware"


import dotenv from "dotenv"
dotenv.config()

const PORT = process.env.PORT || 3000;

const app = express()

app.use(express.json())

app.use(cors({
    origin: [ "http://localhost:5173"]
}))

app.use(cookieParser())

//auth
app.post("/api/auth/signup", auth.signup)
app.post("/api/auth/login", auth.login)

//contest
app.post("/api/contests", authentication, authorize(["creator"]), contest.createContest)
app.get("/api/contests/:contestId", authentication, contest.getContestById)

//create
app.post("/api/contests/:contestId/mcq", authentication, authorize(["creator"]), create.createmcqContest)
app.post("/api/contests/:contestId/dsa", authentication, authorize(["creator"]), create.createDsaContest)

//submit
app.post("/api/contests/:contestId/mcq/:questionId/submit", authentication, authorize(["contestee"]), submit.mcqSubmit)

//dsa
app.get("/api/problems/:problemId", authentication, authorize(["creator", "contestee"]), contest.getDsaProblemById)
app.post("/api/problems/:problemId/submit", authentication, authorize(["contestee"]), submit.dsaSubmit)
app.get("/api/contests/:contestId/leaderboard", authentication, submit.leaderBoard)


app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`)
})

