import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Field, Input } from '../components/ui';
import { errorMessage } from '../components/feedback';
import { getSettings } from '../lib/api';
import { useAuth } from '../lib/auth';
import { legacyUrl } from '../nav';

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const settings = getSettings();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('请输入邮箱和密码');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="login-brand">
          {settings.logo ? <img src={settings.logo} alt="" className="brand-logo" /> : <div className="brand-mark brand-mark-lg">{settings.title.slice(0, 1)}</div>}
          <h1>{settings.title}</h1>
          <p>登录管理后台</p>
        </div>
        <Field label="邮箱">
          <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus placeholder="admin@example.com" />
        </Field>
        <Field label="密码">
          <span className="input-group">
            <Input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="input-suffix input-suffix-btn" onClick={() => setShow((v) => !v)} aria-label={show ? '隐藏密码' : '显示密码'}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </Field>
        {error && <div className="form-error" role="alert">{error}</div>}
        <Button type="submit" variant="primary" loading={busy} className="btn-block">
          登录
        </Button>
        <a className="login-legacy" href={legacyUrl('/sign-in')}>使用旧版后台登录</a>
      </form>
    </div>
  );
}
