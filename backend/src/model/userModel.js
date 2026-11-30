import mongoose from "mongoose";
import bcrypt from "bcrypt"
const userModel = new mongoose.Schema({
    email: {
        required:true,
        type: String,
        unique: true,
        lowercase: true
    },
    password:{
        required: true,
        type:String,
        minlength: [8, "Password must be 8 characters long"]
    }
})


//static model

userModel.statics.signup = async function (email, password){
    if(!email || !password){
        throw Error("email and password are required")
    }

    const isExist = await this.findOne({email})

    if(isExist){
        throw Error("this email already exist")
}
    const salt = await bcrypt.genSalt(10)
    const hash = await bcrypt.hash(password, salt)

    const user = await this.create({email, password: hash})

    return user
}

userModel.statics.login = async function (email, password) {
    if(!email || !password){
        throw Error("Email and password are required")
    }

    const user = await this.findOne({email})

    if(!user){
        throw Error("Invalid User")
    }

    const match = await bcrypt.compare(password, user.password)

    if(!match){
        throw Error("Password is incorrect")
    }

    return user
}

export default mongoose.model("User", userModel)