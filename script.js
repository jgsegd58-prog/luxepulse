export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const token =
    process.env.WHATSAPP_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId =
    process.env.WHATSAPP_PHONE_NUMBER_ID || "1477852982081006";
  const envTemplateName = process.env.WHATSAPP_TEMPLATE_NAME;
  const envLanguageCode = process.env.WHATSAPP_TEMPLATE_LANG;

  if (!token) {
    return res
      .status(500)
      .json({ ok: false, error: "WHATSAPP_TOKEN missing on server" });
  }

  const {
    to,
    reference = "",
    total = 0,
    paymentId = "",
    templateName,
    languageCode,
    bodyParams = [],
  } = req.body || {};

  let cleanTo = String(to || "").replace(/\D/g, "");
  if (cleanTo.length === 10) cleanTo = `91${cleanTo}`;
  if (!cleanTo) {
    return res
      .status(400)
      .json({ ok: false, error: "Missing recipient phone" });
  }

  const finalTemplateName = (
    templateName ||
    envTemplateName ||
    "hello_world"
  ).trim();
  const finalLanguageCode = (
    languageCode ||
    envLanguageCode ||
    "en_US"
  ).trim();
  const paramsToSend = Array.isArray(bodyParams) ? bodyParams : [];

  const payload = {
    messaging_product: "whatsapp",
    to: cleanTo,
    type: "template",
    template: {
      name: finalTemplateName,
      language: { code: finalLanguageCode },
      ...(paramsToSend.length
        ? {
            components: [
              {
                type: "body",
                parameters: paramsToSend.map((text) => ({
                  type: "text",
                  text: String(text),
                })),
              },
            ],
          }
        : {}),
    },
  };

  try {
    const response = await fetch(
      `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Meta WhatsApp Error:", {
        status: response.status,
        phoneNumberId,
        template: finalTemplateName,
        language: finalLanguageCode,
        to: cleanTo,
        metaError: data?.error || data,
      });
      return res.status(response.status).json({
        ok: false,
        error: data?.error?.message || "Authentication Error",
        code: data?.error?.code,
        meta: { reference, total, paymentId },
      });
    }

    return res.status(200).json({ ok: true, data });
  } catch (err) {
    console.error("WhatsApp fetch exception:", err);
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : "WhatsApp API request failed",
    });
  }
}
