import { describe, expect, it } from "vitest";

describe("Firebase public configuration", () => {
  it("reaches the configured Firebase project without an invalid API key response", async () => {
    const apiKey = process.env.VITE_FIREBASE_API_KEY;
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID;

    expect(apiKey).toBeTruthy();
    expect(projectId).toBeTruthy();

    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents?pageSize=1&key=${apiKey}`
    );
    const body = await response.text();

    expect(body).not.toMatch(/API_KEY_INVALID/i);
    expect(body).not.toMatch(/API key not valid/i);
    expect([200, 401, 403, 404]).toContain(response.status);
  }, 15_000);

  it("does not expose clinic documents to an unauthenticated browser request", async () => {
    const apiKey = process.env.VITE_FIREBASE_API_KEY;
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/services/1?key=${apiKey}`
    );

    expect([401, 403]).toContain(response.status);
  }, 15_000);
});
