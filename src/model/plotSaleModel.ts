import mongoose from "mongoose";

interface ICancellationDetails {
  reason?: string;
  refundAmount: number;
  refundPaymentType?: "cash" | "cheque" | "online";
  refundChequeNumber?: string;
  refundProof?: string;
  cancelledAt: Date;
}

interface IPlotSale {
  siteId: mongoose.Types.ObjectId;
  customerName: string;
  customerMobile: string;
  plotNumbers: string[];
  sqYards: number;
  rate: number;
  totalAmount: number;
  paymentDurationMonths: number;
  totalPaid: number;
  remainingAmount: number;
  status: "active" | "completed" | "cancelled";
  cancellationDetails?: ICancellationDetails;
}

const plotSaleSchema = new mongoose.Schema<IPlotSale>(
  {
    siteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
      required: true,
    },

    customerName: { type: String, required: true },
    customerMobile: { type: String, required: true },

    plotNumbers: {
      type: [String],
      required: true,
    },

    sqYards: { type: Number, required: true },
    rate: { type: Number, required: true },

    totalAmount: { type: Number, required: true },

    paymentDurationMonths: { type: Number, required: true },

    totalPaid: { type: Number, default: 0 },
    remainingAmount: { type: Number, required: true },

    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active",
    },

    cancellationDetails: {
      reason: { type: String },
      refundAmount: { type: Number, default: 0 },
      refundPaymentType: {
        type: String,
        enum: ["cash", "cheque", "online"],
      },
      refundChequeNumber: { type: String },
      refundProof: { type: String },
      cancelledAt: { type: Date },
    },
  },
  { timestamps: true }
);

const PlotSaleModel = mongoose.model("PlotSale", plotSaleSchema);

export default PlotSaleModel;
