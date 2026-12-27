'use client';
import { useState } from 'react';
export default function MailList() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    try { const r = await fetch('/api/emails/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, signupType: 'newsletter' }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error); setOk(true); setMsg('You’re on the list.'); }
    catch (x) { setMsg(x instanceof Error && x.message ? x.message : 'That didn’t go through. Try again.'); }
  };
  return (<>{!ok && <form className="mail" onSubmit={send}><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" aria-label="Email address" autoComplete="email" /><button className="btn">Get updates</button></form>}<p role="status">{msg || 'New codes, new places and site updates. Nothing else.'}</p></>);
}
