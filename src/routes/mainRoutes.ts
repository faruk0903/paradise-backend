import adminRouter from "./admin/adminRoutes";
import express, { Router } from "express";
const mainRouter: Router = express.Router();
mainRouter.use("/paradise/api/admin", adminRouter);

export default mainRouter;
