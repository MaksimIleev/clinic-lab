export async function GET() {
    console.log('MARK_ROUTE_STATUS GET /api/status');
    return Response.json({ ok: true, checkedAt: new Date().toISOString() })
}