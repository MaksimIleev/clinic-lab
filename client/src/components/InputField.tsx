type InputFieldProps = {
    type: 'text' | 'password' | 'datetime-local'
    value: string
    onChange: (value: string) => void
    testId: string
    maxLength?: number
}

export default function InputField(props: InputFieldProps) {
    return (
        <input
            type={props.type}
            value={props.value}
            onChange={(e) => props.onChange(e.target.value)}
            data-testid={props.testId}
            maxLength={props.maxLength}
        />
    )
}