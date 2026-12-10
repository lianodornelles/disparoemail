// POST /api/send  ->  dispara uma campanha
// Body: { "campanhaId": "<uuid>" }
// Autorização: ou um usuário logado (header Authorization: Bearer <token do Supabase>,
// que o app manda sozinho), ou o SEND_SECRET (header x-espelunca-key) pra testes manuais.

import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";
import { renderEmail, renderText } from "../lib/template.js";

const resend = new Resend(process.env.RESEND_API_KEY);
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE);

const FROM = process.env.MAIL_FROM || "Espelunca <onboarding@resend.dev>";
const APP_URL = process.env.APP_URL || "";

export const maxDuration = 60;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

async function autorizado(req) {
  // 1) senha de admin (testes via console/curl)
  if (req.headers["x-espelunca-key"] && req.headers["x-espelunca-key"] === process.env.SEND_SECRET) return true;
  // 2) usuário logado no app (JWT do Supabase)
  const auth = req.headers["authorization"] || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (token) {
    const { data, error } = await db.auth.getUser(token);
    if (data?.user && !error) return true;
  }
  return false;
}

const POR_CHAMADA = 500;

function montar(c, p) {
  const unsub = `${APP_URL}/api/unsub?t=${p.unsub_token}`;
  return {
    from: FROM,
    to: p.email,
    subject: c.assunto || c.nome,
    html: renderEmail(c, unsub),
    text: renderText(c, unsub),
    // Descadastro em um clique (RFC 8058). O Gmail e o Yahoo exigem de quem envia em
    // volume; é o que faz aparecer o "Cancelar inscrição" ao lado do remetente.
    // O /api/unsub aceita o POST que o provedor dispara nesse clique.
    headers: {
      "List-Unsubscribe": `<${unsub}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

async function enviarParte(res, c, after, jaEnviados) {
  if (c.status === "enviada") return res.status(409).json({ error: "esta campanha já foi enviada" });

  let q = db.rpc("destinatarios_campanha", { p_id: c.id });
  if (after) q = q.gt("email", after);
  const { data, error } = await q.order("email", { ascending: true }).limit(POR_CHAMADA);
  if (error) return res.status(500).json({ error: "erro ao buscar destinatários: " + error.message, after });
  const rows = data || [];
  if (rows.length === 0 && !after) return res.status(400).json({ error: "nenhum destinatário" });

  let enviados = 0;
  let ultimo = after; // último e-mail com envio confirmado pela Resend
  for (const lote of chunk(rows, 100)) {
    const { error: e } = await resend.batch.send(lote.map((p) => montar(c, p)));
    if (e) {
      await db.from("campanhas").update({ destinatarios: jaEnviados + enviados }).eq("id", c.id);
      return res.status(502).json({ error: e.message || String(e), enviados, after: ultimo });
    }
    enviados += lote.length;
    ultimo = lote[lote.length - 1].email;
    await sleep(500);
  }

  const fim = rows.length < POR_CHAMADA;
  const total = jaEnviados + enviados;
  await db.from("campanhas")
    .update(fim
      ? { status: "enviada", sent_at: new Date().toISOString(), destinatarios: total }
      : { destinatarios: total })
    .eq("id", c.id);

  return res.status(200).json({ ok: true, parcial: !fim, enviados, total, after: ultimo });
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  if (!(await autorizado(req))) return res.status(401).json({ error: "não autorizado" });

  const { campanhaId, emPartes, after, jaEnviados } = req.body || {};
  if (!campanhaId) return res.status(400).json({ error: "campanhaId é obrigatório" });

  const { data: c, error: e1 } = await db
    .from("campanhas").select("*").eq("id", campanhaId).single();
  if (e1 || !c) return res.status(404).json({ error: "campanha não encontrada" });

  // Modo em partes (o painel novo usa este): cada chamada manda no máximo POR_CHAMADA
  // e-mails, em ordem de e-mail, e devolve onde parou. O painel chama de novo com
  // "after" até acabar. Assim nenhuma chamada chega perto do tempo limite da função,
  // e uma falha no meio não obriga a recomeçar a lista.
  if (emPartes) return enviarParte(res, c, after || null, Number(jaEnviados) || 0);

  // busca em páginas de 1000 (o Supabase limita 1000 por consulta) -> serve pra qualquer tamanho de lista
  let rows = [];
  { const page = 1000; let from = 0;
    while (true) {
      const { data, error } = await db.rpc("destinatarios_campanha", { p_id: campanhaId }).range(from, from + page - 1);
      if (error) return res.status(500).json({ error: "erro ao buscar destinatários: " + error.message });
      rows = rows.concat(data || []);
      if (!data || data.length < page) break;
      from += page;
    }
  }
  if (rows.length === 0) return res.status(400).json({ error: "nenhum destinatário" });

  let enviados = 0;
  for (const lote of chunk(rows, 100)) {
    const payload = lote.map((p) => montar(c, p));
    const { error } = await resend.batch.send(payload);
    if (error) return res.status(502).json({ error: error.message || String(error), enviados });
    enviados += lote.length;
    await sleep(500);
  }

  await db.from("campanhas")
    .update({ status: "enviada", sent_at: new Date().toISOString(), destinatarios: enviados })
    .eq("id", campanhaId);

  return res.status(200).json({ ok: true, enviados });
}
