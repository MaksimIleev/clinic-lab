import { useEffect, useState } from 'react'
import type { Visit } from '../../../server/src/domain/types'
import { getPatientAppointments } from '../api'

type PatientBookingState =
    | { status: 'loading' }
    | { status: 'success', appointments: Visit[]}
    | { status: 'error', message: string }

export default function AppointmentsPanel(props: {patientId: number}) {
    const [state, setState] = useState<PatientBookingState>({ status: 'loading'})

    useEffect(() => {
        let current = true;
        getPatientAppointments(props.patientId)
        .then((result) => {
            if(!current) return;
            setState({ status: 'success', appointments: result })
        })
        .catch((err: Error) => current && setState({ status: 'error', message: err.message }));
        return () => {
         current = false;
        }
    }, [props.patientId]);

    return (
        <section>
            {state.status === 'loading' && <p role="status" data-testid="appointments-info">Loading...</p>}
            {state.status === 'error' && <p role="alert" data-testid="appointments-error">{state.message}</p>}
            {state.status === 'success' && state.appointments.length === 0 && <p data-testid="appointments-empty">No appointments</p>}
            {state.status === 'success' && state.appointments.length > 0 &&
            <table data-testid="appointments-table">
            <thead>
                <tr>
                    <th>Id</th><th>Patient id</th><th>Scheduled At</th><th>Reason</th><th>Status</th>
                </tr>
            </thead>
            <tbody>
            {state.appointments.map((v) => (
                <tr key={v.id} data-testid={`appointment-row-${v.id}`}>
                    <td>{v.id}</td>
                    <td>{v.patientId}</td>
                    <td>{v.scheduledAt}</td>
                    <td>{v.reason}</td>
                    <td>{v.status}</td>
                </tr>
            ))}
            </tbody>
            </table>}
        </section>
    )
}