import express from "express"
import { approveUser, rejectUser, resetPassword, sendOtp, signIn, signOut, signUp, verifyOtp } from "../controllers/auth.controllers.js"

const authRouter=express.Router()

authRouter.post("/signup",signUp)
authRouter.post("/signin",signIn)
authRouter.post("/sendOtp",sendOtp)
authRouter.post("/verifyOtp",verifyOtp)
authRouter.post("/resetPassword",resetPassword)
authRouter.get("/signout",signOut)

authRouter.post("/approve/:id", approveUser)  
authRouter.post("/reject/:id", rejectUser) 
authRouter.get("/approve/:id", approveUser)
authRouter.get("/reject/:id", rejectUser)
export default authRouter