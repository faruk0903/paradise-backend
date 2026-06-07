import express from "express";
import adminController from "../../controller/admin/adminController";
import verifyAdminAuth from "../../middleware/adminAuth";

const authRouter = express.Router();
authRouter.post("/login", adminController.login);
authRouter.post("/editProfile", verifyAdminAuth, adminController.editProfile);
authRouter.post("/logout", verifyAdminAuth, adminController.logout);
authRouter.post("/changePassword", verifyAdminAuth, adminController.changePassword);
authRouter.post("/forgetPassword", adminController.forgotPassword);
authRouter.post("/resetPassword", adminController.resetPassword);

export default authRouter;
