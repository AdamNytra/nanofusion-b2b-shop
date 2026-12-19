"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <div className="mx-auto max-w-md px-6 py-14">
      <h1 className="h-display text-5xl mb-6">Přihlášení pro firmy</h1>
      <form action={action} className="bg-card rounded-[22px] p-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5"><span className="label">E-mail</span><input name="email" type="email" required className="input" autoComplete="email" /></label>
        <label className="flex flex-col gap-1.5"><span className="label">Heslo</span><input name="password" type="password" required className="input" autoComplete="current-password" /></label>
        {state?.error && <p className="text-sm font-bold text-[#B42318]" role="alert">{state.error}</p>}
        <button className="btn" disabled={pending}>Přihlásit se</button>
      </form>
      <p className="mt-5 text-sm">Nemáte účet? <Link href="/registrace" className="font-bold underline">Zaregistrujte firmu</Link></p>
    </div>
  );
}
