"use client";

import { useActionState } from "react";
import { signUp } from "../prihlaseni/actions";

export default function RegisterPage() {
  const [state, action, pending] = useActionState(signUp, undefined);
  if (state?.ok) {
    return (
      <div className="mx-auto max-w-lg px-6 py-14">
        <h1 className="h-display text-5xl mb-4">Registrace odeslána</h1>
        <p className="bg-card rounded-2xl p-5 leading-relaxed">{state.ok}</p>
      </div>
    );
  }
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="flex flex-col gap-1.5"><span className="label">{label}</span><input name={name} className="input" {...props} /></label>
  );
  return (
    <div className="mx-auto max-w-2xl px-6 py-14">
      <h1 className="h-display text-5xl mb-2">Registrace firmy</h1>
      <p className="text-muted mb-6">Velkoobchod je jen pro firmy. Po registraci účet ověříme a zpřístupníme vám ceny a objednávky.</p>
      <form action={action} className="bg-card rounded-[22px] p-6 grid gap-4 sm:grid-cols-2">
        {field("company_name", "Název firmy", { required: true })}
        {field("ico", "IČO", { required: true, inputMode: "numeric", pattern: "\\d{8}" })}
        {field("dic", "DIČ")}
        {field("city", "Město")}
        {field("full_name", "Jméno a příjmení", { required: true })}
        {field("phone", "Telefon", { type: "tel" })}
        {field("email", "E-mail", { type: "email", required: true, autoComplete: "email" })}
        {field("password", "Heslo (aspoň 8 znaků)", { type: "password", required: true, minLength: 8, autoComplete: "new-password" })}
        {state?.error && <p className="sm:col-span-2 text-sm font-bold text-[#B42318]" role="alert">{state.error}</p>}
        <button className="btn sm:col-span-2" disabled={pending}>Odeslat registraci</button>
      </form>
    </div>
  );
}
