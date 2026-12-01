import jwt from "jsonwebtoken";
import User from "../model/userModel";

export const checkUser = async (req, res, next) => {
  const token = req.cookies.jwt;

  if (!token) {
    req.user = null;
    next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded._id).select("-password");

    req.user = user;
    return next();
  } catch (error) {
    req.user = null;
    return next();
  }
};


export const requiredAuth = async (req, res, next) => {
    const token = req.cookies.jwt

    if(token){
        jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
            if(err){
                return res.status(400).json({success: false, message: err.message})
            }else{
                next()
            }
        })
    }else{
        return res.status(400).json({success:false, message: "Invalid token"})
    }
}
