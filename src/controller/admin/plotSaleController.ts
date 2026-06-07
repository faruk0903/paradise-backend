import { Request, Response } from "express";
import PlotSaleModel from "../../model/plotSaleModel";
import InstallmentModel from "../../model/installmentModel";
import SiteModel from "../../model/siteModel";

export const createPlotSale = async (req: Request, res: Response) => {
  try {
    const {
      siteId,
      customerName,
      customerMobile,
      plotNumbers,
      sqYards,
      rate,
      paymentDurationMonths,
      advanceAmount,
      advancePaymentType,
      advanceChequeNumber,
      advancePaymentProof,
    } = req.body;

    if (!siteId || !customerName || !customerMobile) {
      return res.status(400).json({
        status: false,
        message: "Site, customer name and mobile are required",
      });
    }

    const sq = Number(sqYards);
    const ratePerSq = Number(rate);

    if (!sq || sq <= 0 || !ratePerSq || ratePerSq <= 0) {
      return res.status(400).json({
        status: false,
        message: "Sq. yards and rate must be greater than zero",
      });
    }

    const totalAmount = sq * ratePerSq;

    const sale = await PlotSaleModel.create({
      siteId,
      customerName,
      customerMobile,
      plotNumbers,
      sqYards: sq,
      rate: ratePerSq,
      totalAmount,
      paymentDurationMonths,
      totalPaid: 0,
      remainingAmount: totalAmount,
    });

    // If advance payment exists → create installment #1
    const advance = Number(advanceAmount) || 0;
    if (advance > 0) {
      if (advance > totalAmount) {
        await sale.deleteOne();
        return res.status(400).json({
          status: false,
          message: "Advance cannot exceed total amount",
        });
      }

      const remaining = totalAmount - advance;

      await InstallmentModel.create({
        plotSaleId: sale._id,
        installmentNo: 1,
        amountPaid: advance,
        paymentType: advancePaymentType,
        chequeNumber: advanceChequeNumber,
        paymentProof: advancePaymentProof,
        remainingAfterPayment: remaining,
      });

      sale.totalPaid = advance;
      sale.remainingAmount = remaining;

      if (remaining === 0) {
        sale.status = "completed";
      }

      await sale.save();
    }

    return res.status(201).json({
      status: true,
      message: "Plot sale created successfully",
      data: sale,
    });
  } catch (err: any) {
    return res.status(400).json({ status: false, message: err.message });
  }
};

export const getPlotSales = async (req: Request, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = ((req.query.search as string) || "").trim();
    const status = ((req.query.status as string) || "").trim();

    const skip = (page - 1) * limit;

    let filter: any = {};

    // STATUS FILTER
    if (
      status === "active" ||
      status === "completed" ||
      status === "cancelled"
    ) {
      filter.status = status;
    }

    // SEARCH LOGIC
    if (search) {
      // Find siteIds matching siteName
      const sites = await SiteModel.find({
        siteName: { $regex: search, $options: "i" },
      }).select("_id");

      const siteIds = sites.map((s) => s._id);

      const numericSearch = Number(search);
      const orConditions: any[] = [
        { customerName: { $regex: search, $options: "i" } },
        { customerMobile: { $regex: search, $options: "i" } },
        { siteId: { $in: siteIds } },
      ];

      if (!Number.isNaN(numericSearch)) {
        orConditions.push({ totalAmount: numericSearch });
        orConditions.push({ sqYards: numericSearch });
      }

      // Combine with status filter (if any) instead of overwriting it
      if (filter.status) {
        filter = { $and: [{ status: filter.status }, { $or: orConditions }] };
      } else {
        filter = { $or: orConditions };
      }
    }

    const totalRecords = await PlotSaleModel.countDocuments(filter);

    const sales = await PlotSaleModel.find(filter)
      .populate("siteId", "siteName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      status: true,
      message: "Plot sales fetched successfully",
      data: sales,
      pagination: {
        totalRecords,
        currentPage: page,
        totalPages: Math.ceil(totalRecords / limit),
        limit,
      },
    });
  } catch (error: any) {
    return res.status(500).json({
      status: false,
      message: error.message || "Something went wrong",
    });
  }
};

