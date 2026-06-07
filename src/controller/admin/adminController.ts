import bcrypt from "bcrypt";
import crypto from "crypto";
import adminModel from "../../model/adminmodel";
import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { mailNotification } from "../../utils/sendEmail";

const securePassword = async (password: any) => {
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    return passwordHash;
  } catch (error) {
    console.log(error);
  }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;
  try {
    const existingAdmin: any = await adminModel.findOne({ email });
    if (!existingAdmin) {
      return res.status(404).json({
        status: false,
        message: "Admin not found.",
      });
    }
    const isPasswordValid = await bcrypt.compare(
      password,
      existingAdmin.password
    );
    if (!isPasswordValid) {
      return res.status(401).json({
        status: false,
        message: "Incorrect password.",
      });
    }
    const hashedPassword = await securePassword(password);
    const token = jwt.sign(
      { id: existingAdmin._id },
      process.env.JWT_SECRET_ADMIN!
    );

    const adminWithToken = await adminModel.findOneAndUpdate(
      { _id: existingAdmin._id },
      { token, password: hashedPassword },
      { new: true }
    );
    const userResult = {
      _id: existingAdmin._id,
      first_name: existingAdmin.first_name,
      last_name: existingAdmin.last_name,
      mobileNo: existingAdmin.mobileNo,
      email: existingAdmin.email,
      profile_image: existingAdmin.profile_image,
      token,
    };

    return res.status(200).json({
      status: true,
      message: "Login successfully.",
      data: userResult,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ status: false, message: "Internal server error." });
  }
};

const editProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.body.adminDecoded;
    const { email, mobileNo, profile_image, first_name, last_name } = req.body;
    {
      const results = await adminModel.findByIdAndUpdate(
        id,
        {
          first_name: first_name,
          last_name: last_name,
          mobileNo: mobileNo,
          profile_image: profile_image,
          email: email,
        },
        { new: true }
      );
      res.status(200).json({
        status: true,
        message: "Profile is updated succesfully.",
        data: results,
      });
    }
  } catch (error) {
    res.status(500).json({ status: false, message: "Internal server err." });
  }
};

const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.body.adminDecoded.id;

    const token = await adminModel.findOneAndUpdate(
      { _id: id },
      { token: null }
    );
    res.status(200).json({ status: true, message: "Logged out successfully." });
  } catch (error) {
    res.status(500).json({ status: false, message: "Internal server error." });
  }
};

const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.body.adminDecoded;
    const { oldPassword, newPassword, confirmPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmPassword) {
      return res
        .status(400)
        .json({ status: false, message: "All fields are required" });
    }

    if (newPassword !== confirmPassword) {
      return res
        .status(400)
        .json({ status: false, message: "New passwords do not match" });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        status: false,
        message: "New password must be at least 8 characters",
      });
    }

    const admin = await adminModel.findById(id);
    if (!admin) {
      return res
        .status(404)
        .json({ status: false, message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ status: false, message: "Current password is incorrect" });
    }

    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();

    return res
      .status(200)
      .json({ status: true, message: "Password changed successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ status: false, message: "Internal server error" });
  }
};

const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res
        .status(400)
        .json({ status: false, message: "Email is required" });
    }

    const admin = await adminModel.findOne({ email });
    if (!admin) {
      // Return success anyway to avoid email enumeration
      return res.status(200).json({
        status: true,
        message: "If that email exists, a reset link has been sent",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    admin.resetPasswordToken = tokenHash;
    admin.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await admin.save();

    const frontendUrl =
      process.env.FRONTEND_URL || "http://localhost:5173";
    const resetLink = `${frontendUrl}/reset-password/${rawToken}`;

    await mailNotification(
      email,
      "Reset Your Password – Paradise Developer",
      "",
      `
        <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px">
          <h2 style="color:#7367f0">Paradise Developer Admin</h2>
          <p>Hello ${admin.first_name},</p>
          <p>We received a request to reset your password. Click the button below to proceed. This link expires in <strong>1 hour</strong>.</p>
          <a href="${resetLink}" 
             style="display:inline-block;padding:12px 24px;background:#7367f0;color:#fff;border-radius:6px;text-decoration:none;margin:16px 0">
            Reset Password
          </a>
          <p>If you did not request this, you can safely ignore this email.</p>
          <p style="color:#888;font-size:12px">If the button above doesn't work, copy and paste this link:<br/>${resetLink}</p>
        </div>
      `
    );

    return res.status(200).json({
      status: true,
      message: "Password reset link sent to your email",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ status: false, message: "Internal server error" });
  }
};

const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token || !newPassword || !confirmPassword) {
      return res
        .status(400)
        .json({ status: false, message: "All fields are required" });
    }

    if (newPassword !== confirmPassword) {
      return res
        .status(400)
        .json({ status: false, message: "Passwords do not match" });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        status: false,
        message: "Password must be at least 8 characters",
      });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const admin = await adminModel.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!admin) {
      return res.status(400).json({
        status: false,
        message: "Reset link is invalid or has expired",
      });
    }

    admin.password = await bcrypt.hash(newPassword, 10);
    admin.resetPasswordToken = null;
    admin.resetPasswordExpires = null;
    await admin.save();

    return res
      .status(200)
      .json({ status: true, message: "Password reset successfully. Please log in." });
  } catch (error) {
    return res
      .status(500)
      .json({ status: false, message: "Internal server error" });
  }
};

export default { login, logout, editProfile, changePassword, forgotPassword, resetPassword };
