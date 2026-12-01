import mongoose from "mongoose";

const urlSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref:"User",
            required: false
        },
        alias: {
            type : String,
            unique: true,
            sparse: true
        },
        originalUrl:{
            type: String,
            required: true
        },
        code: {
            type: String,
            unique:true,
            required: true
        },
        visits:{
            type: Number,
            default:0
        }

    },
    {
        timestamps: true
    }
)

export default mongoose.model("Url", urlSchema)