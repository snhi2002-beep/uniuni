import express, {type Express, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import loginRouter from "./modules/auth/auth.router.js";
import { configs } from "./configs/dotenv.config.js";
import cookieParser from 'cookie-parser';
import { thunderID } from '@thunderid/express';
import postRouter from "./modules/post/post.router.js";
import messageRouter from "./modules/message/message.router.js";

const app: Express = express();


app.use(helmet());
app.use(cors());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
    thunderID({
      baseUrl: configs.base_url,
      clientId: configs.client_id,
      clientSecret: configs.client_secret,
      afterSignInUrl: 'http://localhost:5000/login',
      afterSignOutUrl: 'http://localhost:5000/logout',
      onSignIn: (res: Response) => res.redirect('/'),
      onSignOut: (res: Response) => res.redirect('/'),
    }),
  );

  
app.get("/", (req, res) => {
  res.send('<a href="/login">login</a>');
});


app.use("/", loginRouter);
app.use("/post", postRouter)
app.use("/message", messageRouter)


export default app;
