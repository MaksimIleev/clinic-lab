import { useEffect, useState } from "react";
import { listPatients } from "../api";
import type { PatientListItem } from "../../../server/src/domain/types";

type PatientsState =
    | { status: 'loading' }
    | { status: 'error', message: string }
    | { status: 'success', patients: PatientListItem[] }

export default function usePatients(q: string): PatientsState {
    const [state, setState] = useState<PatientsState>({ status: 'loading'})

    useEffect(() => {
        const controller = new AbortController();
        const timer = setTimeout(() => {
        listPatients(q, controller.signal)
            .then((list) => {
            if (controller.signal.aborted) return;
            setState({status: 'success', patients: list});
            })
            .catch((err: Error) => !controller.signal.aborted && setState({ status: 'error', message: err.message }));
        }, 250);
        return () => {
        controller.abort();
        clearTimeout(timer);
        };
    }, [q]);

    return state;
}