import express, { type Express, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { thunderID } from "@thunderid/express";
import loginRouter from "./modules/auth/auth.router.js";
import { configs } from "./configs/dotenv.config.js";
import postRouter from "./modules/post/post.router.js";
import messageRouter from "./modules/message/message.router.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { db } from "./prisma/db.js";

const app: Express = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || configs.cors_origins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true, limit: "32kb" }));

app.use(
  thunderID({
    baseUrl: configs.base_url,
    clientId: configs.client_id,
    clientSecret: configs.client_secret,
    afterSignInUrl: `${configs.frontend_url}/login`,
    afterSignOutUrl: `${configs.frontend_url}/logout`,
    onSignIn: (res: Response) => res.redirect(configs.frontend_url),
    onSignOut: (res: Response) => res.redirect(configs.frontend_url),
  }),
);

app.get("/health", async (_req, res, next) => {
  try {
    await Promise.all([
      db.orm.public.Post.limit(1).first(),
      db.orm.public.Message.limit(1).first(),
    ]);
    res.status(200).json({
      success: true,
      message: "API and database schema are healthy",
    });
  } catch (error) {
    next(error);
  }
});

app.use("/", loginRouter);
app.use("/post", postRouter);
app.use("/message", messageRouter);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorMiddleware);

export default app;
