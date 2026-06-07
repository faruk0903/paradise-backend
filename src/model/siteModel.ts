import mongoose from "mongoose";
interface ISite {
  siteName: string;
  location: string;
  description: string;
}
const siteSchema = new mongoose.Schema<ISite>(
  {
    siteName: { type: String, required: true, unique: true },
    location: { type: String },
    description: { type: String },
  },
  { timestamps: true }
);

const SiteModel = mongoose.model("Site", siteSchema);

export default SiteModel;
  