export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const token =
    process.env.WHATSAPP_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId =
    process.env.WHATSAPP_PHONE_NUMBER_ID || "1477852982081006";
  const envTemplateName = (
    process.env.WHATSAPP_TEMPLATE_NAME || "luxepulse_order_alert"
  ).trim();
  const envLanguageCode = (
    process.env.WHATSAPP_TEMPLATE_LANG || "en"
  ).trim();

  if (!token) {
    return res
      .status(500)
      .json({ ok: false, error: "WHATSAPP_TOKEN missing on server" });
  }

  const {
    to,
    reference = "",
    customer = {},
    items = [],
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

  const itemsSummary =
    Array.isArray(items) && items.length
      ? items
          .map(
            (item) =>
              `${item?.name || "Item"} (${item?.size || "Standard"}) x${Number(item?.quantity || 1)}`
          )
          .join(", ")
      : "Order items";

  const formattedTotal = `₹${Number(total || 0).toLocaleString("en-IN")}`;
  const paymentStatus = paymentId
    ? `${customer?.payment || "Paid"} (${paymentId})`
    : customer?.payment || "Pending";

  const computedParams =
    Array.isArray(bodyParams) && bodyParams.length
      ? bodyParams
      : [
          reference || "SLP-ORDER",
          customer?.name || "Customer",
          customer?.phone || cleanTo,
          itemsSummary,
          formattedTotal,
          paymentStatus,
          customer?.address || "N/A",
        ];

  const finalTemplateName = (templateName || envTemplateName).trim();
  const finalLanguageCode = (languageCode || envLanguageCode).trim();

  const buildPayload = (tplName, langCode, params) => ({
    messaging_product: "whatsapp",
    to: cleanTo,
    type: "template",
    template: {
      name: tplName,
      language: { code: langCode },
      ...(params.length
        ? {
            components: [
              {
                type: "body",
                parameters: params.map((text) => ({
                  type: "text",
                  text: String(text || "-").slice(0, 300),
                })),
              },
            ],
          }
        : {}),
    },
  });

  try {
    const endpoint = `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`;
    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    let response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(
        buildPayload(finalTemplateName, finalLanguageCode, computedParams)
      ),
    });
    let data = await response.json().catch(() => ({}));

    if (!response.ok && finalTemplateName !== "hello_world") {
      console.warn("Custom template failed, trying hello_world fallback:", {
        status: response.status,
        metaError: data?.error || data,
      });

      const fallbackRes = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(buildPayload("hello_world", "en_US", [])),
      });
      const fallbackData = await fallbackRes.json().catch(() => ({}));

      if (fallbackRes.ok) {
        return res.status(200).json({
          ok: true,
          fallbackUsed: true,
          templateError: data?.error?.message || "Template not approved yet",
          data: fallbackData,
        });
      }
      data = fallbackData;
      response = fallbackRes;
    }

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
