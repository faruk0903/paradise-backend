import express from "express";
import {
  createSite,
  getSiteById,
  getSites,
  updateSite,
} from "../../controller/admin/siteController";

const SiteRouter = express.Router();

SiteRouter.post("/", createSite);
SiteRouter.get("/", getSites);
SiteRouter.get("/:id", getSiteById);
SiteRouter.put("/:id", updateSite);
export default SiteRouter;
