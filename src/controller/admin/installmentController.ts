import { Request, Response } from "express";
import PlotSaleModel from "../../model/plotSaleModel";
import InstallmentModel from "../../model/installmentModel";

export const adjustAdvancePayment = async (req: Request, res: Response) => {
  try {
    const {
      plotSaleId,
      oldAdvanceAmount,
      newAdvanceAmount,
      paymentType,
      chequeNumber,
      paymentProof,
    } = req.body;

    const sale = await PlotSaleModel.findById(plotSaleId);
    if (!sale) {
      return res
        .status(404)
        .json({ status: false, message: "Sale not found" });
    }

    const diff = Number(newAdvanceAmount) - Number(oldAdvanceAmount);

    if (diff === 0) {
      return res
        .status(400)
        .json({ status: false, message: "No change in advance amount" });
    }
    if (diff > sale.remainingAmount) {
      return res.status(400).json({
        status: false,
        message: "Adjustment exceeds remaining amount",
      });
    }

    const count = await InstallmentModel.countDocuments({ plotSaleId });

    await InstallmentModel.create({
      plotSaleId,
      installmentNo: count + 1,
      amountPaid: diff,
      paymentType,
      chequeNumber,
      paymentProof,
      remainingAfterPayment: sale.remainingAmount - diff,
      isReversal: diff < 0,
      remark: diff > 0 ? "Advance increased" : "Advance reduced",
    });

    sale.totalPaid += diff;
    sale.remainingAmount -= diff;

    if (sale.remainingAmount === 0) {
      sale.status = "completed";
    } else {
      sale.status = "active";
    }
    await sale.save();

    return res.status(200).json({
      status: true,
      message: "Advance payment adjusted successfully",
      data: {
        totalPaid: sale.totalPaid,
        remainingAmount: sale.remainingAmount,
      },
    });
  } catch (err: any) {
    return res.status(400).json({ status: false, message: err.message });
  }
};

export const addInstallment = async (req: Request, res: Response) => {
  try {
    const {
      plotSaleId,
      amountPaid,
      paymentType,
      chequeNumber,
      paymentProof,
      remark,
    } = req.body;

    const sale = await PlotSaleModel.findById(plotSaleId);
    if (!sale) {
      return res
        .status(404)
        .json({ status: false, message: "Sale not found" });
    }

    if (sale.status === "cancelled") {
      return res.status(400).json({
        status: false,
        message: "Cannot add payment to a cancelled booking",
      });
    }

    const amount = Number(amountPaid);
    if (!amount || amount <= 0) {
      return res.status(400).json({
        status: false,
        message: "Amount must be greater than zero",
      });
    }

    if (amount > sale.remainingAmount) {
      return res
        .status(400)
        .json({ status: false, message: "Amount exceeds remaining" });
    }

    const count = await InstallmentModel.countDocuments({ plotSaleId });

    const remaining = sale.remainingAmount - amount;

    const installment = await InstallmentModel.create({
      plotSaleId,
      installmentNo: count + 1,
      amountPaid: amount,
      paymentType,
      chequeNumber,
      paymentProof,
      remark,
      remainingAfterPayment: remaining,
    });

    sale.totalPaid += amount;
    sale.remainingAmount = remaining;

    if (remaining === 0) {
      sale.status = "completed";
    }

    await sale.save();

    return res.status(201).json({
      status: true,
      message: "Installment added successfully",
      data: installment,
    });
  } catch (err: any) {
    return res.status(400).json({ status: false, message: err.message });
  }
};

export const getInstallmentsBySale = async (req: Request, res: Response) => {
  try {
    const installments = await InstallmentModel.find({
      plotSaleId: req.params.plotSaleId,
    }).sort({ installmentNo: 1 });

    return res.status(200).json({
      status: true,
      message: "Installments fetched successfully",
      data: installments,
    });
  } catch (err: any) {
    return res.status(500).json({ status: false, message: err.message });
  }
};
