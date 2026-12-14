"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, Loader2, MoveRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "@/i18n/navigation";
import { CAMPO_ARMADILHA } from "@/lib/anti-bot/regras";
import { enviarPedido } from "@/modules/pedidos/actions/enviar-pedido";
import {
  BUDGETS,
  DEADLINES,
  type PedidoInput,
  PROJECT_KINDS,
  pedidoSchema,
} from "@/modules/pedidos/schemas/pedido";
import { primaryButton } from "./styles";

const inputClass =
  "w-full border-0 border-b border-border bg-transparent px-0 py-3 text-body-md text-foreground placeholder:text-muted-foreground/80 outline-none transition-colors duration-300 focus:border-foreground aria-[invalid=true]:border-destructive";

// Opção em pílula: o input fica escondido mas continua acessível pelo teclado
const chipClass =
  "press inline-flex min-h-11 cursor-pointer items-center rounded-sm border border-border px-4 text-label-md text-muted-foreground hover:border-foreground/50 hover:text-foreground has-[:checked]:border-foreground has-[:checked]:bg-foreground has-[:checked]:text-background has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring";

const defaults: PedidoInput = {
  name: "",
  whatsapp: "",
  email: "",
  kinds: [],
  about: "",
  budget: undefined as unknown as PedidoInput["budget"],
  exactBudget: "",
  deadline: undefined as unknown as PedidoInput["deadline"],
  deadlineDate: "",
  consent: false as unknown as true,
};

type SendError = "fast" | "limit" | "blocked" | "send" | "invalid";

