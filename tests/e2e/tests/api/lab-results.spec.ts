import test, { APIRequestContext, expect } from "@playwright/test";
import { ErrorResponse, LabResultsResponse } from "../../../../server/src/domain/types";

async function tokenFor(request: APIRequestContext, email: string, password: string): Promise<string> {
    const login = await request.post('/api/login', { data: { email, password } });
    expect(login.status()).toBe(200);
    const json = await login.json();
    return json.token;
}

const DOCTOR = { username: 'doctor1@example.com', password: 'test-password1', role: 'doctor' };
const FRONT_DESK = { username: 'desk1@example.com', password: 'test-password3', role: 'front_desk' };

test(`200, both results with their real values, with role 'doctor'`, async ({ request }) => {
    const token = await tokenFor(request, DOCTOR.username, DOCTOR.password);

    const response = await request.get('/api/patients/1/lab-results', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.labResults).toEqual([
        {
            "id": 1,
            "visitId": 1,
            "testName": "Hemoglobin A1c",
            "value": 5.4,
            "unit": "%",
            "status": "final"
        },
        {
            "id": 2,
            "visitId": 1,
            "testName": "LDL cholesterol",
            "value": 128,
            "unit": "mg/dL",
            "status": "final"
        }
    ])
});

test(`200, three results; the pending one has value: null, with role 'doctor'`, async ({ request }) => {
    const token = await tokenFor(request, DOCTOR.username, DOCTOR.password);

    const response = await request.get<LabResultsResponse>('/api/patients/4/lab-results', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.labResults).toHaveLength(3);

    const pending = json.labResults.filter((r) => r.status === 'pending');
    expect(pending).toHaveLength(1);
    expect(pending[0]).toEqual({
        "id": 4,
        "visitId": 6,
        "testName": "Ferritin",
        "value": null,
        "unit": "ng/mL",
        "status": "pending"
    });
});

test(`200, empty list, with role 'doctor'`, async ({ request }) => {
    const token = await tokenFor(request, DOCTOR.username, DOCTOR.password);

    const response = await request.get<LabResultsResponse>('/api/patients/8/lab-results', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.labResults).toEqual([]);
});

test(`404 and the error body with role 'doctor'`, async ({ request }) => {
    const token = await tokenFor(request, DOCTOR.username, DOCTOR.password);

    const response = await request.get<ErrorResponse>('/api/patients/9999/lab-results', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(404);
    const json = await response.json();
    expect(json).toEqual({ error: 'Patient not found' });
});

test(`400 and the error body (malformed param), with role 'doctor'`, async ({ request }) => {
    const token = await tokenFor(request, DOCTOR.username, DOCTOR.password);

    const response = await request.get<ErrorResponse>('/api/patients/%20UNION%20SELECT/lab-results', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(400);
    const json = await response.json();
    expect(json).toEqual({ error: 'Invalid patient id parameter' });
});

test(`401, { error: 'Unauthorized' } (no headers)'`, async ({ request }) => {
    const response = await request.get<ErrorResponse>('/api/patients/1/lab-results');
    expect(response.status()).toBe(401);
    const json = await response.json();
    expect(json).toEqual({ error: 'Unauthorized' });
});

test(`401, { error: 'Unauthorized' } (made-up token)`, async ({ request }) => {
    const response = await request.get<ErrorResponse>('/api/patients/1/lab-results', {
        headers: { 'Authorization': `Bearer abcdef123456` }
    });
    expect(response.status()).toBe(401);
    const json = await response.json();
    expect(json).toEqual({ error: 'Unauthorized' });
});

test(`200, with role 'front_desk'`, async ({ request }) => {
    const token = await tokenFor(request, FRONT_DESK.username, FRONT_DESK.password);

    const response = await request.get<LabResultsResponse>('/api/patients/4/lab-results', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.labResults).toHaveLength(3);
});

test(`401, { error: 'Unauthorized' } with unknown patient id'`, async ({ request }) => {
    const response = await request.get<ErrorResponse>('/api/patients/9999/lab-results');
    expect(response.status()).toBe(401);
    const json = await response.json();
    expect(json).toEqual({ error: 'Unauthorized' });
});