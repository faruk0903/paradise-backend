import { Request, Response } from "express";
import SiteModel from "../../model/siteModel";
import PlotSaleModel from "../../model/plotSaleModel";

/**
 * GET /paradise/api/admin/getDashboardCounts
 * Returns counts for sites and bookings grouped by status.
 */
const getDashboardCounts = async (req: Request, res: Response) => {
  try {
    const [
      totalSites,
      totalBookings,
      activeBookings,
      completedBookings,
      cancelledBookings,
    ] = await Promise.all([
      SiteModel.countDocuments({}),
      PlotSaleModel.countDocuments({}),
      PlotSaleModel.countDocuments({ status: "active" }),
      PlotSaleModel.countDocuments({ status: "completed" }),
      PlotSaleModel.countDocuments({ status: "cancelled" }),
    ]);

    return res.status(200).json({
      status: true,
      message: "Dashboard counts fetched successfully",
      data: {
        totalSites,
        totalBookings,
        activeBookings,
        completedBookings,
        cancelledBookings,
      },
    });
  } catch (err: any) {
    return res.status(500).json({
      status: false,
      message: err?.message || "Internal server error.",
    });
  }
};

export default getDashboardCounts;
