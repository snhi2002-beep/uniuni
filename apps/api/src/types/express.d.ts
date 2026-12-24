import type { UserResponse } from "./user.js";

declare global {
  namespace Express {
    interface Request {
      thunderIDAuth?: import("@thunderid/express").ThunderIDExpressClient;
      thunderIDUserInfo: UserResponse;
    }
  }
}

export {};
