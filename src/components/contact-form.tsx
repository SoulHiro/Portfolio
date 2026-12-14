"use client";

import { CheckCircle, Loader2, MoveRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { CAMPO_ARMADILHA } from "@/lib/anti-bot/regras";
import { primaryButton } from "@/lib/buttons";
import { contactSchema } from "@/lib/schemas/contact";

type FormState = {
  subject: string;
  email: string;
  message: string;
};

type SendError = "fast" | "limit" | "blocked" | "send";

const SEND_ERROR_KEY = {
  fast: "errorFast",
  limit: "errorLimit",
  blocked: "errorBlocked",
  send: "errorSend",
} as const;

function toSendError(code: unknown): SendError {
  return code === "fast" || code === "limit" || code === "blocked"
    ? code
    : "send";
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

const inputClass =
  "w-full border-0 border-b border-border bg-transparent px-0 py-3 text-body-md text-foreground placeholder:text-muted-foreground/80 outline-none focus:border-foreground transition-colors duration-300 resize-none aria-[invalid=true]:border-destructive";

export function ContactForm() {
  const t = useTranslations("Contact.form");
  const loadedAt = useRef(Date.now());
  const trapRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLParagraphElement>(null);
  const [form, setForm] = useState<FormState>({
    subject: "",
    email: "",
    message: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [sendError, setSendError] = useState<SendError>("send");
  const [msgFocused, setMsgFocused] = useState(false);

  // Leva o foco para a confirmação, para leitores de tela anunciarem o envio
  useEffect(() => {
    if (status === "success") sentRef.current?.focus();
  }, [status]);

  const set =
    (field: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
      if (status === "error") setStatus("idle");
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = contactSchema.safeParse(form);

    if (!result.success) {
      const fieldErrors: FieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof FormState;
        if (!fieldErrors[field]) {
          fieldErrors[field] = t(`errors.${issue.message}` as "errors.subject");
        }
      }
      setErrors(fieldErrors);
      // Leva o foco ao primeiro campo com erro: o leitor de tela lê o rótulo e o erro
      const firstInvalid = (["subject", "email", "message"] as const).find(
        (f) => fieldErrors[f],
      );
      if (firstInvalid)
        document.getElementById(`contact-${firstInvalid}`)?.focus();
      return;
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...result.data,
          elapsed: Date.now() - loadedAt.current,
          [CAMPO_ARMADILHA]: trapRef.current?.value ?? "",
        }),
      });
      if (!res.ok) {
        const data: { error?: unknown } | null = await res
          .json()
          .catch(() => null);
        setSendError(toSendError(data?.error));
        setStatus("error");
        return;
      }

      setForm({ subject: "", email: "", message: "" });
      setStatus("success");
    } catch {
      setSendError("send");
      // O erro fica na tela até a pessoa editar ou enviar de novo
      setStatus("error");
    }
  };

  const isLoading = status === "loading";

  if (status === "success") {
    return (
      <output className="flex flex-col gap-6 py-8">
        <CheckCircle
          className="size-8 text-foreground/60"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <div className="flex flex-col gap-2">
          <p
            ref={sentRef}
            tabIndex={-1}
            className="text-body-md font-medium outline-none"
          >
            {t("sentTitle")}
          </p>
          <p className="text-body-sm text-muted-foreground leading-relaxed max-w-sm">
            {t("sentBody")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            loadedAt.current = Date.now();
            setStatus("idle");
          }}
          className="text-label-sm text-muted-foreground hover:text-foreground transition-colors duration-300 w-fit underline underline-offset-4"
        >
          {t("sendAnother")}
        </button>
      </output>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 md:gap-8"
    >
      {/* Honeypot: invisível para pessoas, preenchido por robôs */}
      <input
        ref={trapRef}
        name={CAMPO_ARMADILHA}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        className="absolute opacity-0 pointer-events-none h-0 w-0 overflow-hidden"
        aria-hidden="true"
      />

      <Field id="contact-subject" label={t("subject")} error={errors.subject}>
        <input
          id="contact-subject"
          value={form.subject}
          onChange={set("subject")}
          placeholder={t("subjectPlaceholder")}
          aria-invalid={!!errors.subject}
          aria-describedby={
            errors.subject ? "contact-subject-error" : undefined
          }
          className={inputClass}
        />
      </Field>

      <Field id="contact-email" label={t("email")} error={errors.email}>
        <input
          id="contact-email"
          value={form.email}
          onChange={set("email")}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t("emailPlaceholder")}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
          className={inputClass}
        />
      </Field>

      <Field id="contact-message" label={t("message")} error={errors.message}>
        <textarea
          id="contact-message"
          value={form.message}
          onChange={set("message")}
          placeholder={t("messagePlaceholder")}
          onFocus={() => setMsgFocused(true)}
          onBlur={() => {
            if (!form.message) setMsgFocused(false);
          }}
          aria-invalid={!!errors.message}
          aria-describedby={
            errors.message ? "contact-message-error" : undefined
          }
          className={inputClass}
          style={{
            height: msgFocused || form.message ? "120px" : "48px",
            transition: "height 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            overflow: "hidden",
          }}
        />
      </Field>

      {status === "error" && (
        <p role="alert" className="text-body-sm text-destructive">
          {t(SEND_ERROR_KEY[sendError])}
        </p>
      )}

      <div className="flex flex-col gap-4">
        <button
          type="submit"
          disabled={isLoading}
          className={`${primaryButton} self-start disabled:cursor-wait disabled:opacity-70`}
        >
          {isLoading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />{" "}
              {t("sending")}
            </>
          ) : (
            <>
              {t("submit")} <MoveRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
        <p className="text-body-xs text-muted-foreground">
          {t("privacyStart")}{" "}
          <Link
            href="/privacidade"
            className="underline underline-offset-4 hover:text-foreground"
          >
            {t("privacyLink")}
          </Link>
          .
        </p>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-label-sm text-muted-foreground">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-body-xs text-destructive mt-1">
          {error}
        </p>
      )}
    </div>
  );
}
