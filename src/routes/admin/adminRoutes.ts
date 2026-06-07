import express, { Router } from "express";

import authRouter from "./authRoutes";
import installmentRouter from "./installmentRoutes";
import plotSaleRouter from "./plotSaleRoutes";
import SiteRouter from "./siteRoutes";
import imageRoute from "./uploadDocRoutes";
import getDashboardCounts from "../../controller/admin/dashboardController";

const adminRouter: Router = express.Router();

adminRouter.get("/getDashboardCounts", getDashboardCounts);
adminRouter.use("/auth", authRouter);
adminRouter.use("/installments", installmentRouter);
adminRouter.use("/plotSales", plotSaleRouter);
adminRouter.use("/sites", SiteRouter);
adminRouter.use("/upload", imageRoute);

export default adminRouter;
