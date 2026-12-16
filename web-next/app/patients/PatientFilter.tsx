'use client';

import { useState } from "react";

export default function PatientFilter({ names }: { names: string[] }) {
    const [q, setQ] = useState<string>('');
    const [status, setStatus] = useState<string>();

    console.log('MARK_CLIENT_FILTER');
    const shown = names.filter((n) => n.toLowerCase().includes(q.toLowerCase()));

    async function onStatusCheck(): Promise<void> {
        const res = await fetch('/api/status');
        const body = (await res.json()) as { ok: boolean, checkedAt: string };
        setStatus(`ok: ${body.ok}, checkedAt: ${body.checkedAt}`);
    }

    return (
        <section>
            {status && <p data-testid="next-status">{ status }</p>}
            <button data-testid="next-status-check" onClick={onStatusCheck}>Check status</button>
            <input
                data-testid="next-filter"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                type="search"
                placeholder="Search for patient"
            />
            <ul>
               {shown.length > 0 && shown.map((n) => (
                    <li key={n}>{n}</li>
                ))
               }
            </ul>
        </section>
    )
}
