import type { Request } from "express";

export const getSession = async (req: Request) => {
  const client = req.thunderIDAuth;
  const sessionId = client && req.cookies?.[client.getSessionCookieName()];
  if (!client || !sessionId) return {signedIn: false, accessToken: null, user: null};
  const signedIn = (await client.isSignedIn(sessionId)) ?? false;
  if (!signedIn) return {signedIn: false, accessToken: null, user: null};
  const [accessToken, user] = await Promise.all([client.getAccessToken(sessionId), client.getUser(sessionId)]);
  return {signedIn, accessToken, user};
}
