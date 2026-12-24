"use strict";
require("dotenv").config();
try { 
  if (typeof global.WebSocket === 'undefined') {
    global.WebSocket = require("ws"); 
  }
} catch {}
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { createClient } = require("@supabase/supabase-js");

const PORT = process.env.PORT || 3000;
const FIXED_AD_PRICE = Number(process.env.FIXED_AD_PRICE || 1);
const STATIC_DIR = __dirname;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("❌ Erreur : SUPABASE_URL et SUPABASE_SECRET_KEY manquants");
}

let supabaseAdmin = null;
try {
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
    supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
} catch (e) {
  console.error("❌ Erreur création Supabase client:", e.message);
}

const app = express();

app.use(cors({ origin: (origin, cb) => cb(null, origin || true), credentials: true }));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

app.use((req, _, next) => {
  if (req.path.startsWith("/api/")) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  }
  next();
});

async function requireUser(req, res) {
  if (!supabaseAdmin) {
    res.status(500).json({ error: "Supabase non configuré" });
    return null;
  }
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentification requise." });
    return null;
  }
  const token = auth.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: "Token manquant." });
    return null;
  }
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: "Session invalide." });
    return null;
  }
  return data.user;
}
async function requireAdmin(req, res) {
  const user = await requireUser(req, res);
  if (!user) return null;
  const { data: profile, error } = await supabaseAdmin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (error || !profile || profile.role !== "admin") {
    res.status(403).json({ error: "Accès administrateur requis." });
    return null;
  }
  return user;
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString(), supabaseConfigured: !!supabaseAdmin });
});

app.use("/api", (req, res, next) => {
  if (req.path === "/health") return next();
  if (!supabaseAdmin) {
    return res.status(500).json({ error: "Supabase non configuré" });
  }
  next();
});

// --- PRODUCTS ---
app.get("/api/products", async (req, res) => {
  const { data, error } = await supabaseAdmin.from("products").select("*").order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ products: data || [] });
});
app.post("/api/products", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const body = req.body;
  const payload = {
    ...(body.id ? { id: body.id } : {}),
    nom: String(body.nom || "").trim(),
    age: Number(body.age),
    lieu: String(body.lieu || "").trim(),
    prix: Number(body.prix),
    image: String(body.image || "").trim(),
    updated_at: new Date().toISOString()
  };
  if (!payload.nom || !Number.isFinite(payload.age) || payload.age < 18 || !payload.lieu || !Number.isFinite(payload.prix) || payload.prix <= 0 || !payload.image) {
    return res.status(400).json({ error: "Données produit invalides." });
  }
  if (!payload.id) delete payload.id;
  const { data, error } = await supabaseAdmin.from("products").upsert(payload).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ product: data });
});
app.delete("/api/products/:id", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const { error } = await supabaseAdmin.from("products").delete().eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: "Produit supprimé." });
});

