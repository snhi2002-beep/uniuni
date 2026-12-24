import {
  afterEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { Request, Response } from "express";
import { requireAuth } from "../auth.middleware";

function makeRequest(authorization?: string): Request {
  return {
    headers: authorization ? { authorization } : {},
  } as unknown as Request;
}

function makeResponse() {
  const response = {
    set: jest.fn().mockReturnThis(),
    vary: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };

  return response as unknown as Response & {
    set: ReturnType<typeof jest.fn>;
    vary: ReturnType<typeof jest.fn>;
    status: ReturnType<typeof jest.fn>;
    json: ReturnType<typeof jest.fn>;
  };
}

describe("requireAuth", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("rejects requests without a Bearer token", async () => {
    const request = makeRequest();
    const response = makeResponse();
    const next = jest.fn();
    const fetchSpy = jest.spyOn(global, "fetch");

    await requireAuth(request, response, next);

    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.set).toHaveBeenCalledWith(
      "WWW-Authenticate",
      'Bearer realm="uniuni-api"',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when ThunderID rejects the token", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue(
      new Response(null, { status: 401 }),
    );
    const response = makeResponse();
    const next = jest.fn();

    await requireAuth(makeRequest("Bearer expired-token"), response, next);

    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "invalid_token" }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 502 when ThunderID cannot be reached", async () => {
    jest.spyOn(global, "fetch").mockRejectedValue(new Error("network unavailable"));
    const response = makeResponse();
    const next = jest.fn();

    await requireAuth(makeRequest("Bearer valid-token"), response, next);

    expect(response.status).toHaveBeenCalledWith(502);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "identity_provider_unavailable" }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 502 when ThunderID returns an unreadable identity", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue(
      new Response("not-json", { status: 200 }),
    );
    const response = makeResponse();
    const next = jest.fn();

    await requireAuth(makeRequest("Bearer valid-token"), response, next);

    expect(response.status).toHaveBeenCalledWith(502);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "invalid_identity_response" }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("attaches a valid ThunderID subject to the request", async () => {
    const fetchSpy = jest.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          sub: "member-123",
          given_name: "Alex",
          family_name: "Member",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const request = makeRequest("Bearer valid-token");
    const response = makeResponse();
    const next = jest.fn();

    await requireAuth(request, response, next);

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining("/oauth2/userinfo"),
      expect.objectContaining({
        headers: { Authorization: "Bearer valid-token" },
      }),
    );
    expect(request.thunderIDUserInfo).toMatchObject({
      sub: "member-123",
      given_name: "Alex",
    });
    expect(next).toHaveBeenCalledTimes(1);
  });
});
