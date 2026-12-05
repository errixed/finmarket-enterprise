import test from "node:test";
import assert from "node:assert/strict";

const baseUrl = (
    process.env.GATEWAY_URL ||
    "http://localhost:8080"
).replace(/\/+$/, "");

async function request(path, options = {}) {
    return fetch(`${baseUrl}${path}`, {
        ...options,
        redirect: "manual",
        signal: AbortSignal.timeout(10000)
    });
}

test("Gateway: frontend health is available", async () => {
    const response = await request("/health");

    assert.equal(response.status, 200);

    const result = await response.json();

    assert.equal(result.success, true);

    assert.equal(
        result.data.application,
        "finmarket-enterprise-frontend"
    );

    assert.equal(result.data.status, "OK");
});

test("Gateway: backend health is available", async () => {
    const response = await request("/api/v1/health");

    assert.equal(response.status, 200);

    const result = await response.json();

    assert.equal(result.success, true);
    assert.equal(result.data.database, "CONNECTED");
});

test("Gateway: homepage is served by Next.js", async () => {
    const response = await request("/");

    assert.equal(response.status, 200);

    assert.match(
        response.headers.get("content-type") || "",
        /text\/html/i
    );

    const html = await response.text();

    assert.match(html, /FinMarket/i);
});

test("Gateway: Next.js static resources are available", async () => {
    const response = await request("/");

    assert.equal(response.status, 200);

    const html = await response.text();

    const match = html.match(
        /(?:src|href)="([^"]*\/_next\/static\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/
    );

    assert.ok(
        match,
        "No Next.js static resource was found."
    );

    const assetUrl = new URL(match[1], baseUrl);

    assert.equal(
        assetUrl.origin,
        new URL(baseUrl).origin
    );

    const assetResponse = await request(
        `${assetUrl.pathname}${assetUrl.search}`
    );

    assert.equal(assetResponse.status, 200);

    const content = await assetResponse.text();

    assert.ok(content.length > 0);
});

test("Gateway: login page is available", async () => {
    const response = await request("/login");

    assert.equal(response.status, 200);

    assert.match(
        response.headers.get("content-type") || "",
        /text\/html/i
    );
});

test("Gateway: registration route is available", async () => {
    const response = await request("/register");

    assert.equal(response.status, 200);
});

test("Gateway: public advisor directory is available", async () => {
    const response = await request("/advisors");

    assert.equal(response.status, 200);
});

test("Gateway: public advisor API is available", async () => {
    const response = await request("/api/v1/advisors");

    assert.equal(response.status, 200);

    const result = await response.json();

    assert.equal(result.success, true);
    assert.ok(Array.isArray(result.data));
});

test("Gateway: protected identity API rejects anonymous access", async () => {
    const response = await request("/api/v1/auth/me");

    assert.equal(response.status, 401);
});

test("Gateway: protected CRM API rejects anonymous access", async () => {
    const response = await request("/api/v1/leads");

    assert.equal(response.status, 401);
});

test("Gateway: unknown API routes return JSON errors", async () => {
    const response = await request(
        "/api/v1/unknown-route"
    );

    assert.equal(response.status, 404);

    assert.match(
        response.headers.get("content-type") || "",
        /application\/json/i
    );

    const result = await response.json();

    assert.equal(result.success, false);
});

test("Gateway: unknown frontend routes return not found", async () => {
    const response = await request(
        "/unknown-frontend-route"
    );

    assert.equal(response.status, 404);
});

test("Gateway: development reference routes are unavailable", async () => {
    const paths = [
        "/dev-ui",
        "/dev-ui/create",
        "/dev-ui/edit"
    ];

    for (const path of paths) {
        const response = await request(path);

        assert.equal(
            response.status,
            404,
            `${path} must not be available in production.`
        );
    }
});

test("Gateway: required security headers are present", async () => {
    const response = await request("/");

    assert.equal(response.status, 200);

    assert.equal(
        response.headers.get("x-content-type-options"),
        "nosniff"
    );

    assert.equal(
        response.headers.get("x-frame-options"),
        "DENY"
    );

    assert.equal(
        response.headers.get("referrer-policy"),
        "strict-origin-when-cross-origin"
    );

    assert.ok(
        response.headers.get("permissions-policy")
    );
});