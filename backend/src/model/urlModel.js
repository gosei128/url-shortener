import mongoose from "mongoose";

const urlSchema = new mongoose.Schema(
    {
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