export const getPlotSaleById = async (req: Request, res: Response) => {
  try {
    const sale = await PlotSaleModel.findById(req.params.id).populate(
      "siteId",
      "siteName location"
    );

    if (!sale) {
      return res
        .status(404)
        .json({ status: false, message: "Sale not found" });
    }

    return res.status(200).json({
      status: true,
      message: "Plot sale fetched successfully",
      data: sale,
    });
  } catch (err: any) {
    return res.status(500).json({ status: false, message: err.message });
  }
};

export const updatePlotSale = async (req: Request, res: Response) => {
  try {
    const saleId = req.params.id;
    const sale = await PlotSaleModel.findById(saleId);
    if (!sale) {
      return res
        .status(404)
        .json({ status: false, message: "Sale not found" });
    }
    if (sale.status === "cancelled") {
      return res.status(400).json({
        status: false,
        message: "Cannot edit a cancelled booking",
      });
    }
    const {
      customerName,
      customerMobile,
      plotNumbers,
      sqYards,
      rate,
      paymentDurationMonths,
    } = req.body;

    if (customerName) sale.customerName = customerName;
    if (customerMobile) sale.customerMobile = customerMobile;
    if (plotNumbers) sale.plotNumbers = plotNumbers;

    // If sqYards or rate changed → recalculate totals
    if (sqYards || rate) {
      const newSqYards = Number(sqYards ?? sale.sqYards);
      const newRate = Number(rate ?? sale.rate);

      const newTotal = newSqYards * newRate;

      if (newTotal < sale.totalPaid) {
        return res.status(400).json({
          status: false,
          message: "Total amount cannot be less than the amount already paid",
        });
      }

      sale.sqYards = newSqYards;
      sale.rate = newRate;
      sale.totalAmount = newTotal;
      sale.remainingAmount = newTotal - sale.totalPaid;
      sale.status = sale.remainingAmount === 0 ? "completed" : "active";
    }

    if (paymentDurationMonths) {
      sale.paymentDurationMonths = paymentDurationMonths;
    }

    await sale.save();

    return res.status(200).json({
      status: true,
      message: "Plot sale updated successfully",
      data: sale,
    });
  } catch (err: any) {
    return res.status(400).json({ status: false, message: err.message });
  }
};

export const cancelBooking = async (req: Request, res: Response) => {
  try {
    const sale = await PlotSaleModel.findById(req.params.id);
    if (!sale) {
      return res
        .status(404)
        .json({ status: false, message: "Sale not found" });
    }

    if (sale.status === "cancelled") {
      return res
        .status(400)
        .json({ status: false, message: "Booking is already cancelled" });
    }

    const {
      reason,
      refundAmount,
      refundPaymentType,
      refundChequeNumber,
      refundProof,
    } = req.body;

    const refund = Number(refundAmount) || 0;

    if (refund < 0) {
      return res
        .status(400)
        .json({ status: false, message: "Refund amount cannot be negative" });
    }

    if (refund > sale.totalPaid) {
      return res.status(400).json({
        status: false,
        message: "Refund cannot exceed the amount already paid",
      });
    }

    // Record the refund in payment history for audit (as a reversal entry)
    if (refund > 0) {
      const count = await InstallmentModel.countDocuments({
        plotSaleId: sale._id,
      });

      await InstallmentModel.create({
        plotSaleId: sale._id,
        installmentNo: count + 1,
        amountPaid: refund,
        paymentType: refundPaymentType || "cash",
        chequeNumber: refundChequeNumber,
        paymentProof: refundProof,
        remainingAfterPayment: sale.remainingAmount,
        isReversal: true,
        remark: "Refund on cancellation",
      });
    }

    sale.status = "cancelled";
    sale.cancellationDetails = {
      reason,
      refundAmount: refund,
      refundPaymentType,
      refundChequeNumber,
      refundProof,
      cancelledAt: new Date(),
    };

    await sale.save();

    return res.status(200).json({
      status: true,
      message: "Booking cancelled successfully",
      data: sale,
    });
  } catch (err: any) {
    return res.status(400).json({ status: false, message: err.message });
  }
};
