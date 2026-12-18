import { useState } from "react";
import { FaGithub } from "react-icons/fa";
import { roboticsProfile as P } from "../data/roboticsProfile.js";
import { copyText, submitContactForm } from "../../lib/contact";

const inputCls =
  "r-focus w-full rounded-lg border border-line bg-surface-2/60 px-3.5 py-2.5 text-sm text-fg placeholder:text-subtle transition focus:border-accent";

export const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState({ kind: "idle", message: "" });
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await copyText(P.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus({ kind: "sending", message: "Sending…" });
    try {
      await submitContactForm({
        accessKey: P.web3formsKey,
        ...form,
        subject: `Robotics portfolio contact — ${form.name || "Anonymous"}`,
        fromName: "gaurav.tech robotics contact form",
      });
      setStatus({ kind: "success", message: "Message sent — I'll get back to you shortly." });
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      console.error("Contact form error:", err);
      setStatus({
        kind: "error",
        message:
          err?.code === "not_configured"
            ? "The contact form isn't configured. Please email me directly."
            : `Couldn't send the message${err?.message ? ` (${err.message})` : ""}. Please email me directly.`,
      });
    }
  };

  const sending = status.kind === "sending";
  const linkCls =
    "r-focus inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-fg transition hover:border-accent/60";

  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-20 border-t border-line py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="r-label text-accent">Contact</p>
          <h2 id="contact-title" className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {P.contact.heading}
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted">{P.contact.body}</p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <a href={`mailto:${P.email}`} className={linkCls}>
              <span aria-hidden="true">✉</span> Email
            </a>
            <button type="button" onClick={copyEmail} className={`${linkCls} cursor-pointer`} aria-label={`Copy email address ${P.email}`}>
              {copied ? "✓ Copied" : "Copy email"}
            </button>
            <a href={P.github} target="_blank" rel="noopener noreferrer" className={linkCls}>
              <FaGithub aria-hidden className="h-4 w-4" /> GitHub
            </a>
          </div>
          <p className="mt-6 font-mono text-xs text-subtle">{P.email}</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-describedby="contact-status">
          <input type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs text-muted">Name</span>
              <input
                required
                name="name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputCls}
                placeholder="Your name"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted">Email</span>
              <input
                required
                type="email"
                name="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputCls}
                placeholder="you@company.com"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs text-muted">Message</span>
            <textarea
              required
              name="message"
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className={inputCls}
              placeholder="The role, team or problem you're working on"
            />
          </label>
          <button
            type="submit"
            disabled={sending}
            className="r-focus w-full cursor-pointer rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending ? "Sending…" : "Send message"}
          </button>
          <p
            id="contact-status"
            role="status"
            className={`min-h-[1.25rem] text-center text-sm ${
              status.kind === "success" ? "text-success" : status.kind === "error" ? "text-danger" : "text-subtle"
            }`}
          >
            {status.kind === "success" || status.kind === "error" ? status.message : ""}
          </p>
        </form>
      </div>

      <footer className="mx-auto mt-20 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-line px-4 pt-6 text-xs text-subtle sm:px-6">
        <span>© {new Date().getFullYear()} {P.name}</span>
        <span className="flex flex-wrap gap-4">
          <a href="#top" className="r-focus rounded hover:text-fg">
            Back to top ↑
          </a>
        </span>
      </footer>
    </section>
  );
};
