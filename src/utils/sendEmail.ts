import nodemailer from "nodemailer";
import fs from "fs";
import ejs from "ejs";
import dotenv from "dotenv";
import { UserI } from "../model/userModel";
dotenv.config();

export const sendEmail = async (
  user: any,
  title: any,
  emailTemplatePath: any,
  extraParams: any = {}
) => {
  try {
    const { name, email } = user;
    // Read the email template file
    const templatePath = `${process.cwd()}/templates/${emailTemplatePath}`;
    const fileContent = fs.readFileSync(templatePath, "utf8");

    // Replace placeholders in the template
    const emailContent = fileContent
      .replace("[USER_NAME]", name || "")
      .replace("[RESET_LINK]", extraParams.resetLink || "")
      .replace("[USER_EMAIL]", extraParams.email || "N/A")
      .replace("[USER_SUBJECT]", extraParams.subject || "")
      .replace("[USER_MESSAGE]", extraParams.message || "")
      .replace("[MAIL_TITLE]", extraParams.heading || "");

    // Compile the EJS template
    const compiledTemplate = ejs.compile(emailContent, {
      filename: templatePath,
    });

    // Create the context for the template
    const context = {
      title,
      name,
      emailContent,
      emailAdminInfo: extraParams.adminInfo || "For any support, contact us.",
      companyName: "T & G Shoes",
    };

    // Generate the final HTML email
    const htmlContent = compiledTemplate(context)
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&#34;/g, '"');

    // Send the email
    await mailNotification(email, title, "", htmlContent);
  } catch (error) {
    console.error("Error sending email: ", error);
  }
};

export const mailNotification = async (
  to: any,
  subject: any,
  text: any,
  html: any
) => {
  try {
    const smtpEmail = process.env.SMTP_MAIL;
    const smtpPassword = process.env.SMTP_PASSWORD;

    if (!smtpEmail || !smtpPassword) {
      throw new Error("SMTP credentials are not set in environment variables.");
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpEmail,
        pass: smtpPassword,
      },
    });

    const mailOptions = {
      from: smtpEmail,
      to,
      subject,
      text,
      html,
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending email notification: ", error);
  }
};
