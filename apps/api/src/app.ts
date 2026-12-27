import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import session from "express-session";
import cookieParser from 'cookie-parser';
import postRouter from "./modules/post/post.router.js";
import oauthRouter from "./modules/oauth/oauth.router.js";
import authRouter from "./modules/auth/auth.router.js";
import { configs } from "./configs/dotenv.config.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

const app: Express = express();


app.use(helmet());
app.use(cors());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use(
  session({
    name: configs.cookie_name,
    secret: configs.session_secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: configs.app_env === "prod",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24, 
    },
  }),
);

app.use(errorMiddleware)

app.use("/auth", authRouter)
app.use("/oauth", oauthRouter);
app.use("/post", postRouter)


export default app;