// --- PAYMENTS ---
app.post("/api/payments", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const body = req.body;
  const amount = Number(body.amount);
  const method = String(body.method || "").trim().toLowerCase();
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: "Montant invalide." });
  if (!["paypal","crypto"].includes(method)) return res.status(400).json({ error: "Seuls PayPal et crypto sont acceptés." });
  const proofUrl = String(body.proofUrl || "").trim();
  const reference = String(body.reference || "").trim();
  if (reference.length < 3 || reference.length > 180) return res.status(400).json({ error: "Référence de transaction invalide (3 à 180 caractères)." });
  const target = String(body.target || "recharge").trim();
  if (!["recharge","ad"].includes(target)) return res.status(400).json({ error: "Type de paiement invalide." });
  if (target === "ad" && !body.adId) return res.status(400).json({ error: "Annonce associée manquante." });
  if (target === "ad" && amount !== FIXED_AD_PRICE) return res.status(400).json({ error: `Le tarif de publication est fixé à ${FIXED_AD_PRICE}.` });
  if (target === "ad") {
    const { data: ad, error: adError } = await supabaseAdmin.from("ads").select("id,user_id").eq("id", body.adId).maybeSingle();
    if (adError || !ad || ad.user_id !== user.id) return res.status(403).json({ error: "Cette annonce ne vous appartient pas." });
  }
  const payload = {
    user_id: user.id,
    product_id: body.productId || null,
    ad_id: body.adId || null,
    target,
    amount,
    method,
    status: "pending",
    validation: "pending",
    transaction_reference: reference,
    proof_url: proofUrl
  };
  const { data, error } = await supabaseAdmin.from("payments").insert(payload).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ payment: data, message: "Paiement enregistré." });
});
app.get("/api/payments", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const { data, error } = await supabaseAdmin.from("payments").select("*").order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ payments: data || [] });
});
app.patch("/api/payments/:id", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const body = req.body;
  const allowed = {};
  if (["pending", "accepted", "declined"].includes(body.status)) allowed.status = body.status;
  if (["pending", "valid", "invalid"].includes(body.validation)) allowed.validation = body.validation;
  allowed.updated_at = new Date().toISOString();
  const { data: payment, error } = await supabaseAdmin.from("payments").update(allowed).eq("id", req.params.id).eq("status", "pending").select().single();
  if (error) return res.status(500).json({ error: error.message });
  if (payment.status === "accepted" && payment.target === "ad" && payment.ad_id) {
    await supabaseAdmin.from("ads").update({ status: "active", updated_at: new Date().toISOString() }).eq("id", payment.ad_id);
  }
  if (payment.status === "declined" && payment.target === "ad" && payment.ad_id) {
    await supabaseAdmin.from("ads").update({ status: "declined", updated_at: new Date().toISOString() }).eq("id", payment.ad_id);
  }
  res.json({ payment });
});
app.get("/api/payments/:id/proof", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const { data: payment, error } = await supabaseAdmin.from("payments").select("proof_url").eq("id", req.params.id).single();
  if (error || !payment?.proof_url) return res.status(404).json({ error: "Preuve introuvable." });
  const rawProof = payment.proof_url.split("|")[0];
  if (!rawProof || rawProof.startsWith("reference:")) return res.status(404).json({ error: "Aucun justificatif fichier pour cette transaction." });
  const { data: signed, error: signedError } = await supabaseAdmin.storage.from("payment-proofs").createSignedUrl(rawProof, 300);
  if (signedError || !signed?.signedUrl) return res.status(500).json({ error: signedError?.message || "Impossible de créer le lien." });
  res.redirect(302, signed.signedUrl);
});

