"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, HeartHandshake, Send } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import { SITE_CONFIG } from "@/lib/constants";

/* ── Validation Schema ── */
const rsvpSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(60),
  lastName: z.string().min(1, "Last name is required").max(60),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().max(25).optional(),
  /* Zod v4: use 'error' instead of 'required_error' for custom messages */
  attending: z.enum(["yes", "no"]),
  guestCount: z.number().min(1).max(5).optional(),
  mealPreference: z.enum(["chicken", "fish", "vegetarian", "vegan", "no_preference"]).optional(),
  dietaryRestrictions: z.string().max(200).optional(),
  message: z.string().max(500).optional(),
});

type RSVPFormData = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  attending: "yes" | "no";
  guestCount?: number;
  mealPreference?: "chicken" | "fish" | "vegetarian" | "vegan" | "no_preference";
  dietaryRestrictions?: string;
  message?: string;
};

/* ── Custom Select ── */
function GlassSelect({
  id,
  children,
  error,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { id: string; error?: string }) {
  return (
    <div>
      <select
        id={id}
        className="form-input appearance-none"
        style={{ cursor: "pointer" }}
        {...props}
      >
        {children}
      </select>
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}

/* ── Attending Radio Toggle ── */
function AttendingToggle({
  value,
  onChange,
  error,
}: {
  value?: "yes" | "no";
  onChange: (val: "yes" | "no") => void;
  error?: string;
}) {
  const opts = [
    { val: "yes" as const, label: "Joyfully Accept ✨" },
    { val: "no" as const, label: "Regretfully Decline" },
  ];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-3 flex-wrap">
        {opts.map((opt) => (
          <button
            key={opt.val}
            type="button"
            onClick={() => onChange(opt.val)}
            className="flex-1 min-w-[160px] py-3 px-5 rounded-xl text-sm tracking-wide transition-all duration-250"
            style={{
              fontFamily: "var(--font-cormorant), serif",
              fontSize: "1rem",
              background:
                value === opt.val
                  ? opt.val === "yes"
                    ? "rgba(245,158,11,0.25)"
                    : "rgba(255,255,255,0.1)"
                  : "rgba(255,255,255,0.05)",
              border:
                value === opt.val
                  ? opt.val === "yes"
                    ? "1px solid rgba(245,158,11,0.55)"
                    : "1px solid rgba(255,255,255,0.25)"
                  : "1px solid rgba(255,255,255,0.1)",
              color: value === opt.val ? "#fde68a" : "rgba(253,230,138,0.55)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}

/* ── Success State ── */
function SuccessMessage({ name }: { name: string }) {
  return (
    <motion.div
      className="flex flex-col items-center gap-6 py-12 text-center"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
      >
        <CheckCircle2 size={64} style={{ color: "#fbbf24" }} />
      </motion.div>
      <div className="flex flex-col gap-2">
        <h3
          style={{
            fontFamily: "var(--font-great-vibes), cursive",
            fontSize: "2.5rem",
            color: "#fde68a",
            lineHeight: 1.2,
          }}
        >
          We&apos;ll see you there, {name}!
        </h3>
        <p
          style={{
            fontFamily: "var(--font-cormorant), serif",
            fontSize: "1.1rem",
            color: "rgba(253,230,138,0.7)",
          }}
        >
          Your RSVP has been received. We are so excited to celebrate with you!
        </p>
      </div>
      <p className="text-xs tracking-widest uppercase" style={{ color: "rgba(253,230,138,0.4)" }}>
        A confirmation has been sent to your email.
      </p>
    </motion.div>
  );
}

function DeclineMessage({ name }: { name: string }) {
  return (
    <motion.div
      className="flex flex-col items-center gap-6 py-12 text-center"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
    >
      <HeartHandshake size={56} style={{ color: "rgba(252,165,165,0.7)" }} />
      <div>
        <h3
          style={{
            fontFamily: "var(--font-great-vibes), cursive",
            fontSize: "2.25rem",
            color: "#fde68a",
          }}
        >
          We&apos;ll miss you, {name}!
        </h3>
        <p style={{ fontFamily: "var(--font-cormorant), serif", color: "rgba(253,230,138,0.65)", fontSize: "1.1rem", marginTop: "0.5rem" }}>
          Thank you for letting us know. You&apos;ll be in our hearts on our special day.
        </p>
      </div>
    </motion.div>
  );
}

/* ── Main RSVP Section ── */
export default function RSVPSection() {
  const [submitted, setSubmitted] = useState<"none" | "yes" | "no">("none");
  const [submittedName, setSubmittedName] = useState("");
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RSVPFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(rsvpSchema) as any,
    defaultValues: {
      attending: undefined,
      mealPreference: "no_preference",
      guestCount: 1,
    },
  });

  const attending = watch("attending");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onSubmit = async (data: any) => {
    const formData = data as RSVPFormData;
    setIsSubmitting(true);
    setServerError("");

    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? "Something went wrong. Please try again.");
      }

      setSubmittedName(formData.firstName);
      setSubmitted(formData.attending);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="rsvp" className="section-wrapper" style={{ zIndex: 1 }}>
      <div className="max-w-2xl mx-auto">
        {/* Heading */}
        <motion.div
          className="section-heading"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <p className="eyebrow">kindly reply by {SITE_CONFIG.rsvp.displayDeadline}</p>
          <h2>RSVP</h2>
          <div className="gold-divider" />
          <p
            className="mt-4 max-w-md mx-auto"
            style={{
              color: "rgba(253,230,138,0.65)",
              fontFamily: "var(--font-cormorant), serif",
              fontSize: "1.1rem",
              lineHeight: 1.7,
            }}
          >
            We would love to celebrate with you. Please let us know if you can join us on this special occasion.
          </p>
        </motion.div>

        {/* Card */}
        <motion.div
          className="rounded-3xl p-8 md:p-12"
          style={{
            background: "rgba(255,255,255,0.07)",
            backdropFilter: "blur(24px) saturate(150%)",
            WebkitBackdropFilter: "blur(24px) saturate(150%)",
            border: "1px solid rgba(255,255,255,0.15)",
            boxShadow: "0 16px 48px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.2)",
          }}
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          <AnimatePresence mode="wait">
            {submitted === "none" ? (
              <motion.form
                key="form"
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col gap-6"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                noValidate
              >
                {/* Name Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="firstName" className="form-label">First Name *</label>
                    <input
                      id="firstName"
                      type="text"
                      autoComplete="given-name"
                      className="form-input"
                      placeholder="Your first name"
                      {...register("firstName")}
                    />
                    {errors.firstName && <p className="form-error">{errors.firstName.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="lastName" className="form-label">Last Name *</label>
                    <input
                      id="lastName"
                      type="text"
                      autoComplete="family-name"
                      className="form-input"
                      placeholder="Your last name"
                      {...register("lastName")}
                    />
                    {errors.lastName && <p className="form-error">{errors.lastName.message}</p>}
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="email" className="form-label">Email Address *</label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    className="form-input"
                    placeholder="your@email.com"
                    {...register("email")}
                  />
                  {errors.email && <p className="form-error">{errors.email.message}</p>}
                </div>

                {/* Phone (optional) */}
                <div>
                  <label htmlFor="phone" className="form-label">Phone Number (optional)</label>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    className="form-input"
                    placeholder="+232 76 123 456"
                    {...register("phone")}
                  />
                  {errors.phone && <p className="form-error">{errors.phone.message}</p>}
                </div>

                {/* Attending */}
                <div>
                  <label className="form-label">Will you be attending? *</label>
                  <AttendingToggle
                    value={attending}
                    onChange={(val) => setValue("attending", val, { shouldValidate: true })}
                    error={errors.attending?.message}
                  />
                </div>

                {/* Conditional fields when attending */}
                <AnimatePresence>
                  {attending === "yes" && (
                    <motion.div
                      key="attending-fields"
                      className="flex flex-col gap-5"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.35 }}
                      style={{ overflow: "hidden" }}
                    >
                      {/* Number of guests */}
                      <div>
                        <label htmlFor="guestCount" className="form-label">Number of Guests (including you)</label>
                        <GlassSelect id="guestCount" {...register("guestCount", { valueAsNumber: true })}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n} style={{ background: "#1a0533", color: "#fde68a" }}>
                              {n} {n === 1 ? "Guest" : "Guests"}
                            </option>
                          ))}
                        </GlassSelect>
                      </div>

                      {/* Meal Preference */}
                      <div>
                        <label htmlFor="mealPreference" className="form-label">Meal Preference</label>
                        <GlassSelect id="mealPreference" {...register("mealPreference")}>
                          <option value="no_preference" style={{ background: "#1a0533", color: "#fde68a" }}>No Preference</option>
                          <option value="chicken" style={{ background: "#1a0533", color: "#fde68a" }}>Chicken</option>
                          <option value="fish" style={{ background: "#1a0533", color: "#fde68a" }}>Fish</option>
                          <option value="vegetarian" style={{ background: "#1a0533", color: "#fde68a" }}>Vegetarian</option>
                          <option value="vegan" style={{ background: "#1a0533", color: "#fde68a" }}>Vegan</option>
                        </GlassSelect>
                      </div>

                      {/* Dietary Restrictions */}
                      <div>
                        <label htmlFor="dietaryRestrictions" className="form-label">Dietary Restrictions / Allergies</label>
                        <input
                          id="dietaryRestrictions"
                          type="text"
                          className="form-input"
                          placeholder="e.g. Nut allergy, Gluten-free (optional)"
                          {...register("dietaryRestrictions")}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Message */}
                <div>
                  <label htmlFor="message" className="form-label">A note for the couple (optional)</label>
                  <textarea
                    id="message"
                    rows={3}
                    className="form-input resize-none"
                    placeholder="Share a warm wish or a cherished memory…"
                    {...register("message")}
                  />
                  {errors.message && <p className="form-error">{errors.message.message}</p>}
                </div>

                {/* Server error */}
                {serverError && (
                  <p className="form-error text-center text-sm">{serverError}</p>
                )}

                {/* Submit */}
                <div className="flex justify-center pt-2">
                  <GlassButton
                    type="submit"
                    variant="gold"
                    size="lg"
                    loading={isSubmitting}
                    disabled={isSubmitting}
                  >
                    <Send size={16} />
                    Send RSVP
                  </GlassButton>
                </div>
              </motion.form>
            ) : submitted === "yes" ? (
              <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <SuccessMessage name={submittedName} />
              </motion.div>
            ) : (
              <motion.div key="decline" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <DeclineMessage name={submittedName} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
