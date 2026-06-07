import mongoose, { Schema, Document } from "mongoose";

interface IInstallment {
  plotSaleId: mongoose.Types.ObjectId;
  installmentNo: number;
  amountPaid: number;
  paymentType: "cash" | "cheque" | "online";
  chequeNumber?: string;
  paymentProof?: string;
  remainingAfterPayment: number;
  isReversal: boolean;
  remark?: string;
}

const installmentSchema = new Schema<IInstallment>(
  {
    plotSaleId: {
      type: Schema.Types.ObjectId,
      ref: "PlotSale",
      required: true,
    },

    installmentNo: { type: Number, required: true },

    amountPaid: { type: Number, required: true },

    paymentType: {
      type: String,
      enum: ["cash", "cheque", "online"],
      required: true,
    },

    chequeNumber: { type: String },
    paymentProof: { type: String },

    remainingAfterPayment: { type: Number, required: true },
    isReversal: {
      type: Boolean,
      default: false,
    },
    remark: {
      type: String,
    },
  },
  { timestamps: true }
);

const InstallmentModel = mongoose.model("Installment", installmentSchema);

export default InstallmentModel;
