"use client";
import { ImagePlus } from "lucide-react";
import { useEffect, useState } from "react";
import { editRequest, postRequest } from "@/app/actions/requests";
import { CATEGORIES, MAX_UPLOAD_BYTES } from "@/lib/constants";
import type { RequestItem } from "@/lib/requests";
import { FormError, SubmitButton, useForm } from "./forms";

function PictureField({ name, label, help, required }: { name: string; label: string; help: string; required?: boolean }) {
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string>();
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  return (
    <div className="field">
      <span className="label">{label}</span>
      <label htmlFor={name} className="input relative grid min-h-32 cursor-pointer place-items-center overflow-hidden text-center has-focus-visible:outline-focus">
        <input
          id={name}
          name={name}
          type="file"
          aria-label={label}
          accept="image/jpeg,image/png,image/webp"
          required={required}
          aria-describedby={`${name}-help`}
          className="absolute inset-0 cursor-pointer opacity-0"
          onChange={(event) => {
            const file = event.target.files?.[0];
            const tooBig = !!file && file.size > MAX_UPLOAD_BYTES;
            if (tooBig) event.target.value = "";
            setError(tooBig ? "That picture is over 5 MB. Choose a smaller one." : undefined);
            setPreview(file && !tooBig ? URL.createObjectURL(file) : undefined);
          }}
        />
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local preview
          <img src={preview} alt="Your chosen picture" className="max-h-56 rounded-input" />
        ) : (
          <span className="flex items-center gap-2 font-medium"><ImagePlus size={20} aria-hidden />Choose a picture</span>
        )}
      </label>
      <p id={`${name}-help`} className="help">{help}</p>
      {error && <FormError message={error} />}
    </div>
  );
}

export function RequestForm({ request }: { request?: RequestItem }) {
  const { state, pending, onSubmit } = useForm(request ? editRequest.bind(null, request.id) : postRequest);
  const locked = !!request && request.fundedKobo > 0;
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      {locked && <p className="help">Someone has already given, so only your reason can change.</p>}
      <div className="field">
        <label htmlFor="title">What do you need paid?</label>
        <input id="title" name="title" className="input" placeholder="Electricity bill for March" defaultValue={request?.title} disabled={locked} required minLength={4} maxLength={60} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="amount">Amount in naira</label>
          <input id="amount" name="amount" className="input fig" inputMode="decimal" placeholder="25,000" defaultValue={request && (request.amountKobo / 100).toLocaleString("en-NG")} disabled={locked} required />
        </div>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" name="category" className="input" defaultValue={request?.category ?? ""} disabled={locked} required>
            <option value="" disabled>Choose one</option>
            {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="reason">Why should someone sponsor you?</label>
        <textarea id="reason" name="reason" className="input" defaultValue={request?.reason} required minLength={20} maxLength={600} aria-describedby="reason-help" />
        <p id="reason-help" className="help">Say what it&apos;s for and what it would change. Up to 600 letters.</p>
      </div>
      {!request && (
        <div className="grid gap-5 sm:grid-cols-2">
          <PictureField name="bill" label="Bill or price" help="Required. Everyone signed in can see it, so cover account numbers, addresses and phone numbers." required />
          <PictureField name="photo" label="Photo (optional)" help="Shown at the front of your card instead of the bill." />
        </div>
      )}
      <FormError message={state.error} />
      <SubmitButton pending={pending}>{request ? "Save changes" : "Post request"}</SubmitButton>
    </form>
  );
}
