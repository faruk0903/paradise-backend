import { Request, Response } from "express";

export const uploadDoc = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: false,
        message: "No file selected",
      });
    }

    const fileUrl = `${req.protocol}://${req.get(
      "host"
    )}/public/assets/documents/${req.file.filename}`;

    res.status(200).json({
      status: true,
      message: "File uploaded successfully",
      url: fileUrl,
      fileName: req.file.filename,
    });
  } catch (error: any) {
    res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};