// ===== WALLET BACKEND - PORTEFEUILLE PERSO PAR USER =====
app.get("/api/wallet", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const { data: profile, error } = await supabaseAdmin.from("profiles").select("id,username,full_name,balance,total_credited,total_spent,role").eq("id", user.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ 
    wallet: {
      user_id: user.id,
      balance: Number(profile?.balance||0),
      total_credited: Number(profile?.total_credited||0),
      total_spent: Number(profile?.total_spent||0),
      username: profile?.username||"",
      role: profile?.role||"user"
    }
  });
});
app.get("/api/wallet/history", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const { data, error } = await supabaseAdmin.from("payments").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ payments: data||[] });
});
app.post("/api/wallet/recharge", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const amount = Number(req.body.amount);
  const proofUrl = String(req.body.proofUrl||"").trim();
  const method = String(req.body.method || "").trim().toLowerCase();
  const reference = String(req.body.reference || "").trim();
  if (!Number.isFinite(amount) || amount<=0) return res.status(400).json({ error: "Montant invalide." });
  if (!["paypal","crypto"].includes(method)) return res.status(400).json({ error: "Seuls PayPal et crypto sont acceptés." });
  if (reference.length < 3 || reference.length > 180) return res.status(400).json({ error: "Référence de transaction invalide (3 à 180 caractères)." });
  const { data, error } = await supabaseAdmin.from("payments").insert({
    user_id: user.id, target: "recharge", amount, method, status: "pending", validation: "pending",
    transaction_reference: reference,
    proof_url: proofUrl
  }).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ payment: data, message: `Demande PayPal/crypto de ${amount} en attente de vérification.` });
});
app.post("/api/wallet/deduct", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const amount = Number(req.body.amount);
  const productId = req.body.productId||null;
  if (!Number.isFinite(amount) || amount<=0) return res.status(400).json({ error: "Montant invalide" });
  const { data: profile, error: profErr } = await supabaseAdmin.from("profiles").select("balance,total_spent").eq("id", user.id).maybeSingle();
  if (profErr) return res.status(500).json({ error: profErr.message });
  const currentBal = Number(profile?.balance||0);
  if (currentBal < amount) return res.status(400).json({ error: `Solde insuffisant: ${currentBal}$ < ${amount}$` });
  const newBal = currentBal - amount;
  const { error: updErr } = await supabaseAdmin.from("profiles").update({ balance: newBal, updated_at: new Date().toISOString() }).eq("id", user.id);
  if (updErr) return res.status(500).json({ error: updErr.message });
  const { data: payment } = await supabaseAdmin.from("payments").insert({
    user_id: user.id,
    product_id: productId,
    target: "product",
    amount,
    method: "balance",
    status: "accepted",
    validation: "valid",
    proof_url: `balance deduction ${amount}$ -> new ${newBal}$`
  }).select().single();
  await supabaseAdmin.from("profiles").update({ total_spent: Number(profile?.total_spent||0)+amount }).eq("id", user.id);
  res.json({ wallet: { balance: newBal }, payment, message: `Débité ${amount}$ - nouveau solde ${newBal}$` });
});
app.get("/api/wallets", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const { data, error } = await supabaseAdmin.from("wallets").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ wallets: data||[] });
});
app.post("/api/wallets", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const address = String(req.body.wallet_address||req.body.address||"").trim();
  const network = String(req.body.network||"ethereum").trim();
  if (!address || address.length<10) return res.status(400).json({ error: "Adresse wallet invalide" });
  if (!["ethereum","polygon","bsc","solana"].includes(network)) return res.status(400).json({ error: "Réseau invalide" });
  const { data, error } = await supabaseAdmin.from("wallets").insert({ user_id: user.id, wallet_address: address, network }).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ wallet: data });
});
app.delete("/api/wallets/:id", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const { data, error } = await supabaseAdmin.from("wallets").delete().eq("id", req.params.id).eq("user_id", user.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: "Wallet supprimé", wallet: data });
});

// --- ADS ---
app.get("/api/ads", async (req, res) => {
  const { data, error } = await supabaseAdmin.from("ads").select("*").eq("status", "active").order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ads: data || [] });
});

// --- GEOLOCALISATION DES ANNONCES ---
app.post("/api/ads/:id/location-check", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const adId = req.params.id;
    const city = String(req.body.declaredCity || "").trim();
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    const accuracy = req.body.accuracy == null
      ? null
      : Number(req.body.accuracy);

    if (!city || city.length > 120) {
      return res.status(400).json({
        error: "Ville déclarée invalide."
      });
    }

    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        error: "Coordonnées GPS invalides."
      });
    }

    if (
      accuracy !== null &&
      (!Number.isFinite(accuracy) || accuracy < 0)
    ) {
      return res.status(400).json({
        error: "Précision GPS invalide."
      });
    }

    // Vérifier que l'annonce appartient à l'utilisateur
    const { data: ad, error: adError } = await supabaseAdmin
      .from("ads")
      .select("id,user_id")
      .eq("id", adId)
      .maybeSingle();

    if (adError) {
      return res.status(500).json({ error: adError.message });
    }

    if (!ad || ad.user_id !== user.id) {
      return res.status(404).json({
        error: "Annonce introuvable ou accès refusé."
      });
    }

    // Enregistrer le contrôle comme étant en attente
    const { data: check, error: checkError } = await supabaseAdmin
      .from("ad_location_checks")
      .insert({
        ad_id: adId,
        user_id: user.id,
        latitude,
        longitude,
        accuracy_m: accuracy,
        result: "pending",
        reason: "En attente de vérification administrative."
      })
      .select("id,result,created_at")
      .single();

    if (checkError) {
      return res.status(500).json({ error: checkError.message });
    }

    // Enregistrer la ville déclarée
    const { error: updateError } = await supabaseAdmin
      .from("ads")
      .update({
        declared_city: city,
        updated_at: new Date().toISOString()
      })
      .eq("id", adId)
      .eq("user_id", user.id);

    if (updateError) {
      await supabaseAdmin
        .from("ad_location_checks")
        .delete()
        .eq("id", check.id);

      return res.status(500).json({ error: updateError.message });
    }

    return res.status(201).json({
      message: "Localisation enregistrée. Vérification en attente.",
      check
    });

  } catch (error) {
    console.error("Erreur géolocalisation:", error);
    return res.status(500).json({
      error: "Erreur lors de l'enregistrement de la localisation."
    });
  }
});

