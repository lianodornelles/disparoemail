// Template do e-mail Espelunca — versão HTML + texto puro (melhor entregabilidade).
// Recebe a campanha (c) e a URL de descadastro única daquele destinatário.
//
// O preview do painel (função buildEmailHtml em index.html) repete este desenho.
// Mudou aqui, mude lá também.

// ── LOGO ──────────────────────────────────────────────────────────────
// Logo creme sobre o vinho. Deixando vazio, usa o texto "ESPELUNCA".
const LOGO_URL = "https://disparoemail.vercel.app/logo-creme.png";

// ── CORES DA MARCA (veludo vinho, creme e preto) ──────────────────────
// Ajuste aqui pra reskin rápido do e-mail inteiro.
const BRAND = {
  bg: "#0d0708",       // preto quente (fundo externo)
  card: "#1a0b10",     // veludo escuro (corpo)
  vinho: "#5e0f22",    // faixa do topo
  border: "#3a1420",
  creme: "#f4e9e1",    // título, logo, botão
  text: "#dccfc8",
  muted: "#a8979c",
  footer: "#8a777c",
};

const SERIF = "'Bodoni Moda','Didot','Bodoni MT','Playfair Display',Georgia,'Times New Roman',serif";
const SANS = "Helvetica,Arial,sans-serif";
const ENDERECO = "SCS Quadra 05, Bloco C, Loja 12 &middot; Bras&iacute;lia/DF";

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch])
  );
}

function fmtData(iso) {
  if (!iso) return "data a definir";
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
  return isNaN(d) ? iso : d.toLocaleDateString("pt-BR");
}

// "quinta-feira · 11.12.2026" (vai em caixa alta pelo CSS)
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
function fmtDataLonga(iso) {
  if (!iso) return "data a definir";
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
  if (isNaN(d)) return iso;
  const p = (n) => String(n).padStart(2, "0");
  return `${DIAS[d.getDay()]} · ${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function renderEmail(c, unsubUrl) {
  const B = BRAND;
  const nome = c.nome || "Nome do evento";
  const data = fmtDataLonga(c.data_evento);
  const texto = esc(c.texto || "").replace(/\n/g, "<br>");
  const link = c.link_shotgun || "#";
  const hasLink = !!c.link_shotgun;
  const flyer = c.flyer_url
    ? `<tr><td align="center" style="padding:26px 0 0;"><img src="${esc(c.flyer_url)}" alt="${esc(nome)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>`
    : "";

  const logo = LOGO_URL
    ? `<img src="${esc(LOGO_URL)}" alt="Espelunca" width="210" style="display:block;width:210px;max-width:64%;height:auto;border:0;margin:0 auto;">`
    : `<span style="font-family:${SERIF};color:${B.creme};font-size:30px;letter-spacing:.2em;text-transform:uppercase;">Espelunca</span>`;

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head><body style="margin:0;padding:0;background:${B.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${B.bg};padding:24px 0;">
<tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:${B.card};border:1px solid ${B.border};font-family:${SANS};">
    <tr><td align="center" bgcolor="${B.vinho}" style="background:${B.vinho};padding:34px 30px 30px;">${logo}</td></tr>
    <tr><td align="center" style="padding:34px 34px 0;">
      <div style="font-family:${SANS};color:${B.muted};font-size:11px;letter-spacing:.28em;text-transform:uppercase;">${esc(data)}</div>
      <h1 style="font-family:${SERIF};color:${B.creme};font-size:36px;line-height:1.12;margin:14px 0 0;font-weight:500;letter-spacing:.05em;text-transform:uppercase;">${esc(nome)}</h1>
      <div style="width:44px;height:1px;line-height:1px;font-size:1px;background:${B.creme};margin:22px auto 0;">&nbsp;</div>
    </td></tr>
    <tr><td style="padding:22px 40px 0;font-family:${SANS};color:${B.text};font-size:15px;line-height:1.7;">${texto}</td></tr>
    ${flyer}
    <tr><td align="center" style="padding:30px 30px 10px;">
      <a href="${esc(link)}" style="display:inline-block;background:${B.creme};color:${B.vinho};text-decoration:none;font-family:${SANS};font-weight:700;font-size:13px;padding:16px 34px;letter-spacing:.2em;text-transform:uppercase;">Garantir ingresso</a>
      ${hasLink ? `<div style="font-family:${SANS};color:${B.muted};font-size:11px;margin-top:12px;letter-spacing:.08em;">via Shotgun</div>` : ``}
    </td></tr>
    <tr><td align="center" style="padding:30px 34px 30px;">
      <div style="border-top:1px solid ${B.border};padding-top:24px;">
        <div style="font-family:${SERIF};font-style:italic;color:${B.creme};font-size:17px;">D&eacute;cadence avec &eacute;l&eacute;gance</div>
        <div style="font-family:${SANS};color:${B.muted};font-size:12px;line-height:1.7;margin-top:8px;">Sagu&atilde;o para comer. Sal&atilde;o para jogar. Por&atilde;o para dan&ccedil;ar.<br>${ENDERECO}</div>
        <div style="font-family:${SANS};color:${B.footer};font-size:11px;line-height:1.6;margin-top:16px;">
          Voc&ecirc; recebe este e-mail porque entrou em contato com os eventos da Espelunca.<br>
          <a href="${esc(unsubUrl)}" style="color:${B.muted};">Descadastrar</a>
        </div>
      </div>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

// Versão em texto puro — enviada junto do HTML. Ajuda a cair menos em "promoções"/spam.
export function renderText(c, unsubUrl) {
  const nome = c.nome || "Evento";
  const data = fmtData(c.data_evento);
  const linkLine = c.link_shotgun ? `Ingressos: ${c.link_shotgun}\n\n` : "";
  return `ESPELUNCA

${nome} — ${data}

${(c.texto || "").trim()}

${linkLine}—
Espelunca · SCS Quadra 05, Bloco C, Loja 12 · Brasília/DF
Você recebe este e-mail porque entrou em contato com os eventos da Espelunca.
Descadastrar: ${unsubUrl}`;
}
