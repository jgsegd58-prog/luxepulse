export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "1473756782495668";

  if (!token) {
    return res.status(500).json({ ok: false, error: "WHATSAPP_TOKEN missing on server" });
  }

  const { to, templateName, languageCode = "en_US", bodyParams = [] } = req.body || {};
  const cleanTo = String(to || "").replace(/\D/g, "");

  if (!cleanTo || !templateName) {
    return res.status(400).json({ ok: false, error: "Missing recipient phone or templateName" });
  }

  const payload = {
    messaging_product: "whatsapp",
    to: cleanTo,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      ...(bodyParams.length
        ? {
            components: [
              {
                type: "body",
                parameters: bodyParams.map((text) => ({ type: "text", text: String(text) })),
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

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ ok: false, error: data });
    }

    return res.status(200).json({ ok: true, data });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "WhatsApp API request failed" });
  }
}