// Consultation des contrôles par l'administrateur uniquement
app.get("/api/admin/ad-location-checks", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const { data: checks, error } = await supabaseAdmin
    .from("ad_location_checks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const adIds = [...new Set((checks || []).map(item => item.ad_id))];

  let ads = [];

  if (adIds.length) {
    const { data, error: adsError } = await supabaseAdmin
      .from("ads")
      .select("id,title,declared_city,status,user_id")
      .in("id", adIds);

    if (adsError) {
      return res.status(500).json({ error: adsError.message });
    }

    ads = data || [];
  }

  return res.json({ checks: checks || [], ads });
});

app.post("/api/ads", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  const body = req.body;
  const title = String(body.title || "").trim();
  const text = String(body.text || "").trim();
  const mediaUrl = String(body.mediaUrl || "").trim();
  if (!title || (!text && !mediaUrl)) return res.status(400).json({ error: "Titre et contenu requis." });
  const payload = { user_id: user.id, title, text, media_type: String(body.mediaType || "text"), media_url: mediaUrl, status: "pending" };
  const { data, error } = await supabaseAdmin.from("ads").insert(payload).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ ad: data });
});
app.delete("/api/ads/:id", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const { error } = await supabaseAdmin.from("ads").delete().eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: "Annonce supprimée." });
});

// --- SETTINGS ---
app.get("/api/settings", async (req, res) => {
  const { data, error } = await supabaseAdmin.from("settings").select("key,value");
  if (error) return res.status(500).json({ error: error.message });
  const settings = {};
  for (const item of data || []) {
    if (item.key === "payment_redirect_url") settings.paymentRedirectUrl = item.value;
  }
  res.json({ settings });
});
app.patch("/api/settings", async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const url = String(req.body.paymentRedirectUrl || req.body.url || "").trim();
  if (!url) return res.status(400).json({ error: "Lien requis." });
  try { new URL(url); } catch { return res.status(400).json({ error: "URL invalide." }); }
  const { data, error } = await supabaseAdmin.from("settings").upsert({ key: "payment_redirect_url", value: url, updated_at: new Date().toISOString() }).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ settings: { paymentRedirectUrl: data.value } });
});

app.use(express.static(STATIC_DIR, { extensions: ["html"], setHeaders: (res, filePath) => { if (filePath.endsWith(".html")) res.setHeader("Cache-Control", "no-cache"); } }));

app.get("*", (req, res) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "Route API introuvable." });
  const indexPath = path.join(STATIC_DIR, "index.html");
  if (fs.existsSync(indexPath)) return res.sendFile(indexPath);
  res.status(404).send("404");
});

app.use((err, req, res, next) => {
  console.error("❌ Erreur:", err);
  res.status(500).json({ error: "Erreur interne", details: err.message });
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ EscortHub wallet backend démarré sur http://localhost:${PORT}`);
    console.log(`✅ API wallet: /api/wallet, /api/wallet/recharge, /api/wallet/deduct, /api/wallets`);
  });
}

module.exports = app;
