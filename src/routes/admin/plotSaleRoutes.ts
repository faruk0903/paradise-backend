import express from "express";
import {
  cancelBooking,
  createPlotSale,
  getPlotSaleById,
  getPlotSales,
  updatePlotSale,
} from "../../controller/admin/plotSaleController";

const plotSaleRouter = express.Router();

plotSaleRouter.post("/", createPlotSale);
plotSaleRouter.get("/", getPlotSales);
plotSaleRouter.get("/:id", getPlotSaleById);
plotSaleRouter.put("/:id", updatePlotSale);
plotSaleRouter.put("/:id/cancel", cancelBooking);

export default plotSaleRouter;
