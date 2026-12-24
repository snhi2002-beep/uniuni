import type { ThunderIDClient, ThunderIDExpressClient, User } from "@thunderid/express";
import { UserResponse } from "./user";

declare global {
  namespace Express {
    interface Request {
      thunderIDAuth?: ThunderIDExpressClient;
      thunderIDUserInfo: UserResponse;
    }
  }
}

export {};