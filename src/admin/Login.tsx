import { useState, type FormEvent } from 'react'
import { Button } from '../sections/Button'
import { api } from './api'

export function Login({ onDone }: { onDone: () => void }) {
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { await api.login(user, pass); setPass(''); onDone() } catch (x) { setErr(x instanceof Error ? x.message : 'falhou') } finally { setBusy(false) }
  }
  return (
    <form className="panel login" onSubmit={submit} aria-labelledby="login-h">
      <h2 id="login-h"><span className="p">&gt; </span>acesso restrito</h2>
      <div className="field"><label htmlFor="lg-user">usuário</label><input id="lg-user" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" autoFocus required /></div>
      <div className="field"><label htmlFor="lg-pass">senha</label><input id="lg-pass" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required /></div>
      <div className="savebar"><Button variant="solid" type="submit" disabled={busy}>{busy ? 'entrando…' : 'entrar'}</Button><span role="alert" className="err">{err}</span></div>
    </form>
  )
}
