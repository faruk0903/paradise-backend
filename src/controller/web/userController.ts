import User from "../../model/userModel";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import * as bcrypt from "bcrypt";
import crypto from "crypto";
import { sendEmail } from "../../utils/sendEmail";

const generateToken = (id: any) => {
  return jwt.sign({ id }, process.env.JWT_SECRET_USER!, {
    expiresIn: "30d",
  });
};

const securePassword = async (password: any) => {
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    return passwordHash;
  } catch (error) {
    console.log(error);
  }
};

const register = async (req: Request, res: Response) => {
  const { name, email, mobile_no, password } = req.body;

  try {
    const bcryptPassword = await securePassword(password);
    const userExists = await User.findOne({
      $or: [{ email: email }, { mobile_no: mobile_no }],
    });
    if (userExists) {
      return res
        .status(201)
        .json({ status: false, message: "user already exists plz login" });
    } else {
      const user = await User.create({
        name: name,
        email: email,
        password: bcryptPassword,
        mobile_no: mobile_no,
      });

      if (user) {
        return res.status(200).json({
          status: true,
          message: "Successfully regiester user",
          data: {
            _id: user._id,
            name: user.name,
            mobile_no: user.mobile_no,
            email: user.email,
            token: generateToken(user._id),
          },
        });
      } else {
        return res
          .status(400)
          .json({ status: false, message: "something went wrong" });
      }
    }
  } catch (error) {
    res.status(500).json({ status: false, message: "Internal Server error" });
  }
};

const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  try {
    const findUser: any = await User.findOne({ email: email });
    if (findUser) {
      const passwordMatch = await bcrypt.compare(password, findUser.password);
      if (passwordMatch) {
        const tokenGenarate = await generateToken(findUser._id);
        const userResult = {
          _id: findUser._id,
          name: findUser.name,
          email: findUser.email,
          mobile_no: findUser.mobile_no,
          token: tokenGenarate,
        };
        const response = {
          status: true,
          msg: "User Details",
          data: userResult,
        };
        return res.status(200).json(response);
      } else {
        return res
          .status(201)
          .json({ status: false, message: "Password not match" });
      }
    } else {
      return res
        .status(404)
        .json({ status: false, message: "User does not exist plz Register" });
    }
  } catch (error) {
    res.status(500).json({ status: false, message: "Internal Server error" });
  }
};

const forgotPassword = async (req: Request, res: Response) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email: email });
    if (!user)
      return res.status(404).json({ status: false, message: "User not found" });

    const token = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    const title = "Reset Your Password";
    const emailTemplatePath = "resetPassword.html";
    const extraParams = {
      adminInfo: "Support: support@example.com",
      resetLink: `${process.env.WEB_URL}reset-password/${token}`,
    };

    sendEmail(user, title, emailTemplatePath, extraParams);

    res.status(200).json({ message: "Reset link sent to your email" });
  } catch (err) {
    res.status(500).json({ message: "Something went wrong" });
  }
};
export const resetPassword = async (req: Request, res: Response) => {
  const { token } = req.body;
  const { newPassword } = req.body;

  try {
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user)
      return res
        .status(400)
        .json({ status: false, message: "Token expired or invalid" });
    const bcryptPassword = await securePassword(newPassword);
    user.password = bcryptPassword || "";
    user.resetPasswordToken = "";
    user.resetPasswordExpires = null;

    await user.save();
    res.status(200).json({ message: "Password reset successful" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err });
  }
};
export default { register, login, forgotPassword, resetPassword };
