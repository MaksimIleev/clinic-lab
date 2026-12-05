import test, { APIRequestContext, expect } from "@playwright/test";

async function tokenFor(request: APIRequestContext, email: string, password: string): Promise<string> {
    const login = await request.post('/api/login', { data: { email, password }});
    expect(login.status()).toBe(200);
    const json = await login.json();
    return json.token;
}

test("Auth header required to identify the role", async ({ request }) => {
    const response = await request.get('/api/admin/visits');
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
});

test("GET /api/admin/visits with `front_desk` fails", async ({ request }) => {
    // get token
    const token = await tokenFor(request, 'desk1@example.com', 'test-password3');

    const response = await request.get('/api/admin/visits', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
});

test("GET /api/admin/visits with no auth, x-role: doctor", async ({ request }) => {
    const response = await request.get('/api/admin/visits', {
        headers: { 'X-Role': 'doctor' }
    });
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
});

test("GET /api/admin/visits with auth, x-role: doctor", async ({ request }) => {
    // get token
    const token = await tokenFor(request, 'desk1@example.com', 'test-password3');

    const response = await request.get('/api/admin/visits', {
        headers: {
            'Authorization': `Bearer ${token}`,
            'X-Role': 'doctor'
        }
    });
    expect(response.status()).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
});

test("GET /api/admin/visits with `doctor` passes", async ({ request }) => {
    // get token
    const token = await tokenFor(request, 'doctor1@example.com', 'test-password1');

    const response = await request.get('/api/admin/visits', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
});

test("GET /api/front-desk/schedule with `front_desk` passes", async ({ request }) => {
    // get token
    const token = await tokenFor(request, 'desk1@example.com', 'test-password3');

    const response = await request.get('/api/front-desk/schedule', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
});

test('GET /api/front-desk/schedule with `doctor` fails', async ({ request }) => {
    // get token
    const doctorToken = await tokenFor(request, 'doctor1@example.com', 'test-password1');

    const res = await request.get('/api/front-desk/schedule', {
        headers: { 'Authorization': `Bearer ${doctorToken}` }
    });
    expect(res.status()).toBe(403);
    expect(await res.json()).toEqual({ error: 'Forbidden' });
});

test('GET /api/front-desk/schedule with no token fails', async ({ request }) => {
    const res = await request.get('/api/front-desk/schedule', {
        headers: { 'Authorization': `` }
    });
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
});
