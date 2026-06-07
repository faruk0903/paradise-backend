import mongoose from "mongoose";

interface IAdmin {
  first_name: string;
  last_name: string;
  mobileNo: number;
  email: string;
  password: string;
  profile_image: string;
  createdAt: Date;
  token: string | null;
  trash: number;
  resetPasswordToken?: string | null;
  resetPasswordExpires?: Date | null;
}

const adminSchema = new mongoose.Schema<IAdmin>({
  first_name: {
    type: String,
    required: true,
  },
  last_name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
  },
  mobileNo: {
    type: Number,
    required: true,
  },
  password: {
    type: String,
    required: true,
  },
  token: {
    type: String || null,
  },
  profile_image: {
    type: String,
    // default:null
    required: true,
  },

  createdAt: {
    type: Date,
    default: Date.now(),
  },

  trash: {
    type: Number,
    required: true,
    default: 0,
  },

  resetPasswordToken: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
});

const adminmodel = mongoose.model("admin", adminSchema);

export default adminmodel;
