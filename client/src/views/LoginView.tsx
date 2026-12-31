import { type FormEvent, useState } from 'react';
import InputField from '../components/InputField';
import { login } from '../api'

type StatusState =
| { status: 'idle' }
| { status: 'submitting' }
| { status: 'error', message: string }

export function LoginView( props: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState<StatusState>({ status: 'idle' });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setState({ status: 'submitting' });
    try {
      await login(email, password);
      props.onLogin();
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Failed to login'})
    }
  }

  return (
    <section>
      <h2>Staff login</h2>
      <form noValidate onSubmit={onSubmit} data-testid="login-form">
        <p><label>Email <InputField type="text" value={email} onChange={ setEmail } testId="login-email" /></label></p>
        <p><label>Password <InputField type="password" value={password} onChange={ setPassword } testId="login-password" /></label></p>
        <button disabled={state.status === 'submitting'} type="submit" data-testid="login-submit">Log in</button>
      </form>
      {state.status === 'error' && <p role="alert" data-testid="login-error">{ state.message }</p>}
    </section>
  );
}
