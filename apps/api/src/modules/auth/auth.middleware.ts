import { RequestHandler } from "express";
import { configs } from "../../configs/dotenv.config.js";

export const requireAuth: RequestHandler = async (req, res, next) => {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      res.set('WWW-Authenticate', 'Bearer realm="thunderid-express-quickstart"');
      return res.status(401).json({
        error: 'unauthorized',
        message: 'Missing or malformed Authorization header. Expected: Authorization: Bearer <access_token>',
      });
    }

    let response;
    try {
      response = await fetch(`${configs.base_url}/oauth2/userinfo`, {
        headers: {Authorization: `Bearer ${token}`},
      });
    } catch {
      return res.status(502).json({
        error: 'bad_gateway',
        message: 'Could not reach ThunderID to validate the access token.',
      });
    }

    if (!response.ok) {
      res.set('WWW-Authenticate', 'Bearer error="invalid_token"');
      return res.status(401).json({
        error: 'invalid_token',
        message: 'The access token is invalid or expired. Get a fresh one at /token.',
      });
    }

    req.thunderIDUserInfo = await response.json();
    next();
};