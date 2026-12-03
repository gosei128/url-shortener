import jwt from "jsonwebtoken";
import User from "../model/userModel.js";

export const checkUser = async (req, res, next) => {
  const token = req.cookies?.jwt;

  if (!token) {
    req.user = null;
    return next();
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
    const token =
        req.cookies?.jwt ||
        (req.headers.authorization?.startsWith("Bearer ")
            ? req.headers.authorization.split(" ")[1]
            : null);

    if (!token) {
        return res.status(401).json({ success: false, message: "Not logged in" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded._id).select("-password");

        if (!user) {
            return res.status(401).json({ success: false, message: "User not found" });
        }

        req.user = user;
        return next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
}
