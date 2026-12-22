// server.ts
import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

// src/game/billingCatalog.ts
var PLAY_SKU_CATALOG = {
  pro_pass: {
    productId: "pro_pass",
    sku: "prismdrop_pro_pass",
    type: "inapp_non_consumable",
    title: "Prism Drop PRO",
    fallbackPriceLabel: "$4.99"
  },
  starter_bundle: {
    productId: "starter_bundle",
    sku: "prismdrop_starter_bundle",
    type: "inapp_non_consumable",
    title: "Starter Vault Bundle",
    fallbackPriceLabel: "$1.99"
  },
  gems_pouch: {
    productId: "gems_pouch",
    sku: "prismdrop_gems_pouch_120",
    type: "inapp_consumable",
    title: "Gem Pouch",
    fallbackPriceLabel: "$0.99"
  },
  gems_chest: {
    productId: "gems_chest",
    sku: "prismdrop_gems_chest_700",
    type: "inapp_consumable",
    title: "Gem Chest",
    fallbackPriceLabel: "$4.99"
  },
  gems_vault: {
    productId: "gems_vault",
    sku: "prismdrop_gems_vault_1600",
    type: "inapp_consumable",
    title: "Artisan Vault",
    fallbackPriceLabel: "$9.99"
  },
  gems_crown: {
    productId: "gems_crown",
    sku: "prismdrop_gems_crown_3600",
    type: "inapp_consumable",
    title: "Crown Cache",
    fallbackPriceLabel: "$19.99"
  }
};
var PLAY_SKU_BY_ID = Object.values(
  PLAY_SKU_CATALOG
).reduce((acc, item) => {
  acc[item.sku] = item;
  return acc;
}, {});
var ANDROID_PACKAGE_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
function buildPlayStoreAppUrl(packageName) {
  const cleaned = (packageName ?? "").trim();
  if (!cleaned || !ANDROID_PACKAGE_RE.test(cleaned)) return null;
  return `https://play.google.com/store/apps/details?id=${encodeURIComponent(cleaned)}`;
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var PURCHASE_TOKEN_RE = /^[A-Za-z0-9._\-:=+/]{16,1024}$/;
var redeemedConsumableTokens = /* @__PURE__ */ new Set();
var cachedAccessToken = null;
function parseServiceAccount() {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed.client_email !== "string" || typeof parsed.private_key !== "string" || !parsed.client_email.includes("@") || !parsed.private_key.includes("BEGIN PRIVATE KEY")) {
      return null;
    }
    return {
      client_email: parsed.client_email,
      private_key: parsed.private_key.replace(/\\n/g, "\n"),
      token_uri: "https://oauth2.googleapis.com/token"
    };
  } catch {
    return null;
  }
}
function getPlayPackageName() {
  const pkg = process.env.GOOGLE_PLAY_PACKAGE_NAME?.trim() ?? "";
  return ANDROID_PACKAGE_RE.test(pkg) ? pkg : null;
}
function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function getGooglePlayAccessToken(creds) {
  const nowSec = Math.floor(Date.now() / 1e3);
  if (cachedAccessToken && cachedAccessToken.expiresAt > nowSec + 60) {
    return cachedAccessToken.token;
  }
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600
    })
  );
  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.private_key));
  const assertion = `${signingInput}.${signature}`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });
  if (!tokenRes.ok) {
    throw new Error("Failed to authenticate with Google Play Developer API");
  }
  const data = await tokenRes.json();
  if (!data.access_token) {
    throw new Error("Google OAuth token response missing access token");
  }
  cachedAccessToken = {
    token: data.access_token,
    expiresAt: nowSec + (typeof data.expires_in === "number" ? data.expires_in : 3600)
  };
  return data.access_token;
}
async function verifySinglePlayPurchase(sku, purchaseToken) {
  const def = PLAY_SKU_BY_ID[sku];
  if (!def) {
    return { ok: false, status: 400, error: "Unknown Google Play product SKU." };
  }
  if (!PURCHASE_TOKEN_RE.test(purchaseToken)) {
    return { ok: false, status: 400, error: "Invalid purchase token format." };
  }
  const packageName = getPlayPackageName();
  const creds = parseServiceAccount();
  if (!packageName || !creds) {
    return {
      ok: false,
      status: 503,
      error: "Google Play receipt verification is not configured on the server yet. No items were granted."
    };
  }
  if (def.type === "inapp_consumable" && redeemedConsumableTokens.has(purchaseToken)) {
    return { ok: false, status: 409, error: "This purchase token has already been redeemed." };
  }
  const accessToken = await getGooglePlayAccessToken(creds);
  const baseUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
    packageName
  )}/purchases/products/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(purchaseToken)}`;
  const verifyRes = await fetch(baseUrl, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!verifyRes.ok) {
    return {
      ok: false,
      status: 402,
      error: "Google Play could not verify this purchase token."
    };
  }
  const purchase = await verifyRes.json();
  if (purchase.purchaseState !== 0) {
    return {
      ok: false,
      status: 402,
      error: purchase.purchaseState === 2 ? "Payment is still pending on Google Play." : "Google Play reports this purchase was canceled or not completed."
    };
  }
  let acknowledged = purchase.acknowledgementState === 1;
  let consumed = purchase.consumptionState === 1;
  if (def.type === "inapp_consumable") {
    if (consumed) {
      return { ok: false, status: 409, error: "This consumable purchase was already redeemed." };
    }
    const consumeRes = await fetch(`${baseUrl}:consume`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!consumeRes.ok) {
      return {
        ok: false,
        status: 502,
        error: "Verified on Google Play, but could not finalize consumable delivery."
      };
    }
    consumed = true;
    acknowledged = true;
    redeemedConsumableTokens.add(purchaseToken);
  } else if (!acknowledged) {
    const ackRes = await fetch(`${baseUrl}:acknowledge`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({})
    });
    if (!ackRes.ok) {
      return {
        ok: false,
        status: 502,
        error: "Verified on Google Play, but acknowledgement failed. Retry Restore Purchases."
      };
    }
    acknowledged = true;
  }
  return {
    ok: true,
    status: 200,
    productId: def.productId,
    sku: def.sku,
    orderId: typeof purchase.orderId === "string" ? purchase.orderId : void 0,
    acknowledged,
    consumed
  };
}
async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.get("/api/billing/status", (_req, res) => {
    const packageName = getPlayPackageName();
    const serverConfigured = Boolean(packageName && parseServiceAccount());
    res.json({
      serverVerificationReady: serverConfigured,
      packageName: packageName ?? null,
      playStoreUrl: buildPlayStoreAppUrl(packageName),
      products: Object.values(PLAY_SKU_CATALOG)
    });
  });
  app.post("/api/billing/verify", async (req, res) => {
    try {
      const body = req.body;
      const sku = typeof body?.sku === "string" ? body.sku.trim() : "";
      const purchaseToken = typeof body?.purchaseToken === "string" ? body.purchaseToken.trim() : "";
      const result = await verifySinglePlayPurchase(sku, purchaseToken);
      if (!result.ok) {
        res.status(result.status).json({
          verified: false,
          error: result.error
        });
        return;
      }
      res.json({
        verified: true,
        productId: result.productId,
        sku: result.sku,
        orderId: result.orderId,
        acknowledged: result.acknowledged,
        consumed: result.consumed
      });
    } catch {
      res.status(502).json({
        verified: false,
        error: "Unable to reach Google Play verification right now. Please try again."
      });
    }
  });
  app.post("/api/billing/restore", async (req, res) => {
    try {
      const body = req.body;
      if (!Array.isArray(body?.purchases)) {
        res.status(400).json({ verified: false, error: "Missing purchases list." });
        return;
      }
      const items = body.purchases.slice(0, 20);
      const restored = [];
      let lastError;
      for (const raw of items) {
        const entry = raw;
        const sku = typeof entry?.sku === "string" ? entry.sku.trim() : "";
        const purchaseToken = typeof entry?.purchaseToken === "string" ? entry.purchaseToken.trim() : "";
        const def = PLAY_SKU_BY_ID[sku];
        if (!def || def.type !== "inapp_non_consumable") continue;
        const result = await verifySinglePlayPurchase(sku, purchaseToken);
        if (result.ok && result.productId && result.sku) {
          restored.push({
            productId: result.productId,
            sku: result.sku,
            orderId: result.orderId
          });
        } else {
          lastError = result.error;
        }
      }
      res.json({
        verified: true,
        restored,
        error: restored.length === 0 ? lastError : void 0
      });
    } catch {
      res.status(502).json({
        verified: false,
        error: "Unable to restore purchases from Google Play right now."
      });
    }
  });
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Prism Drop server listening on port ${PORT}`);
  });
}
startServer();
