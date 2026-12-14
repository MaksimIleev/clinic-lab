import type { LabResult } from "../../../server/src/domain/types";
import { countPending } from "../lib/labStats";

export function LabResultsTable(props: { results: LabResult[]}) {
    return (
        <>
        <p data-testid="lab-pending-count">{countPending(props.results)} pending</p>
        <table data-testid="lab-results-table">
            <thead>
                <tr><th>Test</th><th>Value</th><th>Unit</th><th>Status</th></tr>
            </thead>
            <tbody>
            {props.results.map((r) => (
              <tr key={r.id} data-testid={`lab-row-${r.id}`}>
                <td>{r.testName}</td>
                <td data-testid={`lab-value-${r.id}`}>{r.value ?? '—'}</td>
                <td>{r.unit}</td>
                <td>{r.status }</td>
             </tr>
            ))}
            </tbody>
        </table>
        </>
    )
}