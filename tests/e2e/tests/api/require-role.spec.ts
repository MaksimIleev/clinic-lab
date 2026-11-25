import test, { expect } from "@playwright/test";

test("X-Role header missing error", async ({ request }) => {
    const response = await request.get('/api/admin/visits');
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
});

test("X-Role header wrong value error", async ({ request }) => {
    const response = await request.get('/api/admin/visits', { headers: { 'X-Role': 'front_desk' } });
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
});

test("X-Role header `doctor` passes", async ({ request }) => {
    const response = await request.get('/api/admin/visits', { headers: { 'X-Role': 'doctor' } });
    expect(response.status()).toBe(200);
});

test("X-Role header name is case-insensitive", async ({ request }) => {
    const response = await request.get('/api/admin/visits', { headers: { 'x-role': 'doctor' } });
    expect(response.status()).toBe(200);
});

test("X-Role header `front_desk` passes", async ({ request }) => {
    const response = await request.get('/api/front-desk/schedule', { headers: { 'X-Role': 'front_desk' } });
    expect(response.status()).toBe(200);
});

test("Wrong header for front-desk", async ({ request }) => {
    const response = await request.get('/api/front-desk/schedule', { headers: { 'X-Role': 'doctor' } });
    expect(response.status()).toBe(403);
});
