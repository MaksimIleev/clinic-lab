import { useEffect, useState } from "react";
import { PatientListItem, listPatients } from "../api";

type PatientsState =
    | { status: 'loading' }
    | { status: 'error', message: string }
    | { status: 'success', patients: PatientListItem[] }

export default function usePatients(q: string): PatientsState {
    const [state, setState] = useState<PatientsState>({ status: 'loading'})

    useEffect(() => {
        let current = true;
        const timer = setTimeout(() => {
        listPatients(q)
            .then((list) => {
            if (!current) return;
            setState({status: 'success', patients: list});
            })
            .catch((err: Error) => current && setState({ status: 'error', message: err.message }));
        }, 250);
        return () => {
        current = false;
        clearTimeout(timer);
        };
    }, [q]);

    return state;
}