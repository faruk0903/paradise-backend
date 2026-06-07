import express from "express";
import {
  addInstallment,
  adjustAdvancePayment,
  getInstallmentsBySale,
} from "../../controller/admin/installmentController";

const installmentRouter = express.Router();

installmentRouter.post("/", addInstallment);
installmentRouter.get("/:plotSaleId", getInstallmentsBySale);
installmentRouter.post("/adjust-advance", adjustAdvancePayment);
export default installmentRouter;
