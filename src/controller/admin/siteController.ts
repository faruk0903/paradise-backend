import { Request, Response } from "express";
import SiteModel from "../../model/siteModel";

export const createSite = async (req: Request, res: Response) => {
  try {
    const site = await SiteModel.create(req.body);
    res.status(200).json({
      status: true,
      message: "successfully add new site",
      data: site,
    });
  } catch (err: any) {
    res.status(400).json({ message: err.message });
  }
};

export const updateSite = async (req: Request, res: Response) => {
  try {
    const site = await SiteModel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    res.json(site);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const getSites = async (req: Request, res: Response) => {
  try {
    const value = req.query.search ? req.query.search.toString() : "";

    const search = value.trim();
    let query = {};
    query = {
      $or: [{ siteName: { $regex: search, $options: "i" } }],
    };
    const sites = await SiteModel.find(query).sort({ createdAt: -1 });
    return res.status(200).json({
      status: true,
      message: "Sites fetched successfully.",
      data: sites,
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const getSiteById = async (req: Request, res: Response) => {
  try {
    const site = await SiteModel.findById(req.params.id);

    if (!site) {
      return res.status(404).json({ message: "Site not found" });
    }

    return res.status(200).json({
      status: true,
      message: "Site fetched successfully.",
      data: site,
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};
