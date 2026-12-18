/**
 * Contact helpers shared by the software and robotics portfolios.
 * Web3Forms access keys are public by design (see `data/config.js`).
 */

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

/** Copy text to the clipboard with a legacy fallback. Throws on failure. */
export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "absolute";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

/**
 * Submit a contact message through Web3Forms.
 * Resolves on success; throws an Error (with the provider's message) otherwise.
 */
export async function submitContactForm({
  accessKey,
  name,
  email,
  message,
  subject,
  fromName = "gaurav.tech contact form",
}) {
  const key = String(accessKey ?? "").trim();
  if (!key) {
    const err = new Error("Contact form is not configured");
    err.code = "not_configured";
    throw err;
  }

  const res = await fetch(WEB3FORMS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      access_key: key,
      subject: subject || `Portfolio contact — ${name || "Anonymous"}`,
      from_name: fromName,
      name,
      email,
      message,
      // Honeypot — bots will fill this; real users won't see it.
      botcheck: "",
    }),
  });

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.message || "Web3Forms error");
  }
  return json;
}