export function PedidoForm() {
  const t = useTranslations("Services.order");
  const locale = useLocale();
  const loadedAt = useRef(Date.now());
  const trapRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState<SendError | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PedidoInput>({
    resolver: zodResolver(pedidoSchema),
    defaultValues: defaults,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const budget = watch("budget");
  const deadline = watch("deadline");

  // Leva o foco para a confirmação, para leitores de tela anunciarem o envio
  useEffect(() => {
    if (sent) sentRef.current?.focus();
  }, [sent]);

  const onSubmit = async (data: PedidoInput) => {
    setSendError(null);
    // Sem conexão a Server Action lança erro: sem isto, a tela ficaria muda
    const result = await enviarPedido({
      ...data,
      elapsed: Date.now() - loadedAt.current,
      trap: trapRef.current?.value ?? "",
      locale,
    }).catch(() => ({ ok: false, error: "send" }) as const);
    if (result.ok) {
      reset(defaults);
      setSent(true);
    } else {
      setSendError(result.error);
    }
  };

  const errorText = (field: keyof PedidoInput) => {
    const message = errors[field]?.message;
    return message ? t(`errors.${message}` as "errors.name") : null;
  };

  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  if (sent) {
    return (
      <output className="flex flex-col gap-6 py-8">
        <CheckCircle
          className="size-8 text-foreground/60"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <div className="flex flex-col gap-2">
          <h3
            ref={sentRef}
            tabIndex={-1}
            className="font-display text-h4 italic outline-none"
          >
            {t("sentTitle")}
          </h3>
          <p className="max-w-sm text-body-md text-muted-foreground">
            {t("sentBody")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            loadedAt.current = Date.now();
            setSent(false);
          }}
          className="w-fit text-label-md text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          {t("sendAnother")}
        </button>
      </output>
    );
  }

  const sendErrorText =
    sendError === "fast"
      ? t("errorFast")
      : sendError === "limit"
        ? t("errorLimit")
        : sendError === "blocked"
          ? t("errorBlocked")
          : sendError
            ? t("errorSend")
            : null;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-8"
    >
      {/* Honeypot: invisível para pessoas, preenchido por robôs */}
      <input
        ref={trapRef}
        name={CAMPO_ARMADILHA}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
      />

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <Field id="name" label={t("fields.name")} error={errorText("name")}>
          <input
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={inputClass}
            {...register("name")}
          />
        </Field>

        <Field
          id="whatsapp"
          label={t("fields.whatsapp")}
          hint={t("fields.whatsappHint")}
          error={errorText("whatsapp")}
        >
          <input
            id="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            aria-invalid={!!errors.whatsapp}
            aria-describedby={
              errors.whatsapp ? "whatsapp-error" : "whatsapp-hint"
            }
            className={inputClass}
            {...register("whatsapp")}
          />
        </Field>
      </div>

      <Field
        id="email"
        label={`${t("fields.email")} · ${t("fields.optional")}`}
        error={errorText("email")}
      >
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={inputClass}
          {...register("email")}
        />
      </Field>

      <ChoiceGroup
        id="kinds"
        legend={t("fields.kinds")}
        error={errorText("kinds")}
      >
        {PROJECT_KINDS.map((kind) => (
          <label key={kind} className={chipClass}>
            <input
              type="checkbox"
              value={kind}
              className="sr-only"
              {...register("kinds")}
            />
            {t(`kinds.${kind}`)}
          </label>
        ))}
      </ChoiceGroup>

      <Field id="about" label={t("fields.about")} error={errorText("about")}>
        <textarea
          id="about"
          rows={3}
          placeholder={t("fields.aboutPlaceholder")}
          aria-invalid={!!errors.about}
          aria-describedby={errors.about ? "about-error" : undefined}
          className={`${inputClass} min-h-24 resize-none`}
          {...register("about")}
        />
      </Field>

      <ChoiceGroup
        id="budget"
        legend={t("fields.budget")}
        error={errorText("budget")}
      >
        {BUDGETS.map((b) => (
          <label key={b} className={chipClass}>
            <input
              type="radio"
              value={b}
              className="sr-only"
              {...register("budget")}
            />
            {t(`budgets.${b}`)}
          </label>
        ))}
      </ChoiceGroup>

      {budget === "exact" && (
        <Field
          id="exactBudget"
          label={t("fields.exactBudget")}
          error={errorText("exactBudget")}
        >
          <div className="flex items-baseline gap-2">
            <span className="text-body-md text-muted-foreground">
              {t("currency")}
            </span>
            <input
              id="exactBudget"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={!!errors.exactBudget}
              className={`${inputClass} tabular-nums`}
              {...register("exactBudget")}
            />
          </div>
        </Field>
      )}

      <ChoiceGroup
        id="deadline"
        legend={t("fields.deadline")}
        error={errorText("deadline")}
      >
        {DEADLINES.map((d) => (
          <label key={d} className={chipClass}>
            <input
              type="radio"
              value={d}
              className="sr-only"
              {...register("deadline")}
            />
            {t(`deadlines.${d}`)}
          </label>
        ))}
      </ChoiceGroup>

      {deadline === "date" && (
        <Field
          id="deadlineDate"
          label={t("fields.deadlineDate")}
          error={errorText("deadlineDate")}
        >
          <input
            id="deadlineDate"
            type="date"
            min={tomorrow}
            aria-invalid={!!errors.deadlineDate}
            className={`${inputClass} [color-scheme:dark] sm:max-w-xs`}
            {...register("deadlineDate")}
          />
        </Field>
      )}

      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-start gap-3 text-body-sm text-muted-foreground">
          <input
            type="checkbox"
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent ? "consent-error" : undefined}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-foreground"
            {...register("consent")}
          />
          <span>
            {t("fields.consentStart")}{" "}
            <Link
              href="/privacidade"
              target="_blank"
              className="text-foreground underline underline-offset-4"
            >
              {t("fields.consentLink")}
            </Link>
            .
          </span>
        </label>
        {errors.consent && (
          <p id="consent-error" className="text-body-xs text-destructive">
            {errorText("consent")}
          </p>
        )}
      </div>

      {sendErrorText && (
        <p role="alert" className="text-body-sm text-destructive">
          {sendErrorText}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className={`${primaryButton} self-start disabled:cursor-wait disabled:opacity-70`}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {t("sending")}
          </>
        ) : (
          <>
            {t("submit")}
            <MoveRight className="size-4" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-label-sm text-muted-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-body-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${id}-hint`}
          className="mt-1 text-body-xs text-muted-foreground/70"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceGroup({
  id,
  legend,
  error,
  children,
}: {
  id: string;
  legend: string;
  error: string | null;
  children: React.ReactNode;
}) {
  return (
    <fieldset
      className="flex flex-col gap-3"
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="mb-3 text-label-sm text-muted-foreground">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      {error && (
        <p id={`${id}-error`} className="text-body-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
