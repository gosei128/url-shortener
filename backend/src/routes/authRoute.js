import { Router } from "express";
import User from "../model/userModel.js";
import jwt from "jsonwebtoken"
import { authLimiter, slidingLimiter } from "../middleware/apiLimiter.js";
const router = Router()


export const createToken = (_id) => {
    return jwt.sign({_id}, process.env.JWT_SECRET, {expiresIn: "3d"})
}

router.get("/current_user", async (req, res) => {
  let token = req.cookies?.jwt;

  if (!token && req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(200).json({ success: true, user: null });
  }

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(200).json({ success: true, user: null });
    }
    try {
      const user = await User.findById(decoded._id).select("-password");

      return res.status(200).json({ success: true, user });
    } catch (error) {
      return res.status(400).json({ success: false, message: `${error.message}` });
    }
  });
});

router.post("/logout", (req, res)=>{
    res.cookie("jwt", "", {maxAge: 1})
    return res.status(201).json({success: true, message: "logout successfully"})
})

router.post('/signup', slidingLimiter, async (req, res)=>{
    const {email, password} = req.body

    if(!email ||!password){
        return res.status(400).json({success:false, message: "email and password are required"})
    }

    if(password.length < 8){
        return res.status(400).json({success: false, message : "password must be 8 character long"})
    }
    try{
        const user = await User.signup(email, password)

        const token =  createToken(user._id)

        res.cookie("jwt", token, {
            maxAge: 3 *24 * 60 * 60 * 1000,
            httpOnly: true,
            sameSite:"lax"
        })

        return res.status(201).json({success:true, result: {email, token}, message: "Sign up complete"})

    }catch(error){
       return res.status(400).json({success: false,message : error.message})
    }
})

router.post("/login", slidingLimiter, async (req, res)=>{
    const {email, password} = req.body
    try{
        if (!email || !password){
            return res.status(400).json({success:false, message: "email and password is required"})
        }

        const user = await User.login(email, password)

        if(!user){
            return res.status(400).json({success: false, message: "Account not found create one on sign up"})
        }

        const token = createToken(user._id)

        res.cookie("jwt", token, {
            maxAge: 3 *24 * 60 * 60 * 1000,
            httpOnly: true,
            sameSite:"lax"
        })
        return res.status(201).json({success: true, result: {
            email, token
        }, message:"Login success"})
    }catch(err){
        return res.status(400).json({success: false, message: ` ${err.message}`})

    }
})

export default router