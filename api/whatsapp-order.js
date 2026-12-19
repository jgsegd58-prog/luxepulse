export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "1477852982081006";

  if (!token) {
    return res.status(500).json({ ok: false, error: "WHATSAPP_TOKEN missing on server" });
  }

  const {
    to,
    reference = "",
    total = 0,
    paymentId = "",
    templateName = "3p_direct_integration_test_template",
    languageCode = "en_US",
    bodyParams = [],
  } = req.body || {};

  const cleanTo = String(to || "").replace(/\D/g, "");
  if (!cleanTo) {
    return res.status(400).json({ ok: false, error: "Missing recipient phone" });
  }

  const paramsToSend = Array.isArray(bodyParams) && bodyParams.length
    ? bodyParams
    : [];

  const payload = {
    messaging_product: "whatsapp",
    to: cleanTo,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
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
      return res.status(response.status).json({
        ok: false,
        error: data,
        meta: { reference, total, paymentId },
      });
    }

    return res.status(200).json({ ok: true, data });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || "WhatsApp API request failed",
    });
  }
}
