import express, { Express, Request, Response } from "express";
import connect from "./src/config/db";
import cors from "cors";
import bodyParser from "body-parser";
import mainRouter from "./src/routes/mainRoutes";
import path from "path";
const app = express();
const port = process.env.PORT || 5000;
connect();

const corsOptions: Object = {
  origin: "*",
  credentials: true,
  optionSuccessStatus: 200,
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("app/public"));
app.use("/public", express.static(path.join(__dirname, "public")));
app.use("", mainRouter);
app.get("/", (req: Request, res: Response) => {
  res.send("welcome paradise website");
});

app.listen(port, () => {
  console.log(`Server is runnning at http://localhost:${port}`);
});
