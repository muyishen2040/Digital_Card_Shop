export const DEFAULT_EMAIL_ASSET_BASE_URL = "https://cards.littlemomentscards.me/email";
export const DEFAULT_EMAIL_SHOP_URL = "https://littlemomentscards.me";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface RecipientGiftEmailInput {
  readonly displaySender: string;
  readonly displayRecipient: string;
  readonly title: string;
  readonly keepsakeUrl: string;
  readonly hasReplyTo: boolean;
  readonly assetBaseUrl?: string;
  readonly shopUrl?: string;
}

export interface BuyerConfirmationCardItem {
  readonly templateSlug: string;
  readonly title: string;
  readonly displayRecipient: string;
  readonly recipientEmail: string | null;
  readonly deliveredToRecipient: boolean;
  readonly keepsakeUrl: string;
  readonly retentionLabel: string;
}

export interface BuyerConfirmationEmailInput {
  readonly orderLabel?: string;
  readonly links: readonly BuyerConfirmationCardItem[];
  readonly footerRetentionCopy: string;
  readonly hasMixedDurations: boolean;
  readonly assetBaseUrl?: string;
  readonly shopUrl?: string;
}

export interface FirstOpenEmailInput {
  readonly displayRecipient: string;
  readonly cardTitle: string;
  readonly templateSlug?: string | null;
  readonly assetBaseUrl?: string;
  readonly shopUrl?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Resolves the public HTTPS base URL hosting static email icons, envelopes, and card thumbnails. */
export function resolveEmailAssetBaseUrl(override?: string | null): string {
  const cleaned = (override ?? "").trim().replace(/\/+$/, "");
  if (cleaned && /^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  return DEFAULT_EMAIL_ASSET_BASE_URL;
}

function resolveShopUrl(override?: string | null): string {
  const cleaned = (override ?? "").trim().replace(/\/+$/, "");
  if (cleaned && /^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  return DEFAULT_EMAIL_SHOP_URL;
}

function buildPreheaderHtml(text: string): string {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#F3ECE4;">${escapeHtml(text)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`;
}

function buildBoutiqueHeaderRow(assetBaseUrl: string): string {
  const sealUrl = `${assetBaseUrl}/brand-seal.png`;
  return `
    <tr>
      <td align="center" style="padding:28px 28px 18px;border-bottom:1px solid #EFE5DA;">
        <img src="${escapeHtml(sealUrl)}" alt="little moments" width="46" height="46" style="display:block;border:0;outline:none;margin:0 auto 10px;" />
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.1;letter-spacing:-0.01em;color:#29211D;">
          little <span style="font-style:italic;color:#B0644B;">moments</span>
        </div>
      </td>
    </tr>
  `;
}

function buildBoutiqueFooterRow(shopUrl: string, ctaLabel?: string): string {
  const linkText = ctaLabel ?? shopUrl.replace(/^https?:\/\//i, "");
  return `
    <tr>
      <td align="center" style="padding:20px 28px 24px;background-color:#F6EFE7;border-top:1px solid #EAE0D5;">
        <p style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:13.5px;color:#5B4D44;">
          little <span style="font-style:italic;color:#B0644B;">moments</span> &nbsp;&middot;&nbsp; Hand-illustrated interactive cards
        </p>
        <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#8A7A70;">
          <a href="${escapeHtml(shopUrl)}" target="_blank" style="color:#8F523C;text-decoration:underline;">${escapeHtml(linkText)}</a>
        </p>
      </td>
    </tr>
  `;
}

function cardThumbnailUrl(assetBaseUrl: string, slug: string | null | undefined): string | null {
  const normalized = (slug ?? "").trim().toLowerCase();
  if (!SLUG_PATTERN.test(normalized)) return null;
  return `${assetBaseUrl}/cards/${normalized}.jpg`;
}

export function renderRecipientGiftEmailHtml(input: RecipientGiftEmailInput): string {
  const assetBase = resolveEmailAssetBaseUrl(input.assetBaseUrl);
  const shopUrl = resolveShopUrl(input.shopUrl);
  const envelopeUrl = `${assetBase}/envelope-sealed.jpg`;
  const preheader = `Open your interactive ${input.title} card from ${input.displaySender} — no sign-in needed.`;
  const replyNote = input.hasReplyTo
    ? `Hit reply anytime to send a thank-you note directly to ${escapeHtml(input.displaySender)}.`
    : "Open on mobile or desktop for the full interactive experience.";

  return `
    ${buildPreheaderHtml(preheader)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
            ${buildBoutiqueHeaderRow(assetBase)}
            <tr>
              <td align="center" style="padding:28px 28px 10px;">
                <img src="${escapeHtml(envelopeUrl)}" alt="A sealed little moments card waiting for you" width="268" style="display:block;max-width:100%;height:auto;border:0;margin:0 auto;" />
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:12px 34px 34px;">
                <p style="margin:0 0 10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#A85F47;">
                  A Personal Card For ${escapeHtml(input.displayRecipient)}
                </p>
                <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:400;line-height:1.18;letter-spacing:-0.015em;color:#29211D;">
                  ${escapeHtml(input.displaySender)} sent you a card
                </h1>
                <p style="margin:0 0 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.68;color:#5B4D44;max-width:400px;">
                  Hi ${escapeHtml(input.displayRecipient)}, there&rsquo;s an interactive <strong style="color:#29211D;font-weight:600;">${escapeHtml(input.title)}</strong> card waiting for you. Tap below to open it full-screen.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                  <tr>
                    <td align="center" bgcolor="#29211D" style="border-radius:999px;">
                      <a href="${escapeHtml(input.keepsakeUrl)}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;color:#FCF9F4;text-decoration:none;letter-spacing:0.01em;">
                        Open your card &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#827268;">
                  ${replyNote}
                </p>
              </td>
            </tr>
            ${buildBoutiqueFooterRow(shopUrl)}
          </table>
        </td>
      </tr>
    </table>
  `.trim();
}

export function renderBuyerConfirmationEmailHtml(input: BuyerConfirmationEmailInput): string {
  const assetBase = resolveEmailAssetBaseUrl(input.assetBaseUrl);
  const shopUrl = resolveShopUrl(input.shopUrl);
  const firstCard = input.links[0];
  const preheader = firstCard
    ? `${firstCard.title} for ${firstCard.displayRecipient} is ready — private link and delivery details inside.`
    : "Your Little Moments keepsake card is ready — private link inside.";
  const eyebrow = input.orderLabel
    ? `${escapeHtml(input.orderLabel)} &nbsp;&middot;&nbsp; Keepsake Ready`
    : "Keepsake Ready";

  const cardsHtml = input.links
    .map((item) => {
      const thumbUrl = cardThumbnailUrl(assetBase, item.templateSlug);
      const thumbCell = thumbUrl
        ? `<td width="76" valign="top" style="padding-right:16px;"><img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(item.title)}" width="76" height="101" style="display:block;border-radius:8px;border:1px solid #E2D5C7;" /></td>`
        : "";
      const statusPill = item.deliveredToRecipient && item.recipientEmail
        ? `<div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#E7F1E5;color:#385E3F;font-size:12px;font-weight:600;margin:0 0 12px;">&#10003; Sent directly to ${escapeHtml(item.recipientEmail)}</div>`
        : `<div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#EFE4D8;color:#7C4A36;font-size:12px;font-weight:600;margin:0 0 12px;">Ready to share with ${escapeHtml(item.displayRecipient)}</div>`;
      const durationMeta = input.hasMixedDurations || input.links.length === 1
        ? ` &nbsp;&middot;&nbsp; Active for ${escapeHtml(item.retentionLabel)}`
        : "";

      return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6EFE7;border:1px solid #E5D9CC;border-radius:14px;margin-bottom:14px;">
          <tr>
            <td style="padding:18px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  ${thumbCell}
                  <td valign="top" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#29211D;margin:0 0 3px;">
                      ${escapeHtml(item.title)}
                    </div>
                    <div style="font-size:13.5px;color:#6A5B52;margin:0 0 10px;">
                      For <strong style="color:#29211D;font-weight:600;">${escapeHtml(item.displayRecipient)}</strong>${durationMeta}
                    </div>
                    ${statusPill}
                    <div>
                      <a href="${escapeHtml(item.keepsakeUrl)}" target="_blank" style="display:inline-block;padding:8px 16px;border-radius:999px;background-color:#29211D;color:#FCF9F4;font-size:12.5px;font-weight:600;text-decoration:none;">
                        Preview card &rarr;
                      </a>
                    </div>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;padding-top:12px;border-top:1px solid #E6D9CB;">
                <tr>
                  <td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#7A6A60;">
                    <span style="font-weight:600;color:#5B4D44;">Private link:</span><br />
                    <a href="${escapeHtml(item.keepsakeUrl)}" target="_blank" style="color:#9F533B;word-break:break-all;text-decoration:underline;">${escapeHtml(item.keepsakeUrl)}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `;
    })
    .join("");

  return `
    ${buildPreheaderHtml(preheader)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
            ${buildBoutiqueHeaderRow(assetBase)}
            <tr>
              <td style="padding:28px 30px 18px;text-align:center;">
                <p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#A85F47;">
                  ${eyebrow}
                </p>
                <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:400;line-height:1.2;color:#29211D;">
                  Your keepsake card is ready
                </h1>
                <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14.5px;line-height:1.65;color:#5B4D44;">
                  Here&rsquo;s your private copy in case you&rsquo;d also like to text or DM the link. We&rsquo;ll send one quiet alert the moment it&rsquo;s opened.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:4px 26px 24px;">
                ${cardsHtml}
                <p style="margin:6px 4px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12.5px;line-height:1.6;color:#827268;text-align:center;">
                  ${escapeHtml(input.footerRetentionCopy)}
                </p>
              </td>
            </tr>
            ${buildBoutiqueFooterRow(shopUrl)}
          </table>
        </td>
      </tr>
    </table>
  `.trim();
}

export function renderFirstOpenEmailHtml(input: FirstOpenEmailInput): string {
  const assetBase = resolveEmailAssetBaseUrl(input.assetBaseUrl);
  const shopUrl = resolveShopUrl(input.shopUrl);
  const openedEnvelopeUrl = `${assetBase}/envelope-opened.jpg`;
  const thumbUrl = cardThumbnailUrl(assetBase, input.templateSlug);
  const preheader = `Your ${input.cardTitle} card arrived safely and was just opened by ${input.displayRecipient}.`;

  const cardPillHtml = thumbUrl
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="background-color:#F6EFE7;border:1px solid #E6D9CB;border-radius:12px;margin:0 auto 22px;">
        <tr>
          <td style="padding:10px 14px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td width="40" style="padding-right:12px;">
                  <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(input.cardTitle)}" width="40" height="53" style="display:block;border-radius:5px;border:1px solid #E2D5C7;" />
                </td>
                <td align="left" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                  <div style="font-family:Georgia,'Times New Roman',serif;font-size:15px;color:#29211D;">${escapeHtml(input.cardTitle)}</div>
                  <div style="font-size:12px;color:#7A6A60;">Delivered &amp; opened by ${escapeHtml(input.displayRecipient)}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `
    : "";

  return `
    ${buildPreheaderHtml(preheader)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F3ECE4;margin:0;padding:0;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FCF9F4;border:1px solid #E6D9CB;border-radius:18px;overflow:hidden;">
            ${buildBoutiqueHeaderRow(assetBase)}
            <tr>
              <td align="center" style="padding:26px 28px 8px;">
                <img src="${escapeHtml(openedEnvelopeUrl)}" alt="Opened little moments card envelope" width="224" style="display:block;max-width:100%;height:auto;border:0;margin:0 auto;" />
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:10px 34px 30px;">
                <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#E7F1E5;color:#385E3F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 12px;">
                  Just Opened
                </div>
                <h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:400;line-height:1.2;color:#29211D;">
                  ${escapeHtml(input.displayRecipient)} just opened your card
                </h1>
                <p style="margin:0 0 22px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.68;color:#5B4D44;max-width:400px;">
                  Thought you&rsquo;d like to know your <strong style="color:#29211D;font-weight:600;">${escapeHtml(input.cardTitle)}</strong> card arrived safely and was just opened.
                </p>
                ${cardPillHtml}
                <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#827268;">
                  We only send this little note once on the first open.
                </p>
              </td>
            </tr>
            ${buildBoutiqueFooterRow(shopUrl, "Send another little moment →")}
          </table>
        </td>
      </tr>
    </table>
  `.trim();
}
