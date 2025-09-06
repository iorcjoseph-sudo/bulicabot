process.on('uncaughtException', e => console.error('❌ uncaughtException:', e));
process.on('unhandledRejection', e => console.error('❌ unhandledRejection:', e));
const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason, downloadContentFromMessage } = require('@whiskeysockets/baileys');
const Pino = require('pino');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const { exec } = require('child_process');
const axios = require('axios');
const continentes = {
  AF: "África 🌍",
  AN: "Antártica 🧊",
  AS: "Ásia 🌏",
  EU: "Europa 🌍",
  NA: "América do Norte 🌎",
  OC: "Oceania 🌊",
  SA: "América do Sul 🌎"
};
// ===== Arquivos salvos =====
let agenda = fs.existsSync('./agenda.json') ? JSON.parse(fs.readFileSync('./agenda.json')) : {};
let vips = fs.existsSync('./vips.json') ? JSON.parse(fs.readFileSync('./vips.json')) : {};
let permissoesVip = fs.existsSync('./permissoesVip.json') ? JSON.parse(fs.readFileSync('./permissoesVip.json')) : {};
let usoComandos = fs.existsSync('./usoComandos.json') ? JSON.parse(fs.readFileSync('./usoComandos.json')) : {};
let contagemMensagens = {};
try {
  if (fs.existsSync('./contagemMensagens.json')) {
    const dados = fs.readFileSync('./contagemMensagens.json');
    contagemMensagens = JSON.parse(dados);
  }
} catch (e) {
  console.error('Erro ao carregar contagemMensagens.json:', e);
  contagemMensagens = {};
}
let ultimasMensagens = fs.existsSync('./ultimasMensagens.json')  ? JSON.parse(fs.readFileSync('./ultimasMensagens.json'))  : {};
let marcacoes;try { marcacoes = JSON.parse(fs.readFileSync('./marcacoes.json') || '{}');} catch { marcacoes = {};}
let apagadas = fs.existsSync('./apagadas.json') ? JSON.parse(fs.readFileSync('./apagadas.json')) : {};
let ausentes = fs.existsSync('./ausentes.json') ? JSON.parse(fs.readFileSync('./ausentes.json')) : {};
let resenhasGerais = fs.existsSync('./resenhasGerais.json') ? JSON.parse(fs.readFileSync('./resenhasGerais.json')) : {};
let resenhasIndividuais = fs.existsSync('./resenhasIndividuais.json') ? JSON.parse(fs.readFileSync('./resenhasIndividuais.json')) : {};
let stickersUsadas = fs.existsSync('./stickersUsadas.json') ? JSON.parse(fs.readFileSync('./stickersUsadas.json')) : {};
let cacheMensagens = {};
let ultimoAvisoAusente = {};
let contadorResenha = {};
let consules = fs.existsSync('./consules.json') ? JSON.parse(fs.readFileSync('./consules.json')) : {};
let ditadores = fs.existsSync('./ditadores.json') ? JSON.parse(fs.readFileSync('./ditadores.json')) : {};
let coImperadores = carregarArquivo('coImperadores') || {};
let moedas = carregarArquivo('moedas') || {};
let mensagensGrupo = fs.existsSync('./mensagensGrupo.json') ? JSON.parse(fs.readFileSync('./mensagensGrupo.json')) : {};
let recordesData = fs.existsSync('./recordes.json')  ? JSON.parse(fs.readFileSync('./recordes.json'))  : {};
let duelos = {};
let exilados = fs.existsSync('./exilados.json') ? JSON.parse(fs.readFileSync('./exilados.json')) : {};
let leiMarcialGrupos = {};
// ===== XP / CONTADORXP (persistentes) =====
let xp = carregarArquivo('xp') || {};                 // { uid: { xp: Number, level: Number } }
let contadorXP = carregarArquivo('contadorXP') || {}; // { uid: Number }

function salvarXP()          { salvarArquivo('xp', xp); }
function salvarContadorXP()  { salvarArquivo('contadorXP', contadorXP); }
let relatorioData = fs.existsSync('./relatorio.json') ? JSON.parse(fs.readFileSync('./relatorio.json')) : {};
let mutadosRaw = carregarArquivo('mutados');
let mutados = Array.isArray(mutadosRaw) ? mutadosRaw : [];
let impulsos = carregarArquivo('impulsos') || {};
let rankAtivo = fs.existsSync('./rankAtivo.json') ? JSON.parse(fs.readFileSync('./rankAtivo.json'))  : {};
let profissoes = fs.existsSync('./profissoes.json') ? JSON.parse(fs.readFileSync('./profissoes.json')) : {};
let territorios = carregarArquivo('territorios') || {};   // { [jid]: { [slug]: Territ } }
let conquistas = fs.existsSync('./conquistas.json') ? JSON.parse(fs.readFileSync('./conquistas.json')) : {};
let mutes = carregarArquivo('mutes') || {}; // { [jid]: { [userId]: { until, by, reason } } }
function salvarMutes() { salvarArquivo('mutes', mutes); }
let casamentos       = carregarArquivo('casamentos') || {};        // { [jid]: { [userId]: parceiroId } }
let casamentosDesde = carregarArquivo('casamentosDesde') || {};
function getDesdeMap(gid) {
  if (!casamentosDesde[gid]) casamentosDesde[gid] = {};
  return casamentosDesde[gid];
}
function salvarCasamentosDesde() {
  salvarArquivo('casamentosDesde', casamentosDesde);
}
let pedidosCasamento = carregarArquivo('pedidosCasamento') || {};  // { [jid]: { [alvoId]: { de, expira } } }
let sexoLog    = carregarArquivo('sexoLog')    || {}; // { [jid]: { [user]: parceiroUltimoAto } }
let filhos     = carregarArquivo('filhos')     || {}; // { [jid]: { [user]: [ nomesDosFilhos ] } }
let pets = carregarArquivo('pets') || {}; // { [jid]: { [userId]: { nome,tipo,lv,xp,fome,felicidade,energia,criadoEm } } }
// === Amizades (JSON) ===
let amizades = carregarArquivo('amizades') || {}; // { [jid]: { [A]: { [B]: { pts, last } } } }
function salvarAmizades () { salvarArquivo('amizades', amizades); }
// ===== [PERP] Config & storage =====
const PERPETUO_ADMINS = new Set([
  '33745594463@s.whatsapp.net',   // você (Imperador Supremo)
  '557591676910@s.whatsapp.net',  // seu amigo
]);

// Usa SEU sistema de disco:
let casamentosPerpetuos = carregarArquivo('casamentosPerpetuos') || {}; 
// Estrutura: { [jid]: { [uid]: true } }

function getPerpMap(g) {
  if (!casamentosPerpetuos[g]) casamentosPerpetuos[g] = {};
  return casamentosPerpetuos[g];
}
function salvarPerpetuos() {
  salvarArquivo('casamentosPerpetuos', casamentosPerpetuos);
}
function isPerpAdmin(uid) {
  return PERPETUO_ADMINS.has(uid);
}

let imperadorID = null;
let imperadorNumero = "33745594463@s.whatsapp.net";

// ===== Funções úteis =====
function salvarArquivo(nome, dados) {
    fs.writeFileSync(`./${nome}.json`, JSON.stringify(dados, null, 2));
}
function isImperador(user) {
    return user === imperadorID || user === imperadorNumero;
}
function carregarArquivo(nome) {
    const fs = require('fs');
    try {
        if (fs.existsSync(`./${nome}.json`)) {
            return JSON.parse(fs.readFileSync(`./${nome}.json`));
        } else {
            return {};
        }
    } catch (error) {
        console.error(`Erro ao carregar ${nome}:`, error);
        return {};
    }
}
function isCoImperador(user) {
    return coImperadores[user] === true;
}
function isDitador(user) {
    return ditadores[user] === true;
}

function isConsul(user) {
    return consules[user] === true;
}
function isVipOuImperador(user, chat) {
    if (chat && chat.endsWith('@s.whatsapp.net')) return true; // conversa privada sempre permitido
    return isImperador(user) || isDitador(user) || isConsul(user) || isRei(user);
}
// ——— Helpers de permissão e util ———
async function ehAdminDoGrupo(sock, jid, uid) {
  try {
    const meta = await sock.groupMetadata(jid);
    const p = (meta?.participants || []).find(x => (x.id || x.jid) === uid);
    const role = p?.admin || p?.role; // baileys usa "admin" === 'admin' | 'superadmin'
    return role === 'admin' || role === 'superadmin';
  } catch {
    return false;
  }
}

function ehImperadorOuCo(uid) {
  const co = (typeof isCoImperador === 'function') && isCoImperador(uid);
  return isImperador(uid) || co;
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function isMutedNow(jid, uid) {
  if (!mutes[jid] || !mutes[jid][uid]) return null;
  const info = mutes[jid][uid];
  if (Date.now() >= (info.until || 0)) {
    // expirou → limpa
    delete mutes[jid][uid];
    salvarMutes();
    return null;
  }
  return info; // ainda mutado
}

async function apagarMensagem(sock, jid, msg, authorId) {
  try {
    const payload = {
      remoteJid: jid,
      fromMe: false,
      id: msg.key?.id
    };
    if (jid.endsWith('@g.us')) payload.participant = authorId;

    await sock.sendMessage(jid, { delete: payload });
  } catch (e) {
    console.error('Falha ao apagar msg mutado:', e);
  }
}
function podePunir(senderId, isAdminFlag) {
  const co = (typeof isCoImperador === 'function') && isCoImperador(senderId);
  return isImperador(senderId) || co || !!isAdminFlag;
}
function parseDur(raw, defMin = 30) {
  if (!raw) return defMin * 60 * 1000;
  raw = String(raw).trim().toLowerCase();
  const m = raw.match(/^(\d+)\s*([smhd])?$/);
  if (!m) return defMin * 60 * 1000;
  const val = parseInt(m[1], 10);
  const unit = m[2] || 'm';
  const mult = unit === 's' ? 1000
            : unit === 'm' ? 60 * 1000
            : unit === 'h' ? 60 * 60 * 1000
            : /* d */       24 * 60 * 60 * 1000;
  return val * mult;
}
function tempoHumanoDesde(ts) {
  if (!ts) return 'há pouco';
  const diffMs = Date.now() - ts;
  const sec = Math.max(0, Math.floor(diffMs / 1000));
  const ano = Math.floor(sec / 31557600); // 365.25d
  let r = sec - ano * 31557600;
  const mes = Math.floor(r / 2592000);    // 30d aprox
  r -= mes * 2592000;
  const dia = Math.floor(r / 86400);
  r -= dia * 86400;
  const hora = Math.floor(r / 3600);
  r -= hora * 3600;
  const min = Math.floor(r / 60);

  const partes = [];
  if (ano) partes.push(`${ano} ano${ano>1?'s':''}`);
  if (mes) partes.push(`${mes} mês${mes>1?'es':''}`);
  if (dia) partes.push(`${dia} dia${dia>1?'s':''}`);
  if (!ano && !mes && hora) partes.push(`${hora}h`);
  if (!ano && !mes && !hora && min) partes.push(`${min}min`);
  if (partes.length === 0) return 'agora mesmo';
  return 'há ' + partes.slice(0, 2).join(' e ');
}
function assinaturaCerimonial(userId, jid) {
  const nome = nomeContato(userId, jid);
  if (isImperador(userId)) {
    return `
✍️ Em nome de Sua Majestade,
*${nome}*, Augusto de Todo o Império,
Guardião da Coroa e Ditador Perpétuo.`;
  }
  if (isConsul(userId)) {
    return `
✍️ Por delegação de Sua Majestade,
*${nome}*, Cônsul do Império.`;
  }
  return '';
}
function salvarTerritorios() { salvarArquivo('territorios', territorios); }

function tSlug(nome) {
  return String(nome || '').trim().toLowerCase().replace(/\s+/g,'-').slice(0,40);
}

function getGrupoMap(jid) {
  if (!territorios[jid]) territorios[jid] = {};
  return territorios[jid];
}

function getNome(uid, jid) {
  const n = nomeContato(uid, jid);
  return n && !n.includes('@g.us') ? n : `+${uid.split('@')[0]}`;
}
function msStr(ms){
  if (ms <= 0) return 'pronto ✅';
  const s = Math.floor(ms/1000);
  const h = Math.floor(s/3600);
  const m = Math.floor((s%3600)/60);
  return `${h}h ${m}m`;
}
function tempoTributoRestante(t){
  if (!t.lastTributo) return 'pronto ✅';
  const falta = HORAS_TRIBUTO*3600000 - (Date.now() - (t.lastTributo||0));
  return msStr(falta);
}
function fmtLinhaTerrit(t, jid){
  const poder = (t.defesa||0) + (t.guarnicao||0);
  const gov   = (t.gov && String(t.gov).trim()) ? t.gov : '—';
  const pronto = tempoTributoRestante(t);
  return [
    `• *${t.nome}*`,
    `  🛡️ *${poder}*  |  💰 *${t.renda||0}/ciclo*  |  ⏳ ${pronto}`,
    `  🏛️ ${gov}`
  ].join('\n');
}
// cria um território novo “virgem”
function novoTerritorio(nome, dono) {
  return {
    nome,
    dono,                // JID do dono
    governo: null,       // <- governo livre, definido depois
    defesa: 100,
    guarnicao: 0,
    renda: 50,
    criadoEm: Date.now(),
    lastTributo: 0,
    // novos campos para o sistema político
    popularidade: 50,    // 0 a 100
    leis: []             // lista de leis locais
  };
}
// formata listinha
function fmtLinha(t, jid) {
  return `• *${t.nome}* — 👑 ${getNome(t.dono, jid)} | 🛡️ ${t.defesa + t.guarnicao} | 💰 ${t.renda}/ciclo`;
}

// coleta permitida a cada X horas
const HORAS_TRIBUTO = 6;
function podeTributar(t) {
  return (Date.now() - (t.lastTributo || 0)) >= HORAS_TRIBUTO * 3600 * 1000;
}
function unwrap(msg) {
  // desencaixota viewOnce / ephemeral / documentWithCaption etc
  let m = msg;
  if (!m) return null;
  let content = m.message || {};
  if (content.ephemeralMessage) content = content.ephemeralMessage.message;
  if (content.viewOnceMessageV2) content = content.viewOnceMessageV2.message;
  if (content.viewOnceMessage) content = content.viewOnceMessage.message;
  return { ...m, message: content };
}

function quotedAsWaMessage(msg, jid) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  if (!ctx?.quotedMessage) return null;
  // monta um WAMessage com key + quotedMessage
  return unwrap({
    key: {
      remoteJid: jid,
      fromMe: ctx.participant === undefined ? false : undefined,
      id: ctx.stanzaId,
      participant: ctx.participant
    },
    message: ctx.quotedMessage
  });
}

async function saveStreamToTmp(stream, ext) {
  const file = path.join(__dirname, `stkr_${Date.now()}.${ext}`);
  const w = fs.createWriteStream(file);
  await new Promise((res, rej) => {
    stream.pipe(w);
    stream.on('end', res);
    stream.on('error', rej);
  });
  return file;
}

async function downloadAnyMedia(waMsg) {
  // retorna { type: 'image'|'video', path }
  const m = unwrap(waMsg);
  const C = m?.message || {};
  let node, type;
  if (C.imageMessage)   { node = { imageMessage: C.imageMessage };   type = 'image'; }
  else if (C.videoMessage) { node = { videoMessage: C.videoMessage }; type = 'video'; }
  else return null;

  const buff = await downloadMediaMessage({ key: m.key, message: node }, 'buffer', {});
  const file = await saveStreamToTmp(require('stream').Readable.from(buff), type === 'image' ? 'jpg' : 'mp4');
  return { type, path: file };
}

async function injectExif(inPath, outPath, pack, author) {
  // usa webpmux se existir; se não, só copia
  return new Promise((resolve) => {
    // cria exif json (metadados de sticker)
    const exifJson = {
      "sticker-pack-name": pack,
      "sticker-pack-publisher": author,
      "emojis": ["✨"]
    };
    const exifBin = Buffer.concat([
      Buffer.from([0x45,0x58,0x49,0x46,0x00,0x00]), // "EXIF\0\0"
      Buffer.from(JSON.stringify(exifJson), 'utf8')
    ]);
    const exifFile = path.join(__dirname, `exif_${Date.now()}.bin`);
    fs.writeFileSync(exifFile, exifBin);

    // testa se webpmux existe
    exec('which webpmux', (e) => {
      if (e) {
        // sem webpmux: envia sem EXIF
        fs.copyFileSync(inPath, outPath);
        try { fs.unlinkSync(exifFile); } catch {}
        return resolve();
      }
      // com webpmux
      exec(`webpmux -set exif "${exifFile}" "${inPath}" -o "${outPath}"`, (_e2) => {
        try { fs.unlinkSync(exifFile); } catch {}
        if (_e2) {
          // se falhar, pelo menos copia
          fs.copyFileSync(inPath, outPath);
        }
        resolve();
      });
    });
  });
}
function ensurePair(jid, a, b) {
  if (!amizades[jid]) amizades[jid] = {};
  if (!amizades[jid][a]) amizades[jid][a] = {};
  if (!amizades[jid][b]) amizades[jid][b] = {};
  if (!amizades[jid][a][b]) amizades[jid][a][b] = { pts: 0, last: 0 };
  if (!amizades[jid][b][a]) amizades[jid][b][a] = { pts: 0, last: 0 };
}

// aplica decaimento de amizade se passaram blocos de 3h sem interação
function applyDecay3h(jid, a, b, agora = Date.now()) {
  ensurePair(jid, a, b);
  const ab = amizades[jid][a][b];
  const ba = amizades[jid][b][a];

  const last = Math.max(ab.last || 0, ba.last || 0);
  if (!last) return; // nunca interagiram

  const THREE_HOURS = 3 * 60 * 60 * 1000;
  const blocks = Math.floor((agora - last) / THREE_HOURS);
  if (blocks <= 0) return;

  const DECAY_PER_BLOCK = 2; // perde 2 pontos por bloco de 3h
  const dec = blocks * DECAY_PER_BLOCK;

  ab.pts = Math.max(0, (ab.pts || 0) - dec);
  ba.pts = Math.max(0, (ba.pts || 0) - dec);

  // não atualiza o 'last' aqui — só na interação real
}

// somar amizade entre A e B (bidirecional) — SEM COOLDOWN, com decaimento a cada 3h
function addAmizade(jid, a, b, pts = 1, motivo = '') {
  if (!jid || !a || !b || a === b) return;
  const agora = Date.now();

  ensurePair(jid, a, b);
  // aplica decaimento antes de somar
  applyDecay3h(jid, a, b, agora);

  const ab = amizades[jid][a][b];
  const ba = amizades[jid][b][a];

  // soma (limite opcional)
  const cap = 9999;
  ab.pts = Math.min(cap, (ab.pts || 0) + pts);
  ba.pts = Math.min(cap, (ba.pts || 0) + pts);

  ab.last = agora;
  ba.last = agora;

  salvarAmizades();
}
function salvarPets() { salvarArquivo('pets', pets); }
function getPetsGrupo(grp) { if (!pets[grp]) pets[grp] = {}; return pets[grp]; }
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const TIPOS_PET = [
  'cão','gato','lobo','raposa','coruja','dragão','fênix','tartaruga','hamster'
];

function barra(v) {
  const blocks = Math.round(v / 10);
  return '▰'.repeat(blocks) + '▱'.repeat(10 - blocks) + ` ${v}%`;
}

function ganharXP(pet, qtd) {
  pet.xp += qtd;
  while (pet.xp >= 100) {
    pet.xp -= 100;
    pet.lv += 1;
  }
}
function salvarExilados() {
    fs.writeFileSync('./exilados.json', JSON.stringify(exilados, null, 2));
}
function registrarUso(user) {
    if (!usoComandos[user]) usoComandos[user] = 0;
    usoComandos[user]++;
    salvarArquivo('usoComandos', usoComandos);
}
function carregarArquivo(nome) {
  const p = path.join(__dirname, `${nome}.json`);
  if (!fs.existsSync(p)) return {};
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}
function salvarArquivo(nome, dados) {
  const p = path.join(__dirname, `${nome}.json`);
  fs.writeFileSync(p, JSON.stringify(dados, null, 2));
}
function alvoDoComando(msg) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const men = ctx.mentionedJid?.[0];
  const rep = ctx.participant;
  return men || rep || null;
}
function salvarCasamentos() { salvarArquivo('casamentos', casamentos); }

function salvarPedidos()    { salvarArquivo('pedidosCasamento', pedidosCasamento); }
function infoOuNada(label, valor, icone) {
  if (!valor || valor === "" || valor === "Não informado" || valor === "Não disponível") return "";
  return `${icone} *${label}:* ${valor}\n`;
}
function salvarRankAtivo() {
    fs.writeFileSync('./rankAtivo.json', JSON.stringify(rankAtivo, null, 2));
}
function adicionarConquista(userId, conquista) {
    if (!conquistas[userId]) conquistas[userId] = [];
    if (!conquistas[userId].includes(conquista)) {
        conquistas[userId].push(conquista);
        salvarConquistas();
    }
}
function salvarConquistas() {
    fs.writeFileSync('./conquistas.json', JSON.stringify(conquistas, null, 2));
}
function salvarProfissoes() {
    fs.writeFileSync('./profissoes.json', JSON.stringify(profissoes, null, 2));
}
function salvarRecordes() {
    fs.writeFileSync('./recordes.json', JSON.stringify(recordesData, null, 2));
}
function salvarExilados() {
  fs.writeFileSync('./exilados.json', JSON.stringify(exilados, null, 2));
}
function salvarCargo(arquivo, dados) {
    fs.writeFileSync(`./${arquivo}.json`, JSON.stringify(dados, null, 2));
}
function registrarMensagem(chat, user, msg) {
    if (!contagemMensagens[chat]) contagemMensagens[chat] = {};
    if (!contagemMensagens[chat][user]) contagemMensagens[chat][user] = 0;
    contagemMensagens[chat][user]++;
    salvarArquivo('contagemMensagens', contagemMensagens);
    contagemMensagens[chat][user]++;
salvarArquivo('contagemMensagens', contagemMensagens);

// ===== CONQUISTAS AUTOMÁTICAS POR MENSAGENS =====
const totalMensagens = contagemMensagens[chat][user];

if (totalMensagens >= 50) adicionarConquista(user, 'Primeiro Papo 💬');
if (totalMensagens >= 200) adicionarConquista(user, 'Tagarela 🗣️');
if (totalMensagens >= 500) adicionarConquista(user, 'Fofoqueiro Oficial 📰');
if (totalMensagens >= 1000) adicionarConquista(user, 'Viciado em Resenha 🔥');
if (totalMensagens >= 2500) adicionarConquista(user, 'Resenheiro Supremo 👑');
if (totalMensagens >= 5000) adicionarConquista(user, 'Lenda do Teclado ⚡');
if (totalMensagens >= 10000) adicionarConquista(user, 'Deus da Resenha 🕊️');

    if (msg.message?.stickerMessage) {
        if (!stickersUsadas[chat]) stickersUsadas[chat] = {};
        if (!stickersUsadas[chat][user]) stickersUsadas[chat][user] = 0;
        stickersUsadas[chat][user]++;
        salvarArquivo('stickersUsadas', stickersUsadas);
    }

    // Captura absurdos
    if (msg.message?.conversation && msg.message.conversation.length > 50) {
        if (!absurdos[chat]) absurdos[chat] = [];
        absurdos[chat].push({
            from: user,
            content: msg.message.conversation,
            time: new Date().toLocaleString()
        });
        if (absurdos[chat].length > 30) absurdos[chat].shift();
        salvarArquivo('absurdos', absurdos);
    }
}
function nomeContato(id, chat, metadata) {
    if (agenda[chat] && agenda[chat][id]) return agenda[chat][id];
    return metadata?.participants?.find(p => p.id === id)?.name || `@${id.split('@')[0]}`;
}

// ===== Início do Bot =====
async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        logger: Pino({ level: 'silent' }),
        printQRInTerminal: true,
        auth: state,
        version,
        browser: ['Bot do Imperador', 'Chrome', '10.0']
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        if (update.qr) {
            console.clear();
            qrcode.generate(update.qr, { small: true });
        }
        if (update.connection === 'open') {
            imperadorID = sock.user.id;
            console.log(`⚔️ Imperador conectado: ${imperadorID}`);
        }
        if (update.connection === 'close' && update.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) {
            startBot();
        }
    });

        // ===== Mensagens =====
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message) return;
        const jid = msg.key.remoteJid;
 const senderId = msg.key.participant || msg.key.remoteJid;
        ultimasMensagens[senderId] = Date.now();
salvarArquivo('ultimasMensagens', ultimasMensagens);
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
        const comando = text.toLowerCase();
        const args = text.split(' ');
        const texto = args.join(' ');
        // ===== INTERCEPTOR DE MUTE =====
// Se o autor está mutado, apaga a mensagem e não processa mais nada
if (jid && jid.endsWith('@g.us')) {
  const infoMute = isMutedNow(jid, senderId);
  if (infoMute) {
    await apagarMensagem(sock, jid, msg, senderId);
    return; // interrompe o processamento do restante (nenhum comando roda)
  }
}
        // ===== registrar amizade por interação (menção ou reply) =====
try {
  if (jid.endsWith('@g.us')) {
    const ctx = msg.message?.extendedTextMessage?.contextInfo || {};

    // Menções: .mentionedJid pode vir em arrays
    const mencionados = ctx.mentionedJid || [];
    for (const alvo of mencionados) {
      if (alvo && alvo !== senderId) {
        addAmizade(jid, senderId, alvo, 1, 'mention'); // +1 por mencionar
      }
    }

    // Reply: se respondeu a alguém, conta também
    const repliedId = ctx.participant;
    if (repliedId && repliedId !== senderId) {
      addAmizade(jid, senderId, repliedId, 1, 'reply'); // +1 por responder
    }
  }
} catch (e) {
  console.error('erro ao registrar amizade:', e);
} 
       const mutados = carregarArquivo('mutados') || {};
if (mutados[jid] && mutados[jid].includes(senderId)) {
    try {
        await sock.sendMessage(jid, { delete: msg.key });
    } catch (err) {
        console.error('Erro ao apagar mensagem mutada:', err);
    }
    return;
}
       if (!relatorioData[jid]) {
    relatorioData[jid] = { mensagens: [] };
}

relatorioData[jid].mensagens.push({
    autor: senderId,
    texto: text,
    timestamp: Date.now()
});

salvarArquivo('relatorio', relatorioData);

        if (!rankAtivo[jid]) rankAtivo[jid] = {};
if (!rankAtivo[jid][senderId]) rankAtivo[jid][senderId] = 0;
rankAtivo[jid][senderId]++;
salvarRankAtivo();

        // Bloqueio para comandos
if (comando.startsWith('.')) {
    // Bloqueio por Exílio
    if (exilados[senderId]) {
        return sock.sendMessage(jid, {
            text: '⚠️ Você está *EXILADO* e não pode usar comandos do Império.'
        });
    }

    // Bloqueio por Lei Marcial (somente no grupo onde foi ativada)
    if (jid.endsWith('@g.us') && leiMarcialGrupos[jid]) {
        if (!isImperador(senderId) && !coImperadores[senderId]) {
            return sock.sendMessage(jid, {
                text: '⚠️ A *Lei Marcial* está ativa neste grupo. Apenas o Imperador e Co-Imperadores podem usar comandos aqui.'
            });
        }
    }
}
        // ===== SALVAR MENSAGENS PARA RECORDES =====
if (!recordesData[jid]) recordesData[jid] = [];

const autorRecorde = msg.key.participant || msg.key.remoteJid;
const textoRecorde = msg.message.conversation || msg.message.extendedTextMessage?.text || '';

recordesData[jid].push({ autor: autorRecorde, texto: textoRecorde });

// Mantém só as últimas 1000 mensagens para não pesar
if (recordesData[jid].length > 1000) recordesData[jid].shift();

salvarRecordes();

// Mantém só as últimas 1000 mensagens para não pesar
if (recordesData[jid].length > 1000) recordesData[jid].shift();

salvarRecordes();

   // Captura menções @
if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
    let mencionados = msg.message.extendedTextMessage.contextInfo.mentionedJid;
    mencionados.forEach(m => {
        if (!marcacoes[jid]) marcacoes[jid] = {};
        if (!marcacoes[jid][m]) marcacoes[jid][m] = [];
        marcacoes[jid][m].push({
            from: senderId,
            content: text,
            time: new Date().toLocaleString()
        });
    });
    salvarArquivo('marcacoes', marcacoes);
}
        cacheMensagens[msg.key.id] = msg;
        registrarUso(senderId);
        registrarMensagem(jid, senderId, msg);

        // Sistema Ausente (corrigido e estilizado)
if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
    msg.message.extendedTextMessage.contextInfo.mentionedJid.forEach(user => {
        let agora = Date.now();
        if (ausentes[user] && (!ultimoAvisoAusente[user] || agora - ultimoAvisoAusente[user] > 10000)) {
            let infoAusente = ausentes[user];
            sock.sendMessage(jid, {
                text: `⚠️ ${nomeContato(user, jid)} está ausente\n` +
                      `📅 Desde: ${infoAusente.inicio}\n` +
                      `💬 Motivo: ${infoAusente.motivo}`
            });
            ultimoAvisoAusente[user] = agora;
        }
    });
}
      // ===== COMANDO .MENU =====
if (comando === '.menu') {
  const menu = `
🏛️👑 *MENU OFICIAL DO IMPÉRIO* 👑🏛️
──────────────────────────────────

📜 *GERAIS*
• .mngeral - Menu de comandos gerais

🎉 *INTERAÇÃO*
• 🎭 .mnzueira — Menu de zueira e interações

💠 *ECONOMIA*
• 💸 .mneconomia — Menu de moedas & impostos
• 🛒 .loja — Itens para comprar
• ⚒️ .mnprof — Profissões & trabalho

🛡️ *LEVEL & PATENTES*
• 📈 .level — Seu level e XP
• 🏅 Patentes e títulos até o nível 250

🏆 *CONQUISTAS*
• 🏆 .conq — Suas conquistas
• 🔜 .proxconq — Próximas metas

🧩 *FIGURINHAS*
• 🖼️ .s — Criar figurinha
• 🔄 .ds — Figurinhas → imagem

🕒 *AUSÊNCIA*
• ⏳ .ausente — Ficar ausente
• ✅ .voltei — Voltar
• ✅ .voltei @ — Tirar ausência *(ADM)*

🏰 *TERRITÓRIOS*
• 🗺️ .mnterri — Menu de territórios

🤝 *AMIZADES*
• 🧭 .mnamig — Menu de amizade

🐾 *PETS*
• 🐶 .mnpets — Menu de pets

💘 *AMOR & FAMÍLIA*
 • 💍 .mnamor — Menu do amor & família

🗑️ *MODERAÇÃO & VIP*
• 🗑️ .apagada — Mensagem apagada *(VIP)*
• 👁️ .mostrar — Mídia única *(VIP)*

──────────────────────────────────
💎 *VIP:* use *.mnvip* para ver comandos secretos.
⚔️ *Avē Joseph e Saazinha* — *Ordem e Glória para sempre*!
`.trim();

  return sock.sendMessage(jid, { text: menu });
}
   // ===== COMANDO .DD — apaga a mensagem respondida + o próprio comando (ultra rápido) =====
if (comando === '.dd') {
  try {
    if (!jid.endsWith('@g.us')) {
      return sock.sendMessage(jid, { text: '⚠️ Use este comando em grupo.' });
    }

    // Permissão: Imperador, Imperatriz, Co-Imperador, Ditadores
    const pode =
      isImperador(senderId) ||
      (typeof isImperatriz === 'function' && isImperatriz(senderId)) ||
      (typeof isCoImperador === 'function' && isCoImperador(senderId)) ||
      (typeof isDitador === 'function' && isDitador(senderId));
    if (!pode) {
      return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador, Imperatriz, Co-Imperador ou Ditadores podem usar este comando.' });
    }

    // Mensagem alvo (respondida)
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    if (!ctx || !ctx.stanzaId) {
      return sock.sendMessage(jid, { text: '⚠️ Responda a uma mensagem para apagá-la.' });
    }

    // 1) apaga a mensagem respondida
    const delAlvo = sock.sendMessage(jid, {
      delete: {
        id: ctx.stanzaId,
        remoteJid: jid,
        participant: ctx.participant || undefined,
        fromMe: ctx.participant === (sock.user?.id || sock.user?.jid)
      }
    });

    // 2) apaga o próprio comando .dd
    const delCmd = sock.sendMessage(jid, {
      delete: {
        id: msg.key.id,
        remoteJid: jid,
        fromMe: true
      }
    });

    // dispare os dois o mais rápido possível
    await Promise.allSettled([delAlvo, delCmd]);

    // nada de mensagem de confirmação pra ficar "limpo"
  } catch (e) {
    console.error('Erro no .dd:', e);
    // Só avisa se tudo falhar
    try { await sock.sendMessage(jid, { text: '⚠️ Não consegui apagar.' }); } catch {}
  }
}
    // ===== .AUDIT @alvo — auditoria enxuta (sem finados/deathnote/escravos/plus/territórios) =====
if (comando.startsWith('.audit')) {
  try {
    if (!jid.endsWith('@g.us')) {
      return sock.sendMessage(jid, { text: '⚠️ Use este comando em um grupo.' });
    }

    // garanta um alias seguro para a mensagem
    const m = msg || {};

    // ---- coleta alvo (menção > reply > @123 no texto > você) ----
    const ctx  = m.message?.extendedTextMessage?.contextInfo || {};
    let alvo   = ctx.mentionedJid?.[0] || null;

    if (!alvo && ctx.participant && ctx.quotedMessage) {
      alvo = ctx.participant;
    }
    if (!alvo) {
      const rawText = m.message?.conversation
        || m.message?.extendedTextMessage?.text
        || '';
      const mAt = rawText.replace(/^\.audit\s*/i, '').match(/@(\d{5,})/);
      if (mAt) alvo = `${mAt[1]}@s.whatsapp.net`;
    }
    if (!alvo) alvo = senderId;

    // ---- helpers rápidos ----
    const safeNome = (uid) => {
      try { return nomeContato(uid, jid); } catch { return (uid||'').split('@')[0] || '—'; }
    };
    const barra10 = (val, max) => {
      const total = 10;
      const pct10 = Math.max(0, Math.min(total, Math.floor((val / Math.max(1,max)) * total)));
      return '▰'.repeat(pct10) + '▱'.repeat(total - pct10);
    };
    const fmtData = (ts) => new Date(ts).toLocaleString('pt-BR', { hour12:false });

    // ---- carrega bases (usa global se tiver; senão do disco) ----
    const moedas    = (globalThis.moedas    && typeof globalThis.moedas==='object')    ? globalThis.moedas    : (carregarArquivo('moedas') || {});
    const XP        = (globalThis.xp        && typeof globalThis.xp==='object')        ? globalThis.xp        : (carregarArquivo('xp') || {});
    const rankBase  = (globalThis.rankAtivo && typeof globalThis.rankAtivo==='object') ? globalThis.rankAtivo : (carregarArquivo('rankAtivo') || {});
    const conqus    = carregarArquivo('conquistas') || {};
    const mutes     = carregarArquivo('mutes') || {};           // { [jid]: { [uid]: { until, by, reason } } }
    const casamSim  = carregarArquivo('casamentos') || {};      // { [jid]: { [uid]: partner } }

    // ---- Nome & id ----
    const nomeAlvo = safeNome(alvo);

    // ---- moedas ----
    const saldo = Number(moedas[alvo] || 0);

    // ---- xp/level ----
    const xpu = XP[alvo] || { level:1, xp:0 };
    const lvl = Number(xpu.level || 1);
    const xpv = Number(xpu.xp || 0);
    const need = lvl * 50;

    // ---- ranking por mensagens no GRUPO ----
    const chatData = rankBase[jid] || {};
    const msgsAlvo = Number(chatData[alvo] || 0);
    const rankMsgs = Object.entries(chatData)
      .map(([uid, n]) => ({ uid, n:Number(n||0) }))
      .sort((a,b)=> b.n - a.n);
    const posMsgs  = Math.max(0, rankMsgs.findIndex(x => x.uid === alvo)) + (rankMsgs.length ? 1 : 0);
    const totalCom = rankMsgs.length;

    // ---- conquistas ----
    const minhasConqs = Array.isArray(conqus[alvo]) ? conqus[alvo] : [];
    const mostraConqs = minhasConqs.slice(0, 6).map(c => `• ${c}`).join('\n') || '— nenhuma ainda.';
    const maisConqs   = (minhasConqs.length > 6) ? `\n…e mais ${minhasConqs.length - 6}.` : '';

    // ---- mute ----
    const muteInfo = mutes?.[jid]?.[alvo] || null;
    const muteTxt  = muteInfo
      ? `🔇 Mutado até ${fmtData(muteInfo.until)}${muteInfo.reason ? ` — Motivo: ${muteInfo.reason}` : ''}`
      : '🔊 Livre';

    // ---- casamento simples ----
    let casaisTxt = '—';
    try {
      const mapa = casamSim[jid] || {};
      const p = mapa[alvo];
      if (p) casaisTxt = `Com ${safeNome(p)}`;
    } catch {}

    // ---- montar mensagem ----
    const titulo =
`🔎 *AUDITORIA IMPERIAL — FICHA DE CIDADÃO*
━━━━━━━━━━━━━━━━━━━━━━`;
    const ident =
`👤 *Nome:* ${nomeAlvo}
🆔 *ID:* @${(alvo||'').split('@')[0]}`;
    const atividade =
`📨 *Mensagens (neste grupo):* ${msgsAlvo} ${totalCom?`| 🏁 *Rank:* #${posMsgs}/${totalCom}`:''}
${muteTxt}`;
    const prog =
`🆙 *Level:* ${lvl}   |   💠 *XP:* ${xpv}/${need}
${barra10(xpv, need)}`;
    const econ =
`🪙 *Moedas:* ${saldo}`;
    const rel =
`💍 *Casamento:* ${casaisTxt}`;
    const conq =
`🏅 *Conquistas* (${minhasConqs.length})
${mostraConqs}${maisConqs}`;

    const msgFinal =
`${titulo}
${ident}
━━━━━━━━━━━━━━━━━━━━━━
${atividade}
━━━━━━━━━━━━━━━━━━━━━━
${prog}
━━━━━━━━━━━━━━━━━━━━━━
${econ}
━━━━━━━━━━━━━━━━━━━━━━
${rel}
━━━━━━━━━━━━━━━━━━━━━━
${conq}
━━━━━━━━━━━━━━━━━━━━━━`;

    return sock.sendMessage(jid, { text: msgFinal, mentions: [alvo] });

  } catch (e) {
    console.error('Erro no .audit:', e);
    return sock.sendMessage(jid, { text: '⚠️ Falha ao auditar. Verifique se os arquivos existem e tente novamente.' });
  }
}
    // ===== COMANDO .TRONO =====
if (comando === '.trono') {
  try {
    const imperador = '33745594463@s.whatsapp.net';   // Seu número
    const imperatriz = '557598445711@s.whatsapp.net'; // Sua esposa
    const coImperador = '557591676910@s.whatsapp.net'; // Matos

    const mentions = [imperador, imperatriz, coImperador];

    if (senderId === imperador) {
      const msg = `
⚜️👑 *CERIMÔNIA DO TRONO IMPERIAL* 👑⚜️
━━━━━━━━━━━━━━━━━━━━━━
👑 *Imperador Supremo*:  
   @${imperador.split('@')[0]}  

👸 *Imperatriz*:  
   @${imperatriz.split('@')[0]}  

⚔️ *Co-Imperador*:  
   @${coImperador.split('@')[0]}  
━━━━━━━━━━━━━━━━━━━━━━
📜 *Que todos se curvem perante o Trono do Império.*  
🔥 Glória, Ordem e Poder absoluto!
      `.trim();

      return sock.sendMessage(jid, { text: msg, mentions });
    } else {
      const nome = nomeContato(senderId, jid);
      const msg = `
🚨 *USURPAÇÃO IMPERIAL DETECTADA!* 🚨

${nome} ousou tentar se sentar no trono sagrado!  
👑 Apenas o Imperador Supremo tem esse direito.  

⚔️ A sentença será decidida no Coliseu...  
      `.trim();

      return sock.sendMessage(jid, { text: msg, mentions: [senderId] });
    }
  } catch (e) {
    console.error('Erro no .trono:', e);
    return sock.sendMessage(jid, { text: '⚠️ Não consegui consultar o trono agora.' });
  }
}
   // ===== .TOALL — 1 ÚNICA MENSAGEM =====
if (comando.startsWith('.toall')) {
  // só em grupo
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Use este comando em um *grupo*.' });
  }

  // permissão: Imperador, Co-Imperador ou ADM
  const isAdmin = await ehAdminDoGrupo(sock, jid, senderId);
  if (!ehImperadorOuCo(senderId) && !isAdmin) {
    return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador, Co-Imperador ou ADMs podem usar *.toall*.' });
  }

  // pega texto (prioriza reply, depois o que vem após o comando)
  const raw = (msg.message?.extendedTextMessage?.text || msg.message?.conversation || '').trim();
  const afterCmd = raw.replace(/^\.toall\s*/i, '').trim();
  const replyTxt = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
                   ? (msg.message.extendedTextMessage.contextInfo.quotedMessage?.conversation
                      || msg.message.extendedTextMessage.contextInfo.quotedMessage?.extendedTextMessage?.text
                      || '').trim()
                   : '';
  const corpo = replyTxt || afterCmd || '📣 Atenção, todos!';

  // carrega participantes do grupo
  let participantes = [];
  try {
    const meta = await sock.groupMetadata(jid);
    participantes = (meta?.participants || []).map(p => p.id || p.jid || p);
  } catch (e) {
    console.error('toall groupMetadata error:', e);
    return sock.sendMessage(jid, { text: '❌ Não consegui ler os participantes do grupo.' });
  }

  const todos = [...new Set(participantes.filter(Boolean))];
  if (!todos.length) {
    return sock.sendMessage(jid, { text: '⚠️ Não encontrei participantes para mencionar.' });
  }

  const nomeAutor = (() => { try { return nomeContato(senderId, jid); } catch { return senderId.split('@')[0]; } })();

  // monta UMA mensagem com todas as menções
  const tags = todos.map(u => '@' + (u.split('@')[0])).join(' ');
  const texto =
`📣 *Comunicado de ${ehImperadorOuCo(senderId) ? 'Autoridade' : 'Admin'}*
👤 ${nomeAutor}

${corpo}

${tags}`;

  // envia uma única mensagem
  return sock.sendMessage(jid, { text: texto, mentions: todos }, { quoted: msg })
    .catch(e => {
      console.error('toall single send error:', e);
      sock.sendMessage(jid, { text: '⚠️ Não consegui marcar todos em uma única mensagem (muito grande?).' });
    });
}
  // ===== .RANKXP (versão deluxe, bonita) =====
if (comando === '.rankxp') {
  try {
    const isGrupo = jid.endsWith('@g.us');

    // usa o global se existir, senão carrega do disco
    const XP = (globalThis.xp && typeof globalThis.xp === 'object')
      ? globalThis.xp
      : (carregarArquivo('xp') || {});

    const score = (u) =>
      (u && typeof u.level === 'number' && typeof u.xp === 'number')
        ? (u.level * 50 + u.xp) : 0;

    const getNome = (uid) => {
      try { return nomeContato(uid, jid); } catch { return uid.split('@')[0]; }
    };

    const cut = (s, n = 22) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

    const medalha = (pos) =>
      pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : `#${pos}`;

    const barraXP = (lvl, xp) => {
      const need = Math.max(1, lvl * 50);
      const totalBlocos = 12;
      const preenchidos = Math.max(0, Math.min(totalBlocos, Math.floor((xp / need) * totalBlocos)));
      return '▰'.repeat(preenchidos) + '▱'.repeat(totalBlocos - preenchidos);
    };

    // base global
    let base = Object.entries(XP)
      .filter(([, d]) => d && typeof d.level === 'number' && typeof d.xp === 'number')
      .map(([uid, d]) => ({ uid, level: d.level, xp: d.xp, _s: score(d) }));

    if (!base.length) {
      const d = XP[senderId] || { level: 1, xp: 0 };
      base = [{ uid: senderId, level: d.level, xp: d.xp, _s: score(d) }];
    }

    // recorte por grupo (quando possível)
    let participantes = [];
    if (isGrupo) {
      try {
        const meta = await sock.groupMetadata(jid);
        participantes = (meta?.participants || []).map(p => p.id || p.jid || p);
      } catch { /* segue global */ }
    }

    let candidatos = base;
    if (isGrupo && participantes.length) {
      const setP = new Set(participantes);
      const filtrados = base.filter(x => setP.has(x.uid));
      candidatos = filtrados.length ? filtrados : base;
    }

    candidatos.sort((a, b) => b._s - a._s);
    const totalConsiderados = candidatos.length;

    const top = candidatos.slice(0, 10);
    const idxEu = candidatos.findIndex(x => x.uid === senderId);
    const posEu = idxEu >= 0 ? (idxEu + 1) : null;

    const linhas = top.map((p, i) => {
      const pos = i + 1;
      const isMe = (p.uid === senderId);
      const nome = cut(getNome(p.uid));
      const coroas = pos === 1 ? ' 👑' : '';
      const euTag = isMe ? ' 〈você〉' : '';
      const need = p.level * 50;

      return `${medalha(pos)} ${nome}${coroas}${euTag}
   🆙 Nível ${p.level}  •  XP ${p.xp}/${need}
   ${barraXP(p.level, p.xp)}`;
    }).join('\n\n');

    const titulo = isGrupo ? '🏆 *RANK XP — GRUPO*' : '🌍 *RANK XP — GLOBAL*';
    const subinfo = `Participantes considerados: ${totalConsiderados}${posEu ? `  •  Sua posição: #${posEu}` : ''}`;
    const quando = new Date().toLocaleString('pt-BR', { hour12: false });

    const msg =
`${titulo}
────────────────────────
${linhas}
────────────────────────
${subinfo}
⏱️ ${quando}
ℹ️ Fórmula: level×50 + xp.`;

    return sock.sendMessage(jid, { text: msg });

  } catch (e) {
    console.error('Erro no .rankxp:', e);
    return sock.sendMessage(jid, { text: '⚠️ Não foi possível gerar o ranking agora.' });
  }
}
   // ===== SUBMENU .MNGERAL =====
if (comando === '.mngeral') {
  const menu = `
📜 *COMANDOS GERAIS* 📜
━━━━━━━━━━━━━━━━━━━━━━
• 🔖 .marcacao — Últimas marcações
• 🏰 .grupo — Info do grupo
• 📊 .rankativo — Ranking + níveis
• 🗂️ .relatorio — Relatório do grupo
• 🪪 .perfil — Seu perfil
• 📜 .leis — Leis do Império
• 🌤️ .clima <cidade> — Clima atual
• 🤖 .bot — Status do bot
• 🪪 .dono — Dono do bot
• 🏛️ .gov — Governo do grupo
• 🆘 .help — Explicações
━━━━━━━━━━━━━━━━━━━━━━
`.trim();

  return sock.sendMessage(jid, { text: menu });
}
   // ===== COMANDO .MUTE =====
if (comando.startsWith('.mute')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  // descobre se quem usou é admin/superadmin
  const meta = await sock.groupMetadata(jid).catch(() => null);
  const isAdm = !!meta?.participants?.find(p => p.id === senderId)?.admin;

  if (!podePunir(senderId, isAdm)) {
    return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador, Co-Imperador ou administradores podem mutar membros.' });
  }

  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const mencionados = ctx.mentionedJid || [];
  if (mencionados.length === 0) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.mute @alvo <tempo> | <motivo opcional>*\nEx.: *.mute @fulano 30m | flood*' });
  }

  const alvo = mencionados[0];

  // extrai "<tempo> | <motivo>" do texto (ignorando a @)
  let resto = (text || '').replace(/^\.mute\s*/i, '').trim();
  // remove o @alvo do começo (se estiver)
  resto = resto.replace(/@\S+/, '').trim();

  let dur = parseDur('30m'); // padrão 30 min
  let motivo = '';

  if (resto.includes('|')) {
    const [tempoParte, motivoParte] = resto.split('|');
    dur = parseDur((tempoParte || '').trim(), 30);
    motivo = (motivoParte || '').trim();
  } else if (resto) {
    // se só veio tempo
    dur = parseDur(resto, 30);
  }

  const ate = Date.now() + dur;
  if (!mutes[jid]) mutes[jid] = {};
  mutes[jid][alvo] = { until: ate, by: senderId, reason: motivo || '—' };
  salvarMutes();

  const nomeAlvo = nomeContato(alvo, jid);
  const nomePunidor = nomeContato(senderId, jid);

  return sock.sendMessage(jid, {
    text:
`🔇 *MUTE APLICADO*
👤 Alvo: ${nomeAlvo}
🛡️ Por: ${nomePunidor}
⏳ Até: ${new Date(ate).toLocaleString('pt-BR', { hour12: false })}
📝 Motivo: ${motivo || '—'}`,
    mentions: [alvo, senderId]
  });
}

// ===== COMANDO .DESMUTE =====
if (comando.startsWith('.desmute')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  // descobre se quem usou é admin/superadmin
  const meta = await sock.groupMetadata(jid).catch(() => null);
  const isAdm = !!meta?.participants?.find(p => p.id === senderId)?.admin;

  if (!podePunir(senderId, isAdm)) {
    return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador, Co-Imperador ou administradores podem desmutar membros.' });
  }

  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const mencionados = ctx.mentionedJid || [];
  if (mencionados.length === 0) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.desmute @alvo*' });
  }

  const alvo = mencionados[0];

  if (mutes[jid] && mutes[jid][alvo]) {
    delete mutes[jid][alvo];
    salvarMutes();

    const nomeAlvo = nomeContato(alvo, jid);
    return sock.sendMessage(jid, { text: `🔊 ${nomeAlvo} foi desmutado.`, mentions: [alvo] });
  } else {
    return sock.sendMessage(jid, { text: 'ℹ️ Esse usuário não está mutado.' });
  }
}
   // ===== MENU DE ADMINISTRAÇÃO =====
if (comando === '.mnadm') {
    if (!isImperador(senderId) && !(typeof isCoImperador === 'function' && isCoImperador(senderId)) && !isAdmin) {
        return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador Supremo, Co-Imperadores e Administradores podem acessar este menu.' });
    }

    const resposta = `
🛡️ *MENU ADMINISTRATIVO DO IMPÉRIO* 🛡️
────────────────────────
👑 Comandos disponíveis para:
*Imperador Supremo*, *Co-Imperadores* e *Administradores*.

📌 *Gerenciamento de Grupo*
• .ban @alvo — Expulsa um membro
• .mute - Apaga qualquer mensagem que a pessoa envia
• .desmute — Deixa de apagar mensagem da pessoa
• .lock — Bloqueia o grupo (somente ADM envia)
• .unlock — Desbloqueia o grupo (todos enviam)

💰 *Economia do Império*
• .mintar @alvo <quantia> — Adiciona moedas imperiais
• .rmcoin @alvo <quantia> — Remove moedas imperiais

💍 *Relacionamentos Perpétuos*
• .casarperp @alvo1 @alvo2 — Casamento perpétuo
• .divorcioperp — Divórcio perpétuo (somente Imperador e Co-Imperador)

⚖️ *Sistema de Leis*
• .addlei <texto> — Adiciona decreto imperial
• .rmlei <ROMANO> — Revoga decreto
• .leisimp — Lista todos decretos

────────────────────────
⚔️ *Use esses comandos com sabedoria, para manter a ordem e a glória do Império!*
    `.trim();

    return sock.sendMessage(jid, { text: resposta });
}
   // ===== BLOQUEAR MENSAGENS (.lock) =====
if (comando === '.lock') {
    if (!isImperador(senderId) && !(typeof isCoImperador === 'function' && isCoImperador(senderId)) && !isAdmin) {
        return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador Supremo, Co-Imperadores e Administradores podem bloquear o grupo.' });
    }

    await sock.groupSettingUpdate(jid, 'announcement'); // só admins podem enviar
    return sock.sendMessage(jid, { text: '🔒 O grupo foi *bloqueado*. Apenas administradores podem enviar mensagens.' });
}

// ===== DESBLOQUEAR MENSAGENS (.unlock) =====
if (comando === '.unlock') {
    if (!isImperador(senderId) && !(typeof isCoImperador === 'function' && isCoImperador(senderId)) && !isAdmin) {
        return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador Supremo, Co-Imperadores e Administradores podem desbloquear o grupo.' });
    }

    await sock.groupSettingUpdate(jid, 'not_announcement'); // todos podem enviar
    return sock.sendMessage(jid, { text: '🔓 O grupo foi *desbloqueado*. Todos podem enviar mensagens novamente.' });
}
   // ===== COMANDO .SEXO =====
if (comando.startsWith('.sexo')) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const mencionados = ctx.mentionedJid || [];

  if (mencionados.length < 2) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.sexo @pessoa1 @pessoa2*' });
  }

  const a = mencionados[0];
  const b = mencionados[1];

  const nomeA = nomeContato(a, jid);
  const nomeB = nomeContato(b, jid);

  const texto = `🔥 ${nomeA} e ${nomeB} transaram e fuderam gostoso! 🔥`;
  return sock.sendMessage(jid, { text: texto, mentions: [a, b] });
}
  // ===== .RMCOIN — remover moedas =====
// uso:
//   .rmcoin 150                (tira 150 de você mesmo)
//   .rmcoin @alvo 200          (tira 200 do @alvo)
if (comando.startsWith('.rmcoin')) {
  // permissões: Imperador Supremo / Co-Imperador / DONO_JID (se quiser)
  const pode =
    isImperador(senderId) ||
    (typeof isCoImperador === 'function' && isCoImperador(senderId)) ||
    senderId === DONO_JID; // opcional: mantenha se já usa DONO_JID

  if (!pode) {
    return sock.sendMessage(jid, { text: '🚫 Somente a Coroa pode remover moedas.' });
  }

  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const mencionados = ctx.mentionedJid || [];
  const alvo = mencionados[0] || senderId;

  // pega o número em qualquer lugar depois do comando
  const resto = (text || '').replace(/^\.rmcoin\s*/i, '').trim();
  const mQtd = resto.match(/-?\d+/);
  if (!mQtd) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.rmcoin <quantia>* ou *.rmcoin @alvo <quantia>*' });
  }

  let quantia = parseInt(mQtd[0], 10);
  if (!Number.isFinite(quantia) || quantia <= 0) {
    return sock.sendMessage(jid, { text: '⚠️ Informe uma quantia positiva.' });
  }

  const saldoAtual = moedas[alvo] || 0;
  const novoSaldo = Math.max(0, saldoAtual - quantia);
  moedas[alvo] = novoSaldo;
  salvarArquivo('moedas', moedas);

  const nomeAlvo = nomeContato(alvo, jid) || alvo;
  const nomeAutor = nomeContato(senderId, jid) || senderId;

  const msgOk = `
🏛️ *Débito Imperial*
${quantia} 🪙 removidos de *${nomeAlvo}*.
Saldo atual: *${novoSaldo}* 🪙
🖋️ Ordem de: ${nomeAutor}
`.trim();

  return sock.sendMessage(jid, { text: msgOk, mentions: [alvo, senderId] });
}
  // ===== .MINTAR (cunhar moedas) =====
if (comando.startsWith('.mintar')) {
  // Só você (Imperador) — ajuste se quiser permitir co-imperadores
  if (!isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador Supremo pode cunhar moedas.' });
  }

  // pega menção (se houver) ou aplica em si mesmo
  const ctx  = msg.message?.extendedTextMessage?.contextInfo || {};
  const menc = ctx.mentionedJid || [];
  const alvo = menc.length ? menc[0] : senderId;

  // pega o primeiro número inteiro da mensagem
  const match = (text || '').match(/-?\d+/);
  const valor = match ? parseInt(match[0], 10) : NaN;

  if (!Number.isFinite(valor) || valor === 0) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.mintar [@alguém] <valor>*\nEx.: *.mintar 500* ou *.mintar @fulano 1000*' });
  }

  // >>> usa o MESMO objeto global que .saldo usa <<<
  if (!moedas[alvo]) moedas[alvo] = 0;
  moedas[alvo] += valor;

  // persiste em disco
  salvarArquivo('moedas', moedas);

  const nomeAlvo = nomeContato(alvo, jid);
  const nomeImperador = nomeContato(senderId, jid);

  const sinal = valor > 0 ? 'creditadas' : 'debitadas';
  const absVal = Math.abs(valor);

  return sock.sendMessage(jid, {
    text: `👑 *Cunhagem Imperial*\n${absVal} 🪙 ${sinal} para ${nomeAlvo} por ordem de ${nomeImperador}.`,
    mentions: [alvo, senderId]
  });
}
   // ===== .divorcioperp (1 ou 2 alvos: @, reply ou número) =====
if (comando.startsWith('.divorcioperp')) {
  try {
    if (!isPerpAdmin(senderId)) {
      return sock.sendMessage(jid, { text: '🚫 Apenas a Coroa pode dissolver casamento perpétuo.' });
    }

    // ------- resolve alvos a partir de menção/reply/número -------
    const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
    const mencionados = ctx.mentionedJid || [];

    // helper: extrai número do texto depois do comando
    const textoBruto =
      msg.message?.conversation ||
      msg.message?.extendedTextMessage?.text || '';
    const resto = textoBruto.replace(/^\s*\.divorcioperp\s*/i, '').trim();

    const possiveisNumeros = (resto.match(/\d{5,}/g) || [])
      .map(n => `${n}@s.whatsapp.net`);

    // reply
    if (ctx.participant && ctx.quotedMessage) {
      mencionados.push(ctx.participant);
    }

    // junta tudo e normaliza
    let alvos = [...mencionados, ...possiveisNumeros]
      .filter(Boolean)
      .map(x => x.endsWith('@s.whatsapp.net') ? x : `${x.replace(/[^\d]/g, '')}@s.whatsapp.net`);

    // remove duplicados
    alvos = [...new Set(alvos)];

    // carrega mapas existentes
    casamentos[jid] = casamentos[jid] || {};
    const mapa = casamentos[jid];
    const pmap = getPerpMap(jid); // flags perpétuos por id

    // função que verifica e dissolve X <-> Y se for perpétuo
    const dissolver = (x, y) => {
      if (!x || !y) return { ok:false, msg:'ℹ️ Não encontrei o par deste usuário.' };
      if (!mapa[x] || mapa[x] !== y) return { ok:false, msg:'ℹ️ Estas pessoas não estão casadas entre si.' };
      if (!pmap[x] && !pmap[y]) return { ok:false, msg:'ℹ️ Este casamento não é perpétuo. Use o divórcio normal.' };

      delete mapa[x]; delete mapa[y];
      delete pmap[x]; delete pmap[y];
      salvarArquivo('casamentos', casamentos);
      salvarPerpetuos();

      const nomeX = nomeContato(x, jid);
      const nomeY = nomeContato(y, jid);
      const texto = `
💔✨ *DECRETO DE DISSOLUÇÃO PERPÉTUA* ✨💔
━━━━━━━━━━━━━━━━━━━━
📜 Por ordem da *Coroa Imperial*, fica dissolvido o laço perpétuo entre:
• @${x.split('@')[0]} (${nomeX})
• @${y.split('@')[0]} (${nomeY})
━━━━━━━━━━━━━━━━━━━━
⚖️ Registros do Império atualizados.
`.trim();
      return { ok:true, texto, mentions:[x,y] };
    };

    let res;

    if (alvos.length >= 2) {
      // se vierem 2, tenta dissolver exatamente esses dois
      const x = alvos[0], y = alvos[1];
      res = dissolver(x, y);
      if (!res.ok) return sock.sendMessage(jid, { text: res.msg });
      return sock.sendMessage(jid, { text: res.texto, mentions: res.mentions });
    }

    if (alvos.length === 1) {
      // com 1 alvo: acha o par no mapa e dissolve
      const x = alvos[0];
      const y = mapa[x]; // seu JSON guarda bidirecional
      if (!y) return sock.sendMessage(jid, { text: 'ℹ️ Esta pessoa não está casada.' });

      res = dissolver(x, y);
      if (!res.ok) return sock.sendMessage(jid, { text: res.msg });
      return sock.sendMessage(jid, { text: res.texto, mentions: res.mentions });
    }

    // nenhum alvo resolvido
    return sock.sendMessage(jid, {
      text: '⚠️ Use: *.divorcioperp @pessoa* — também funciona respondendo a msg ou informando o número (ex.: *.divorcioperp 55759xxxxxxx*).'
    });

  } catch (e) {
    console.error('Erro no .divorcioperp:', e);
    return sock.sendMessage(jid, { text: '❌ Ocorreu um erro no divórcio perpétuo.' });
  }
}
  // ===== CASAMENTO PERPÉTUO =====
// Uso: .casarperp @pessoa1 @pessoa2
if (comando.startsWith('.casarperp')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  // --- Autorização: Imperador, Co-Imperador ou whitelista fixa (se quiser tirar, pode) ---
  const PERP_EMPERORS = {
    '33745594463@s.whatsapp.net': true,   // +33 7 45 59 44 63  (você)
    '557591676910@s.whatsapp.net': true,  // +55 75 9167-6910   (seu amigo)
  };
  const pode = (typeof isImperador === 'function' && isImperador(senderId))
            || (typeof isCoImperador === 'function' && isCoImperador(senderId))
            || !!PERP_EMPERORS[senderId];

  if (!pode) {
    return sock.sendMessage(jid, { text: '🚫 Apenas a Coroa pode decretar casamento perpétuo.' });
  }

  // --- Captura das menções (exatamente como no .send) ---
  const ctx  = msg.message?.extendedTextMessage?.contextInfo || {};
  const menc = ctx.mentionedJid || [];
  if (menc.length < 2) {
    return sock.sendMessage(jid, { text: '💍 Use: *.casarperp @alvo1 @alvo2*' });
  }

  const a = menc[0];
  const b = menc[1];
  if (!a || !b || a === b) {
    return sock.sendMessage(jid, { text: '❌ Marque duas pessoas diferentes.' });
  }

  // --- Preparar storages ---
  casamentos[jid] ||= {};
  const mapa = casamentos[jid];

  const pmap = getPerpMap(jid); // deve retornar objeto por grupo
  // Se sua implementação usa salvarArquivo('perpetuos', ...):
  // function getPerpMap(jid){ perpetuos[jid] ||= {}; return perpetuos[jid]; }

  // --- Se já são casados entre si, só "promove" a perpétuo ---
  const jaCasadosEntreSi = (mapa[a] === b && mapa[b] === a);

  // --- Se estão casados com outras pessoas, desfaz esses vínculos antes ---
  const desfazer = (x) => {
    const par = mapa[x];
    if (par && par !== (x === a ? b : a)) {
      delete mapa[par];
      delete mapa[x];
    }
  };
  if (!jaCasadosEntreSi) {
    desfazer(a);
    desfazer(b);
  }

  // --- Casa e marca como perpétuo ---
  mapa[a] = b;
  mapa[b] = a;
  pmap[a] = true;
  pmap[b] = true;

  salvarCasamentos();
  salvarPerpetuos(); // garanta que essa função salva o JSON de “perpétuos”

  const nomeA = nomeContato(a, jid);
  const nomeB = nomeContato(b, jid);

  // Mensagem cerimonial
  const texto = `
⚜️👑 *DECRETO NUPCIAL IMPERIAL* 👑⚜️
━━━━━━━━━━━━━━━━━━━━━━
Por ordem da Coroa:
*${nomeA}* e *${nomeB}* estão unidos em *CASAMENTO PERPÉTUO*.

💍 Vínculo sagrado e indissolúvel pelos mortais:
• Não pode ser desfeito por *.divorcio*.
• Apenas a Coroa pode dissolver via *.divorcioperp*.

Que a glória do Império testemunhe esta união eterna!
`.trim();

  return sock.sendMessage(jid, { text: texto, mentions: [a, b] });
}
  // ===== .casarperp @pessoa =====
if (comando.startsWith('.casarperp')) {
  if (!isPerpAdmin(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Apenas a Coroa (Imperador Supremo ou administrador designado) pode realizar casamento perpétuo.' });
  }

  const ctx  = msg.message?.extendedTextMessage?.contextInfo || {};
  const menc = ctx.mentionedJid || [];
  if (menc.length < 1) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.casarperp @pessoa*' });
  }

  const a = senderId;
  const b = menc[0];
  if (a === b) {
    return sock.sendMessage(jid, { text: '🤨 Você não pode casar perpétuamente consigo mesmo.' });
  }

  casamentos[jid] = casamentos[jid] || {};
  const mapa = casamentos[jid];
  const pmap = getPerpMap(jid);

  // já casados com terceiros?
  if ((mapa[a] && mapa[a] !== b) || (mapa[b] && mapa[b] !== a)) {
    return sock.sendMessage(jid, { text: '⚠️ Uma das partes já está casada. Dissolva antes.' });
  }

  // faz o vínculo (bidirecional)
  mapa[a] = b;
  mapa[b] = a;
  // marca perpétuo
  pmap[a] = true;
  pmap[b] = true;

  salvarArquivo('casamentos', casamentos);
  salvarPerpetuos();

  const nomeA = nomeContato(a, jid);
  const nomeB = nomeContato(b, jid);
  const anuncio = `
💍👑 *CASAMENTO PERPÉTUO PROCLAMADO* 👑💍

Por ordem da *Coroa Imperial*, ficam unidos sob pacto *irrevogável*:

• ${nomeA}
• ${nomeB}

📜 Natureza do vínculo: *Perpétuo*
⚖️ Divórcio: apenas via *.divorcioperp* pela Coroa.
`.trim();

  return sock.sendMessage(jid, { text: anuncio, mentions:[a,b] });
}
  // ===== .VERLEIS <território> =====
if (comando.startsWith('.verleis')) {
  const resto = texto.replace(/^\.verleis\s*/i, '').trim();
  if (!resto) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.verleis <território>*' });
  }

  const map  = getGrupoMap(jid);
  const slug = tSlug(resto);
  const terr = map[slug];

  if (!terr) {
    return sock.sendMessage(jid, { text: '❌ Território não encontrado.' });
  }

  const leis = Array.isArray(terr.leis) && terr.leis.length > 0
    ? terr.leis.map((l, i) => `${i+1}. ${l}`).join('\n')
    : '— Nenhuma lei definida';

  const msg = `
📚 *LEIS EM ${terr.nome}*
────────────────
🏛️ Governo: ${terr.governo || '— (não definido)'}
📊 Popularidade: ${typeof terr.popularidade === 'number' ? terr.popularidade + '%' : '—'}
💰 Renda: ${terr.renda}/ciclo

📜 *Leis vigentes:*
${leis}
`.trim();

  return sock.sendMessage(jid, { text: msg });
}
   // ===== .REVOGARLEI <território> | <lei|#n> =====
if (comando.startsWith('.revogarle')) {
  // Ex.: .revogarle Roma | Proibido spam
  //      .revogarle Roma | #2
  const resto = texto.replace(/^\.revogarle\s*/i, '').trim();
  if (!resto) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.revogarle <território> | <lei|#n>*\nEx.: *.revogarle Roma | Proibido spam* ou *.revogarle Roma | #2*' });
  }

  let terrNome = '', alvo = '';
  if (resto.includes('|')) {
    const [a, b] = resto.split('|');
    terrNome = (a || '').trim();
    alvo     = (b || '').trim();
  } else {
    // fallback (primeira palavra = território, resto = alvo)
    const partes = resto.split(/\s+/);
    terrNome = partes.shift();
    alvo     = partes.join(' ').trim();
  }

  if (!terrNome || !alvo) {
    return sock.sendMessage(jid, { text: '⚠️ Informe território e a lei (ou #n) para revogar.' });
  }

  const map  = getGrupoMap(jid);
  const slug = tSlug(terrNome);
  const terr = map[slug];

  if (!terr) return sock.sendMessage(jid, { text: '❌ Território não encontrado.' });
  if (!Array.isArray(terr.leis) || terr.leis.length === 0) {
    return sock.sendMessage(jid, { text: `ℹ️ *${terr.nome}* não possui leis cadastradas.` });
  }

  // Permissões: dono do território ou Imperador
  if (terr.dono !== senderId && !isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Apenas o dono do território ou o Imperador podem revogar leis aqui.' });
  }

  const norm = s => s.normalize('NFKC').trim().toLowerCase();
  let idx = -1;

  // Suporte a "#n"
  const m = alvo.match(/^#?(\d+)$/);
  if (m) {
    const pos = parseInt(m[1], 10);
    if (!isNaN(pos) && pos >= 1 && pos <= terr.leis.length) {
      idx = pos - 1;
    }
  }

  // Se não foi por índice, tenta por texto (case-insensitive)
  if (idx < 0) {
    const alvoNorm = norm(alvo);
    idx = terr.leis.findIndex(l => norm(l) === alvoNorm);
  }

  if (idx < 0) {
    return sock.sendMessage(jid, { text: '❌ Lei não encontrada. Use *.vergov <território>* para ver a lista (com #n).' });
  }

  const removida = terr.leis.splice(idx, 1)[0];
  salvarTerritorios();

  const autor = getNome(senderId, jid);
  const resposta = `
🗑️ *LEI REVOGADA EM ${terr.nome}*
────────────────
🖋️ Ação por: ${autor}
❌ Lei removida:
• ${removida}

Use *.vergov ${terr.nome}* para conferir as leis restantes.
`.trim();

  return sock.sendMessage(jid, { text: resposta });
}
   // ===== .APROVARELEI <território> | <lei> =====
if (comando.startsWith('.aprovarelei')) {
  // Ex.: .aprovarelei Roma | Proibido spam e corrente
  const resto = texto.replace(/^\.aprovarelei\s*/i, '').trim();
  if (!resto) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.aprovarelei <território> | <lei>*\nEx.: *.aprovarelei Roma | Proibido spam*' });
  }

  // Preferência pelo separador "|"
  let terrNome = '', leiTxt = '';
  if (resto.includes('|')) {
    const [a, b] = resto.split('|');
    terrNome = (a || '').trim();
    leiTxt   = (b || '').trim();
  } else {
    // fallback: primeira palavra = território, resto = lei
    const partes = resto.split(/\s+/);
    terrNome = partes.shift();
    leiTxt   = partes.join(' ').trim();
  }

  if (!terrNome || !leiTxt) {
    return sock.sendMessage(jid, { text: '⚠️ Informe território e texto da lei. Ex.: *.aprovarelei Roma | Proibido spam*' });
  }

  // validações simples de tamanho
  if (leiTxt.length > 120) {
    return sock.sendMessage(jid, { text: '⚠️ A lei é muito longa. Tente resumir (máx. ~120 caracteres).' });
  }

  const map  = getGrupoMap(jid);
  const slug = tSlug(terrNome);
  const terr = map[slug];

  if (!terr) {
    return sock.sendMessage(jid, { text: '❌ Território não encontrado.' });
  }

  // Permissões: dono do território ou Imperador
  if (terr.dono !== senderId && !isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Apenas o dono do território ou o Imperador podem aprovar leis aqui.' });
  }

  if (!Array.isArray(terr.leis)) terr.leis = [];

  // Evitar duplicata (case-insensitive, ignora espaços extras)
  const norm = s => s.normalize('NFKC').trim().toLowerCase();
  const jaExiste = terr.leis.some(l => norm(l) === norm(leiTxt));

  if (jaExiste) {
    return sock.sendMessage(jid, { text: `ℹ️ A lei já existe em *${terr.nome}*.` });
  }

  terr.leis.push(leiTxt);
  salvarTerritorios();

  const autor = getNome(senderId, jid);
  const resposta = `
📜 *LEI APROVADA EM ${terr.nome}*
────────────────
🖋️ Autor: ${autor}
🏛️ Governo: ${terr.governo || '— (não definido)'}
📊 Popularidade: ${typeof terr.popularidade === 'number' ? terr.popularidade + '%' : '—'}
💰 Renda: ${terr.renda}/ciclo

✅ Lei incluída:
• ${leiTxt}

Use *.vergov ${terr.nome}* para ver o governo e leis atuais.
`.trim();

  return sock.sendMessage(jid, { text: resposta });
}
    // ===== .RESETMOEDAS =====
if (comando === '.resetmoedas') {
  if (!isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode usar este comando.' });
  }

  try {
    // Zera o objeto em memória (sem depender de let/const)
    for (const k of Object.keys(moedas || {})) delete moedas[k];

    // Persiste no mesmo arquivo usado pelo .saldo
    salvarArquivo('moedas', moedas);

    return sock.sendMessage(jid, { text: '💸 *RESET GERAL DE MOEDAS*\nTodas as moedas imperiais foram zeradas.' });
  } catch (e) {
    console.error('resetmoedas error:', e);
    return sock.sendMessage(jid, { text: '❌ Erro ao resetar as moedas.' });
  }
}
    // ===== .VERGOV <territorio> (versão estilizada) =====
if (comando.startsWith('.vergov')) {
  const nome = texto.replace(/^\.vergov\s*/i, '').trim();
  if (!nome) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.vergov <território>*' });
  }

  const map  = getGrupoMap(jid);
  const slug = tSlug(nome);
  const terr = map[slug];

  if (!terr) {
    return sock.sendMessage(jid, { text: '❌ Território não encontrado.' });
  }

  // aceita tanto .gov quanto .governo pra compatibilidade
  const govRaw = terr.governo ?? terr.gov ?? '';
  const governo = String(govRaw).trim() || '— (não definido)';

  const donoNome = getNome(terr.dono, jid);
  const poder    = (terr.defesa || 0) + (terr.guarnicao || 0);
  const renda    = terr.renda || 0;
  const pronto   = tempoTributoRestante(terr); // vem do helper que você já colocou

  const quadro =
`🏛️ *ESTATUTO DA PROVÍNCIA*
━━━━━━━━━━━━━━━━━━━━━━
📍 *Território:* ${terr.nome}
👤 *Dono:* ${donoNome}

🏛️ *Forma de Governo:*
> ${governo}

📊 *Status*
• 🛡️ Defesa total: *${poder}*
• 💰 Renda por ciclo: *${renda}*
• ⏳ Próxima coleta: *${pronto}*

ℹ️ Para definir/alterar: 
*.defgov ${terr.nome} | Seu Governo*`;

  return sock.sendMessage(jid, { text: quadro, mentions: [terr.dono] });
}
    // ===== .DEFGOV <territorio> <governo LIVRE> (versão estilizada) =====
if (comando.startsWith('.defgov')) {
  const resto = texto.replace(/^\.defgov\s*/i, '').trim();
  if (!resto) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.defgov <território> <governo>*\nEx.: *.defgov Roma JOSEPH ISMO*' });
  }

  const partes = resto.split(/\s+/);
  const terrNome = partes.shift();
  const governoLivre = partes.join(' ').trim();

  if (!terrNome || !governoLivre) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.defgov <território> <governo>*' });
  }

  const map  = getGrupoMap(jid);
  const slug = tSlug(terrNome);
  const terr = map[slug];

  if (!terr) {
    return sock.sendMessage(jid, { text: '❌ Território não encontrado.' });
  }

  if (terr.dono !== senderId && !isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Você não é o dono deste território.' });
  }

  terr.governo = governoLivre;
  salvarTerritorios();

  const decreto =
`📜 *DECRETO IMPERIAL*
━━━━━━━━━━━━━━━━━━━━━━
🏛️ Território: *${terr.nome}*
👤 Proprietário: ${getNome(terr.dono, jid)}

🏛️ *Forma de Governo definida:*
> ${governoLivre}

📅 Data: ${new Date().toLocaleDateString('pt-BR')}

⚔️ Que todos neste território sigam este regime sob pena das forças imperiais!`;

  return sock.sendMessage(jid, { text: decreto, mentions: [terr.dono] });
}
    // ===== .RESETERRI =====
if (comando === '.reseterri') {
  if (!isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador pode usar este comando.' });
  }

  const map = getGrupoMap(jid);

  if (Object.keys(map).length === 0) {
    return sock.sendMessage(jid, { text: '🏰 Nenhum território para resetar.' });
  }

  // Limpa todos os territórios
  for (const key of Object.keys(map)) {
    delete map[key];
  }
  salvarTerritorios();

  return sock.sendMessage(jid, { text: '♻️ Todos os territórios foram resetados pelo Imperador!' });
}
    // ===== SUBMENU .MNTRRI (Territórios) =====
if (comando === '.mnterri') {
  const menu = `
🏰 *MENU DE TERRITÓRIOS DO IMPÉRIO*
━━━━━━━━━━━━━━━━━━━━━━

📦 *Administração*
• 🏗️ .compterri <nome> — custa 300 🪙
• 🧭 .minhaterr — suas províncias e renda
• 🗺️ .territorios — lista geral do grupo
• 🧾 .tributo — coletar renda (a cada ${HORAS_TRIBUTO}h)
• 🛡️ .fortificar <nome> <pontos> — +defesa (1🪙 = 1 ponto)
• ✍️ .renoterri <antigo> | <novo>
• 🤝 .transfterri @alvo <nome>

⚔️ *Conquista*
• ⚔️ .invadir @alvo <território> — tentar conquistar

🏛️ *Política*
• 🏛️ .defgov <território> <governo> — define qualquer forma de governo
• 🏛️ .vergov <território> — vê governo e leis
• 📜 .aprovarelei <território> | <lei> — adiciona lei
• 🗑️ .revogarle <território> | <lei|#n> — remove lei
• 📚 .verleis <território> — lista só as leis

ℹ️ Dica: use *|* para separar nomes compostos, ex.:
   .renomearterritorio Antiga Roma | Nova Roma
━━━━━━━━━━━━━━━━━━━━━━
`.trim();

  return sock.sendMessage(jid, { text: menu });
}
     // ===== .TRANSFERIRTERRITORIO @alvo <nome> =====
if (comando.startsWith('.transfterri')) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const menc = ctx.mentionedJid || [];
  if (!menc.length) return sock.sendMessage(jid, { text: '⚠️ Use: *.transferirterritorio @alvo <nome>*' });

  const alvo = menc[0];
  const nome = texto.replace(/^\.transferirterritorio\s*/i,'').replace(/@\S+\s*/,'').trim();
  if (!nome) return sock.sendMessage(jid, { text: '⚠️ Informe o nome do território.' });

  const map  = getGrupoMap(jid);
  const slug = tSlug(nome);
  const terr = map[slug];
  if (!terr) return sock.sendMessage(jid, { text: '❌ Território não encontrado.' });

  if (terr.dono !== senderId && !isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Você não é o dono desse território.' });
  }

  terr.dono = alvo;
  salvarTerritorios();

  return sock.sendMessage(jid, { text: `🤝 Território *${terr.nome}* foi transferido para ${getNome(alvo,jid)}.` , mentions:[alvo]});
}
     // ===== .RENOMEARTERRITORIO <antigo> <novo> =====
if (comando.startsWith('.renoterri')) {
  const resto = texto.replace(/^\.renomearterritorio\s*/i,'').trim();
  const partes = resto.split(/\s+/);
  if (partes.length < 2) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.renomearterritorio <antigo> <novo>*' });
  }
  // antigo pode ter espaços → pega tudo menos a última palavra? Melhor usar separador |
  // Ex.: .renomearterritorio Antiga Província | Nova Província
  const seg = resto.split('|');
  if (seg.length < 2) return sock.sendMessage(jid, { text: '⚠️ Use com separador: *.renomearterritorio Antigo Nome | Novo Nome*' });

  const antigo = seg[0].trim();
  const novo   = seg[1].trim();
  const map    = getGrupoMap(jid);
  const slug   = tSlug(antigo);
  const terr   = map[slug];

  if (!terr) return sock.sendMessage(jid, { text: '❌ Território (antigo) não encontrado.' });
  if (terr.dono !== senderId && !isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Você não é o dono desse território.' });
  }

  const novoSlug = tSlug(novo);
  if (map[novoSlug] && novoSlug !== slug) {
    return sock.sendMessage(jid, { text: '❌ Já existe um território com esse novo nome.' });
  }

  // mover chave se necessário
  if (novoSlug !== slug) {
    delete map[slug];
    map[novoSlug] = terr;
  }
  terr.nome = novo;
  salvarTerritorios();

  return sock.sendMessage(jid, { text: `✍️ Território renomeado para *${novo}*.` });
}
     // ===== .INVADIR @alvo <territorio> =====
if (comando.startsWith('.invadir')) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const menc = ctx.mentionedJid || [];
  if (!menc.length) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.invadir @alvo <territorio>*' });
  }
  const alvo = menc[0];
  const nome = texto.replace(/^\.invadir\s*/i,'').replace(/@\S+\s*/,'').trim();
  if (!nome) return sock.sendMessage(jid, { text: '⚠️ Informe o nome do território do alvo.' });

  const map  = getGrupoMap(jid);
  const slug = tSlug(nome);
  const terr = map[slug];

  if (!terr) return sock.sendMessage(jid, { text: '❌ Território não existe.' });
  if (terr.dono !== alvo) return sock.sendMessage(jid, { text: '❌ Esse território não pertence ao alvo.' });
  if (alvo === senderId) return sock.sendMessage(jid, { text: '😑 Invadir o próprio território? kkk' });

  const atkRoll = Math.floor(Math.random()*61)+40; // 40–100
  const defBase = (terr.defesa || 0) + (terr.guarnicao || 0);
  const defRoll = defBase + Math.floor(Math.random()*61)+20; // +20–80

  const nomeAtk = getNome(senderId, jid);
  const nomeDef = getNome(alvo, jid);

  if (atkRoll > defRoll || isImperador(senderId)) {
    // conquista!
    terr.dono = senderId;
    // defesa sofre e reseta um pouco
    terr.defesa = Math.max(50, Math.floor(defBase * 0.7));
    terr.guarnicao = Math.floor((terr.guarnicao || 0) * 0.5);
    salvarTerritorios();

    return sock.sendMessage(jid, { text:
`⚔️ *CONQUISTA IMPERIAL!*
${nomeAtk} invadiu *${terr.nome}* de ${nomeDef} e VENCEU!

🛡️ Defesa restante: ${terr.defesa + terr.guarnicao}
👑 Novo dono: ${nomeAtk}` , mentions:[senderId, alvo]});
  } else {
    // defesa segura — guarnição perde um pouco
    terr.guarnicao = Math.max(0, (terr.guarnicao||0) - Math.floor(Math.random()*21+10)); // -10~30
    salvarTerritorios();

    return sock.sendMessage(jid, { text:
`🛡️ *DEFESA BEM-SUCEDIDA!*
${nomeDef} resistiu ao ataque de ${nomeAtk} em *${terr.nome}*.

🛡️ Defesa atual: ${terr.defesa + terr.guarnicao}`, mentions:[senderId, alvo]});
  }
}
     // ===== .FORTIFICAR <territorio> <pontos> =====
if (comando.startsWith('.fortificar')) {
  const partes = texto.trim().split(/\s+/);
  partes.shift(); // .fortificar
  if (partes.length < 2) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.fortificar <territorio> <pontos>*' });
  }
  const pontos = parseInt(partes.pop());
  const nome   = partes.join(' ');
  if (isNaN(pontos) || pontos <= 0) {
    return sock.sendMessage(jid, { text: '⚠️ Pontos inválidos.' });
  }

  const map  = getGrupoMap(jid);
  const slug = tSlug(nome);
  const terr = map[slug];

  if (!terr) return sock.sendMessage(jid, { text: '❌ Território não encontrado.' });
  if (terr.dono !== senderId && !isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '🚫 Você não é o dono desse território.' });
  }

  const custo = pontos; // 1 moeda = 1 ponto
  const saldo = moedas[senderId] || 0;
  if (saldo < custo && !isImperador(senderId)) {
    return sock.sendMessage(jid, { text: `💰 Custa ${custo} 🪙. Seu saldo: ${saldo} 🪙.` });
  }

  if (!isImperador(senderId)) {
    moedas[senderId] = saldo - custo;
    salvarArquivo('moedas', moedas);
  }

  terr.guarnicao = (terr.guarnicao || 0) + pontos;
  salvarTerritorios();

  return sock.sendMessage(jid, { text: `🛡️ Fortificação concluída! Guarnição de *${terr.nome}* agora está em ${terr.guarnicao}.` });
}
     // ===== .TRIBUTO =====
if (comando === '.tributo') {
  const map = getGrupoMap(jid);
  const meus = Object.values(map).filter(t => t.dono === senderId);

  if (meus.length === 0) {
    return sock.sendMessage(jid, { text: '😶 Você não possui territórios para coletar.' });
  }

  let ganho = 0, cont = 0;
  for (const t of meus) {
    if (podeTributar(t)) {
      ganho += (t.renda || 0);
      t.lastTributo = Date.now();
      cont++;
    }
  }
  salvarTerritorios();

  if (ganho <= 0) {
    return sock.sendMessage(jid, { text: `⏳ Ainda não passou o tempo de coleta (${HORAS_TRIBUTO}h).` });
  }

  if (!moedas[senderId]) moedas[senderId] = 0;
  moedas[senderId] += ganho;
  salvarArquivo('moedas', moedas);

  return sock.sendMessage(jid, { text: `💰 Você coletou *${ganho}* 🪙 de ${cont} província(s).` });
}
   // ===== .MINHATERR (versão estilizada + governo + popularidade + leis) =====
if (comando === '.minhaterr') {
  const map = getGrupoMap(jid);
  const meus = Object.values(map).filter(t => t.dono === senderId);

  if (meus.length === 0) {
    return sock.sendMessage(jid, { text: '😶 Você não possui territórios. Use *.compterri <nome>*' });
  }

  const totalRenda = meus.reduce((s, t) => s + (t.renda || 0), 0);

  const linhas = meus.map(t => {
    const govTxt = t.governo ? t.governo : '— (não definido)';
    const popTxt = t.popularidade !== undefined ? `${t.popularidade}%` : '—';
    const leisTxt = (t.leis && t.leis.length > 0) ? t.leis.join(', ') : 'Nenhuma lei';
    return [
      `• 📍 *${t.nome}*`,
      `  🛡️ Defesa: ${ (t.defesa||0) + (t.guarnicao||0) }`,
      `  💰 Renda: ${t.renda}/ciclo`,
      `  🏛️ *Governo:* ${govTxt}`,
      `  📊 Popularidade: ${popTxt}`,
      `  📜 Leis: ${leisTxt}`
    ].join('\n');
  }).join('\n\n');

  const relatorio =
`📜 *RELATÓRIO IMPERIAL — SUAS PROVÍNCIAS*
━━━━━━━━━━━━━━━━━━━━━━
${linhas}

💰 *Renda total por ciclo:* ${totalRenda} 🪙
⏳ Use *.tributo* para coletar (a cada ${HORAS_TRIBUTO}h).
━━━━━━━━━━━━━━━━━━━━━━`;

  return sock.sendMessage(jid, { text: relatorio });
}
      // ===== .COMPterri <nome>  (comprar território) =====
if (comando.startsWith('.compterri')) {
  // pega o nome logo após o comando .compterri
  const nome = texto.replace(/^\.compterri\s*/i, '').trim();
  if (!nome) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.compterri <nome do território>*' });
  }

  const slug = tSlug(nome);
  const map  = getGrupoMap(jid);

  if (map[slug]) {
    return sock.sendMessage(jid, { text: '❌ Já existe um território com esse nome.' });
  }

  const custo = 300;
  const saldo = (moedas[senderId] || 0);
  const donoEhImperador = isImperador(senderId);

  if (saldo < custo && !donoEhImperador) {
    return sock.sendMessage(jid, { text: `💰 Custa ${custo} 🪙. Seu saldo: ${saldo} 🪙.` });
  }

  if (!donoEhImperador) {
    moedas[senderId] = saldo - custo;
    salvarArquivo('moedas', moedas);
  }

  map[slug] = novoTerritorio(nome, senderId); // { nome, dono, renda, defesa, guarnicao, governo?: string }
  salvarTerritorios();

  return sock.sendMessage(jid, {
    text:
`✅ Território *${nome}* comprado! Renda base: 50 🪙/ciclo.

🏛️ Agora defina a forma de governo:
Use *.defgov ${nome} | <forma de governo>*

Exemplos:
• *.defgov ${nome} | Monarquia Absoluta*
• *.defgov ${nome} | Ditadura Autoritária*
• *.defgov ${nome} | Saazinha & Joseph*`
  });
}
    // ===== .TERRITORIOS (versão estilizada + governo + popularidade + leis) =====
if (comando === '.territorios') {
  const map = getGrupoMap(jid);
  const lista = Object.values(map);

  if (lista.length === 0) {
    const vazio =
`🏰 *TERRITÓRIOS DO IMPÉRIO*
━━━━━━━━━━━━━━━━━━━━━━
Nenhum território ainda.

📌 *Comandos úteis*
• .comprarterritorio <nome> — custa 300 🪙
• .minhaterr — suas províncias e renda
• .tributo — coletar renda (a cada ${HORAS_TRIBUTO}h)
• .fortificar <nome> <pontos> — +defesa (1🪙 = 1 ponto)
• .invadir @alvo <nome> — tentar conquistar
• .renomearterritorio <antigo> <novo>
• .transferirterritorio @alvo <nome>
━━━━━━━━━━━━━━━━━━━━━━`;
    return sock.sendMessage(jid, { text: vazio });
  }

  // Ordena por poder defensivo
  lista.sort((a, b) => (b.defesa + b.guarnicao) - (a.defesa + a.guarnicao));

  const top = lista.slice(0, 20);
  const linhas = top.map((t, i) => {
    const dono = getNome(t.dono, jid);
    const def  = (t.defesa || 0) + (t.guarnicao || 0);
    const govTxt = t.governo ? t.governo : '— (não definido)';
    const popTxt = t.popularidade !== undefined ? `${t.popularidade}%` : '—';
    const leisTxt = (t.leis && t.leis.length > 0) ? t.leis.join(', ') : 'Nenhuma lei';
    return [
      `${i+1}º) 📍 *${t.nome}*`,
      `   👤 Dono: ${dono}`,
      `   🛡️ Defesa: ${def}   💰 Renda: ${t.renda}/ciclo`,
      `   🏛️ *Governo:* ${govTxt}`,
      `   📊 Popularidade: ${popTxt}`,
      `   📜 Leis: ${leisTxt}`
    ].join('\n');
  }).join('\n\n');

  const msg =
`🏰 *TERRITÓRIOS DO IMPÉRIO — RANK DEFESA*
━━━━━━━━━━━━━━━━━━━━━━
${linhas}

ℹ️ Use *.minhaterr* para ver apenas os seus.
━━━━━━━━━━━━━━━━━━━━━━`;

  return sock.sendMessage(jid, { text: msg });
}
      // ===== SUBMENU .MNAMIG (Menu de Amizades) =====
if (comando === '.mnamig') {
  const menuAmig = `
🤝 *MENU DE AMIZADES IMPERIAL* 🤝
━━━━━━━━━━━━━━━━━━━━━━
📈 *Como funciona*
• Marcar alguém ou responder a mensagem dela aumenta pontos de amizade.
• A cada *3h sem interagir*, a amizade perde um pouco de pontos.
• Pontos valem só *dentro do grupo*.

🛠️ *Comandos*
• 🤝 *.amizade @alguém* — Ver sua amizade com alguém
• 👥 *.amizadeentre @a @b* — Ver amizade entre duas pessoas
• 💘 *.ship @a @b* — Shipar duas pessoas
• ❤️ *.ship me @alguém* — Shipar você com alguém
• 🏆 *.topamigos* — Top 10 amizades do grupo
• 📜 *.meusamigos* — Seus 5 melhores amigos no grupo
• 🧹 *.resetamizade grupo* — Zerar TODAS amizades do grupo *(Imperador)*
• 🧹 *.resetamizade @a @b* — Zerar amizade entre duas pessoas *(Imperador)*

ℹ️ *Dica Imperial:*
Fale mais, marque mais, interaja mais… ou a amizade esfria 🥶
━━━━━━━━━━━━━━━━━━━━━━
`.trim();

  return sock.sendMessage(jid, { text: menuAmig });
}
      // ===== .SHIP =====
if (comando.startsWith('.ship')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const mencionados = ctx.mentionedJid || [];
  const repliedId   = ctx.participant || null;

  const partes = texto.trim().split(/\s+/); // ex: [".ship","me","@fulano"]
  const temMe  = partes.length > 1 && /^me$/i.test(partes[1]);

  let a = null, b = null;

  if (temMe && mencionados.length >= 1) {
    // ".ship me @alguem"  -> shipa remetente com o marcado
    a = senderId;
    b = mencionados[0];
  } else if (mencionados.length >= 2) {
    // shipa entre as duas menções
    a = mencionados[0];
    b = mencionados[1];
  } else if (mencionados.length === 1 && repliedId) {
    // reply em alguém + uma menção
    a = repliedId;
    b = mencionados[0];
  } else {
    return sock.sendMessage(jid, { text: '💘 Use: *.ship me @alguém* ou *.ship @a @b* (ou reply + @)' });
  }

  if (!a || !b || a === b) {
    return sock.sendMessage(jid, { text: '❌ Precisamos de duas pessoas diferentes para shippar.' });
  }

  const nomeA = nomeContato(a, jid);
  const nomeB = nomeContato(b, jid);

  // pontuação “romântica” aleatória + bônus por amizade
  ensurePair(jid, a, b);
  applyDecay3h(jid, a, b, Date.now());
  const ptsBase = Math.floor(Math.random() * 51) + 50; // 50–100
  const ptsAmiz = Math.round(((amizades?.[jid]?.[a]?.[b]?.pts || 0) + (amizades?.[jid]?.[b]?.[a]?.pts || 0)) / 10); // bônus ~ /10
  const score   = Math.min(100, ptsBase + Math.min(20, ptsAmiz));

  const barra = (v) => '▰'.repeat(Math.round(v/10)) + '▱'.repeat(10 - Math.round(v/10)) + ` ${v}%`;
  let frase =
    score >= 90 ? '💍 Casem logo!' :
    score >= 75 ? '🔥 Química absurda!' :
    score >= 60 ? '💞 Tem futuro, invistam!' :
    score >= 45 ? '🙂 Rola amizade colorida…' :
                  '😬 Melhor só amizade mesmo.';

  return sock.sendMessage(jid, {
    text:
`💘 *SHIPPER IMPERIAL*
${nomeA}  ❤  ${nomeB}

Compatibilidade: *${score}%*
${barra(score)}

_${frase}_`,
    mentions: [a, b]
  });
}
      // ===== .RESETAMIZADE (imperador) =====
if (comando.startsWith('.resetamizade')) {
  if (!isImperador(senderId)) {
    return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode usar esse comando.' });
  }

  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const menc = ctx.mentionedJid || [];
  const alvo = texto.replace(/^\.resetamizade\s*/i, '').trim().toLowerCase();

  if (alvo === 'grupo') {
    amizades[jid] = {};
    salvarAmizades();
    return sock.sendMessage(jid, { text: '🧹 Amizades do *grupo* foram resetadas.' });
  }

  if (menc.length >= 2) {
    const [A, B] = menc;
    if (amizades[jid]) {
      if (amizades[jid][A]) delete amizades[jid][A][B];
      if (amizades[jid][B]) delete amizades[jid][B][A];
      salvarAmizades();
    }
    return sock.sendMessage(jid, { text: `🧹 Vínculo entre ${nomeContato(A,jid)} e ${nomeContato(B,jid)} foi zerado.`, mentions:[A,B] });
  }

  return sock.sendMessage(jid, { text: '⚠️ Use *.resetamizade grupo* ou *.resetamizade @A @B*.' });
}
      // ===== .AMIZADEENTRE @a @b =====
if (comando.startsWith('.amizadeentre')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  const ctx  = msg.message?.extendedTextMessage?.contextInfo || {};
  const menc = ctx.mentionedJid || [];
  let a = null, b = null;

  if (menc.length >= 2) {
    [a, b] = menc;
  } else if (menc.length === 1 && ctx.participant) {
    // reply em alguém + uma @
    a = ctx.participant;
    b = menc[0];
  } else {
    return sock.sendMessage(jid, { text: '👥 Use: *.amizadeentre @a @b* (ou reply + @)' });
  }

  if (!a || !b || a === b) {
    return sock.sendMessage(jid, { text: '❌ Marque duas pessoas diferentes.' });
  }

  // garante pares e aplica decaimento (3h sem interação perde pontos)
  ensurePair(jid, a, b);
  applyDecay3h(jid, a, b, Date.now());

  const ab = amizades[jid][a][b]; // a -> b
  const ba = amizades[jid][b][a]; // b -> a

  const nomeA = nomeContato(a, jid);
  const nomeB = nomeContato(b, jid);

  const total = (ab.pts || 0) + (ba.pts || 0);
  const media = Math.round(total / 2);

  const barra = (v) => {
    const n = Math.min(10, Math.max(0, Math.round(Math.min(100, v) / 10)));
    return '▰'.repeat(n) + '▱'.repeat(10 - n) + ` ${Math.min(100, v)}%`;
  };

  let status =
    media >= 80 ? '🔥 Parceria absurda!' :
    media >= 60 ? '💛 Amizade forte.' :
    media >= 40 ? '🙂 Caminho do meio.' :
    media >= 20 ? '🌫️ Fria… precisa interagir.' :
                  '🥶 Quase nada. Bora conversar!';

  return sock.sendMessage(jid, {
    text:
`🤝 *AMIZADE ENTRE*
${nomeA} & ${nomeB}

➡️ ${nomeA} → ${nomeB}: *${ab.pts || 0}*
⬅️ ${nomeB} → ${nomeA}: *${ba.pts || 0}*

📊 *Soma:* ${total}  |  *Média:* ${media}
${barra(media)}

_${status}_`,
    mentions: [a, b]
  });
}
      // ===== .TOPAMIGOS =====
if (comando === '.topamigos') {
  const g = amizades[jid] || {};
  const pares = [];
  const agora = Date.now();

  // aplica decaimento e monta pares únicos (a<b)
  for (const a of Object.keys(g)) {
    for (const b of Object.keys(g[a]||{})) {
      if (a >= b) continue;
      applyDecay3h(jid, a, b, agora);
      const pts = (g[a][b]?.pts || 0) + (g[b]?.[a]?.pts || 0); // soma dos dois lados
      if (pts > 0) pares.push({ a, b, pts });
    }
  }
  salvarAmizades();

  if (!pares.length) return sock.sendMessage(jid, { text: '😶 Ainda não há amizades registradas aqui.' });

  const top = pares.sort((x,y)=>y.pts - x.pts).slice(0,10);
  const linhas = top.map((p,i)=>{
    const A = nomeContato(p.a, jid);
    const B = nomeContato(p.b, jid);
    return `${i+1}º — ${A} ❤ ${B} • ${p.pts} pts`;
  }).join('\n');

  return sock.sendMessage(jid, { text: `🏆 *TOP AMIZADES DO GRUPO*\n${linhas}` });
}
      // ===== .MEUSAMIGOS =====
if (comando === '.meusamigos') {
  if (!amizades[jid] || !amizades[jid][senderId]) {
    return sock.sendMessage(jid, { text: '😶 Você ainda não tem amizade registrada aqui.' });
  }

  // aplica decaimento com todos antes de rankear
  for (const outro of Object.keys(amizades[jid][senderId])) {
    applyDecay3h(jid, senderId, outro, Date.now());
  }
  salvarAmizades();

  const lista = Object.entries(amizades[jid][senderId])
    .map(([uid, obj]) => ({ uid, pts: obj?.pts || 0 }))
    .sort((a,b) => b.pts - a.pts)
    .slice(0,5);

  if (!lista.length) return sock.sendMessage(jid, { text: '😶 Nada por aqui ainda.' });

  const linhas = lista.map((x,i)=>{
    const nome = nomeContato(x.uid, jid);
    return `${i+1}º — ${nome} • ${x.pts} pts`;
  }).join('\n');

  return sock.sendMessage(jid, { text: `🏆 *SEUS MELHORES AMIGOS*\n${linhas}` });
}
      // ===== .AMIZADE =====
if (comando.startsWith('.amizade')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  const mencionados = ctx.mentionedJid || [];
  const repliedId   = ctx.participant || null;

  const alvo = (mencionados.length > 0) ? mencionados[0] : repliedId;

  if (!alvo) {
    return sock.sendMessage(jid, { text: '🤝 Use: *.amizade @alguém* (ou responda a mensagem da pessoa)' });
  }
  if (alvo === senderId) {
    return sock.sendMessage(jid, { text: '🧐 Você e você mesmo? Isso é… auto-estima.' });
  }

  ensurePair(jid, senderId, alvo);
  applyDecay3h(jid, senderId, alvo, Date.now());

  const ab = amizades[jid][senderId][alvo];
  const ba = amizades[jid][alvo][senderId];
  const pts = Math.round(((ab.pts || 0) + (ba.pts || 0)) / 2);

  // Definição de níveis (exemplo)
  let nivel = 'Estranhos';
  if (pts >= 20) nivel = 'Conhecidos';
  if (pts >= 50) nivel = 'Amigos';
  if (pts >= 100) nivel = 'Melhores Amigos';
  if (pts >= 200) nivel = 'Irmãos de Alma';

  // Barra de progresso 0-100 (com base em pts / 200 máx. nível)
  const progresso = Math.min(100, Math.round((pts / 200) * 100));
  const barra = (v) => '▰'.repeat(Math.round(v/10)) + '▱'.repeat(10 - Math.round(v/10)) + ` ${v}%`;

  // Comentário aleatório por nível
  const comentarios = {
    'Estranhos': ['👀 Mal se conhecem…', 'Ainda nem trocaram meme.'],
    'Conhecidos': ['😏 Já se trombaram umas vezes.', 'Quem sabe role amizade forte…'],
    'Amigos': ['🔥 A resenha já é forte!', 'Já tem piadas internas.'],
    'Melhores Amigos': ['💪 Parceiros pra qualquer rolê.', 'Conhecem até os segredos.'],
    'Irmãos de Alma': ['💖 Vocês são inseparáveis.', 'Se um cair, o outro puxa.']
  };
  const comentario = comentarios[nivel][Math.floor(Math.random() * comentarios[nivel].length)];

  const nomeA = nomeContato(senderId, jid);
  const nomeB = nomeContato(alvo, jid);

  return sock.sendMessage(jid, {
    text:
`🤝 *Amizade Imperial*
${nomeA} ↔ ${nomeB}

🏅 Nível: *${nivel}*
🧡 Pontos: *${pts}*
${barra(progresso)}

_${comentario}_`
  });
}
      // ===== SUBMENU .MNPETS / .MNPET =====
if (comando === '.mnpets' || comando === '.mnpet') {
  const tipos = TIPOS_PET.map(t => `*${t}*`).join(', ');
  const menuPets = `
🐾✨ *MENU DE PETS IMPERIAIS* ✨🐾
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🍼 *Adoção & Status*
• 🐣 *.adotarpet <nome> <tipo>* 
  _Tipos:_ ${tipos}
• 📋 *.meupet* — Ver status do seu pet

🍗 *Cuidados & Diversão*
• 🍖 *.alimentarpet* — +Fome, +Felicidade (+5 XP)
• 🎾 *.brincarpet* — +Felicidade, -Energia (+8 XP)
• 🚶 *.passearpet* — +Felicidade, -Energia (+6 XP)

🏋️ *Progresso*
• 🏋️ *.treinarpet* — Ganha XP (pode upar nível)
• 🏷️ *.petrenomear <novo_nome>* — Renomeia o pet

🏆 *Competição*
• 📈 *.petrank* — Top 10 pets do grupo (Lv/XP)

⚠️ *Gestão*
• 💔 *.abandonarpet* — Abandona o pet (irreversível)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Dica: Manter *Fome*, *Felicidade* e *Energia* altos rende mais XP.
`.trim();

  return sock.sendMessage(jid, { text: menuPets });
}
      // ====== .abandonarpet (confirmação simples) ======
if (comando === '.abandonarpet') {
  const grp = getPetsGrupo(jid);
  const pet = grp[senderId];
  if (!pet) return sock.sendMessage(jid, { text: '😿 Você não tem pet.' });

  delete grp[senderId];
  salvarPets();
  return sock.sendMessage(jid, { text: '💔 Você abandonou seu pet. (Pode adotar outro com *.adotarpet*)' });
}
      // ====== .petrank (ranking do grupo por level/XP) ======
if (comando === '.petrank') {
  const grp = getPetsGrupo(jid);
  const lista = Object.entries(grp)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (b.lv * 100 + b.xp) - (a.lv * 100 + a.xp))
    .slice(0, 10);

  if (lista.length === 0) return sock.sendMessage(jid, { text: '🐾 Ninguém tem pet ainda.' });

  const linhas = await Promise.all(lista.map(async (p, i) => {
    const nomeUser = nomeContato(p.uid, jid);
    return `${i+1}º — ${nomeUser}\n🧸 ${p.nome} (${p.tipo}) • ⭐ Lv ${p.lv} • XP ${p.xp}/100`;
  }));

  return sock.sendMessage(jid, { text: `🏆 *PET RANK — TOP 10*\n\n${linhas.join('\n\n')}` });
}
      // ====== .petrenomear <novo nome> ======
if (comando.startsWith('.petrenomear')) {
  const grp = getPetsGrupo(jid);
  const pet = grp[senderId];
  if (!pet) return sock.sendMessage(jid, { text: '😿 Você não tem pet. Use *.adotarpet*.' });

  const novoNome = texto.replace(/^\.petrenomear\s*/i, '').trim();
  if (!novoNome) return sock.sendMessage(jid, { text: '⚠️ Use: *.petrenomear <novo nome>*' });

  const antigo = pet.nome;
  pet.nome = novoNome;
  salvarPets();

  return sock.sendMessage(jid, { text: `✍️ Seu pet *${antigo}* agora se chama *${novoNome}*.` });
}
      // ====== .passearpet ======
if (comando === '.passearpet') {
  const grp = getPetsGrupo(jid);
  const pet = grp[senderId];
  if (!pet) return sock.sendMessage(jid, { text: '😿 Você não tem pet. Use *.adotarpet*.' });

  pet.felicidade = clamp(pet.felicidade + 10, 0, 100);
  pet.energia = clamp(pet.energia - 5, 0, 100);
  ganharXP(pet, 6);
  salvarPets();

  return sock.sendMessage(jid, { text: `🚶 Passeio feito! Felicidade: ${pet.felicidade}%. Energia: ${pet.energia}%. (+6 XP)` });
}
      // ====== .treinarpet ======
if (comando === '.treinarpet') {
  const grp = getPetsGrupo(jid);
  const pet = grp[senderId];
  if (!pet) return sock.sendMessage(jid, { text: '😿 Você não tem pet. Use *.adotarpet*.' });

  if (pet.energia < 15) {
    return sock.sendMessage(jid, { text: `🥵 *${pet.nome}* está cansado(a). Dê um tempo antes de treinar de novo.` });
  }

  pet.energia = clamp(pet.energia - 15, 0, 100);
  pet.felicidade = clamp(pet.felicidade - 5, 0, 100);
  ganharXP(pet, 15);
  salvarPets();

  return sock.sendMessage(jid, { text: `🏋️ Treino concluído! Energia: ${pet.energia}%. Felicidade: ${pet.felicidade}%. (+15 XP)` });
}
      // ====== .brincarpet ======
if (comando === '.brincarpet') {
  const grp = getPetsGrupo(jid);
  const pet = grp[senderId];
  if (!pet) return sock.sendMessage(jid, { text: '😿 Você não tem pet. Use *.adotarpet*.' });

  pet.felicidade = clamp(pet.felicidade + 20, 0, 100);
  pet.energia = clamp(pet.energia - 10, 0, 100);
  ganharXP(pet, 8);
  salvarPets();

  return sock.sendMessage(jid, { text: `🎈 Você brincou com *${pet.nome}*! Felicidade: ${pet.felicidade}%. Energia: ${pet.energia}%. (+8 XP)` });
}
      // ====== .alimentarpet ======
if (comando === '.alimentarpet') {
  const grp = getPetsGrupo(jid);
  const pet = grp[senderId];
  if (!pet) return sock.sendMessage(jid, { text: '😿 Você não tem pet. Use *.adotarpet*.' });

  pet.fome = clamp(pet.fome + 25, 0, 100);
  pet.felicidade = clamp(pet.felicidade + 5, 0, 100);
  ganharXP(pet, 5);
  salvarPets();

  return sock.sendMessage(jid, { text: `🍖 Você alimentou *${pet.nome}*. Fome agora: ${pet.fome}%. (+5 XP)` });
}
      // ====== .meupet ======
if (comando === '.meupet') {
  const grp = getPetsGrupo(jid);
  const pet = grp[senderId];
  if (!pet) {
    return sock.sendMessage(jid, { text: '😿 Você não tem pet ainda. Use *.adotarpet <nome> <tipo>*' });
  }

  const dono = nomeContato(senderId, jid);
  const texto = `
🐾 *SEU PET*
👤 Dono: ${dono}
🧸 Nome: *${pet.nome}*
🐶 Tipo: *${pet.tipo}*
⭐ Level: *${pet.lv}*  |  XP: *${pet.xp}/100*

🍖 Fome:       ${barra(pet.fome)}
🎈 Felicidade: ${barra(pet.felicidade)}
⚡ Energia:    ${barra(pet.energia)}
`.trim();

  return sock.sendMessage(jid, { text: texto });
}
      // ====== .adotarpet <nome> <tipo> ======
if (comando.startsWith('.adotarpet')) {
  const grp = getPetsGrupo(jid);

  if (grp[senderId]) {
    return sock.sendMessage(jid, { text: '🐾 Você já tem um pet. Use *.meupet*.' });
  }

  // pega argumentos: nome pode ter espaços, tipo é a ÚLTIMA palavra
  const partes = texto.trim().split(/\s+/);
  partes.shift(); // remove ".adotarpet"
  if (partes.length < 2) {
    return sock.sendMessage(jid, { text: '⚠️ Use: *.adotarpet <nome> <tipo>*\nEx.: *.adotarpet Apolo cão*' });
  }
  const tipo = partes.pop().toLowerCase();
  const nome = partes.join(' ');

  if (!TIPOS_PET.includes(tipo)) {
    return sock.sendMessage(jid, { text: `❌ Tipo inválido.\nTipos: ${TIPOS_PET.map(t=>`*${t}*`).join(', ')}` });
  }

  grp[senderId] = {
    nome,
    tipo,
    lv: 1,
    xp: 0,
    fome: 70,          // 0–100 (quanto MAIOR, mais alimentado)
    felicidade: 70,    // 0–100
    energia: 70,       // 0–100
    criadoEm: new Date().toISOString().split('T')[0]
  };
  salvarPets();

  return sock.sendMessage(jid, { text: `🎉 *Pet adotado!*\n🧸 Nome: *${nome}*\n🐾 Tipo: *${tipo}*\nUse *.meupet* para ver o status.` });
}
      // ===== .FILHOSGRUPO =====
if (comando === '.filhosgrupo') {
  const filhos = carregarArquivo('filhos') || {};
  const casamentos = carregarArquivo('casamentos') || {};
  const mapaFilhos = filhos[jid] || {};
  const mapaCas = casamentos[jid] || {};

  // monta pares únicos (A,B) onde A < B
  const pares = [];
  const visitado = new Set();
  for (const a in mapaCas) {
    const b = mapaCas[a];
    if (!b) continue;
    // garante par bidirecional válido
    if (mapaCas[b] !== a) continue;
    const [x, y] = a < b ? [a, b] : [b, a];
    const chave = `${x}|${y}`;
    if (visitado.has(chave)) continue;
    visitado.add(chave);
    pares.push([x, y]);
  }

  if (pares.length === 0) {
    return sock.sendMessage(jid, { text: '👶 Nenhum casal com filhos registrado neste grupo.' });
  }

  let saida = '👨‍👩‍👧‍👦 *Filhos dos casais do grupo*\n';
  let totalCasaisComFilhos = 0;

  for (const [p1, p2] of pares) {
    const l1 = Array.isArray(mapaFilhos[p1]) ? mapaFilhos[p1] : [];
    const l2 = Array.isArray(mapaFilhos[p2]) ? mapaFilhos[p2] : [];
    const vistos = new Set();
    const filhosCasal = [...l1, ...l2].filter(n => {
      const k = (n || '').toLowerCase();
      if (vistos.has(k)) return false;
      vistos.add(k);
      return Boolean(n);
    });

    if (filhosCasal.length === 0) continue;

    totalCasaisComFilhos++;
    const nome1 = nomeContato(p1, jid);
    const nome2 = nomeContato(p2, jid);
    const lista = filhosCasal.map(n => `• ${n}`).join('\n');

    saida += `\n💞 *${nome1} & ${nome2}*\n${lista}\n`;
  }

  if (totalCasaisComFilhos === 0) {
    return sock.sendMessage(jid, { text: '👶 Ainda não há filhos registrados entre os casais do grupo.' });
  }

  return sock.sendMessage(jid, { text: saida.trim() });
}
      // ===== .MEUSFILHOS =====
if (comando === '.meusfilhos') {
  const filhos = carregarArquivo('filhos') || {};
  const casamentos = carregarArquivo('casamentos') || {};

  const mapa = filhos[jid] || {};
  const parceiro = (casamentos[jid] || {})[senderId] || null;

  const listaA = Array.isArray(mapa[senderId]) ? mapa[senderId] : [];
  const listaB = parceiro && Array.isArray(mapa[parceiro]) ? mapa[parceiro] : [];

  // junta e remove duplicados mantendo ordem
  const vistos = new Set();
  const todos = [...listaA, ...listaB].filter(n => {
    const k = (n || '').toLowerCase();
    if (vistos.has(k)) return false;
    vistos.add(k);
    return Boolean(n);
  });

  const nomeA = nomeContato(senderId, jid);
  const nomeB = parceiro ? nomeContato(parceiro, jid) : null;

  if (todos.length === 0) {
    return sock.sendMessage(jid, {
      text: `👶 ${nomeA}${nomeB ? ` & ${nomeB}` : ''} ainda não têm filhos registrados.`
    });
  }

  const listaFmt = todos.map((n, i) => `• ${n}`).join('\n');

  return sock.sendMessage(jid, {
    text: `👨‍👩‍👧‍👦 *Filhos de ${nomeA}${nomeB ? ` & ${nomeB}` : ''}:*\n${listaFmt}`
  });
}
      // ===== .REMOVERFILHO <nome> =====
if (comando.startsWith('.removerfilho')) {
  const nomeAlvoBruto = texto.replace(/^\.removerfilho\s*/i, '').trim();
  if (!nomeAlvoBruto) {
    return sock.sendMessage(jid, { text: '🧹 Use: *.removerfilho <nome do filho>*' });
  }

  // normalizador: tira emoji, pontuação e espaços extras
  const norm = (s) =>
    (s || '')
      .replace(/^👶\s*/,'')               // remove emoji inicial
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, '')   // tira pontuações/emoji
      .replace(/\s+/g, ' ')
      .trim();

  const alvoNorm = norm(nomeAlvoBruto);

  let filhos = carregarArquivo('filhos') || {};
  const casamentos = carregarArquivo('casamentos') || {};
  if (!filhos[jid]) filhos[jid] = {};

  const parceiro = (casamentos[jid] || {})[senderId] || null;

  const removerDe = (uid) => {
    const lista = filhos[jid][uid];
    if (!Array.isArray(lista) || lista.length === 0) return false;

    const antes = lista.length;
    filhos[jid][uid] = lista.filter((n) => {
      const coreNorm = norm(n);
      // remove se for exatamente o mesmo nome normalizado
      return coreNorm !== alvoNorm;
    });
    return filhos[jid][uid].length !== antes;
  };

  let removido = false;
  removido = removerDe(senderId) || removido;
  if (parceiro) removido = removerDe(parceiro) || removido;

  if (!removido) {
    return sock.sendMessage(jid, { text: `❌ Não encontrei *${nomeAlvoBruto}* na sua árvore genealógica.` });
  }

  salvarArquivo('filhos', filhos);

  const nomeUser = nomeContato(senderId, jid);
  const nomePar  = parceiro ? nomeContato(parceiro, jid) : null;
  return sock.sendMessage(jid, {
    text: `🧹 *Remoção concluída!*\n👨‍👩‍👧‍👦 ${nomeUser}${nomePar ? ` & ${nomePar}` : ''}\n— Filho removido: *${nomeAlvoBruto}*`
  });
}
      // ===== .TRANSAR =====
if (comando.startsWith('.transar')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const alvo = mentioned[0];

  if (!alvo) {
    return sock.sendMessage(jid, { text: '🔥 Use: *.transar @pessoa*' });
  }
  if (alvo === senderId) {
    return sock.sendMessage(jid, { text: '💔 Você não pode transar consigo mesmo.' });
  }

  // precisa estar casado no grupo
  const mapaCas = (carregarArquivo('casamentos') || {})[jid] || {};
  const meuPar  = mapaCas[senderId];
  if (meuPar !== alvo) {
    return sock.sendMessage(jid, { text: '💍 Vocês precisam estar casados neste grupo para… você sabe. 😏' });
  }

  // prepara jsons
  sexoLog = carregarArquivo('sexoLog') || {};
  if (!sexoLog[jid]) sexoLog[jid] = {};

  // registra "sessão" pendente
  sexoLog[jid][senderId] = {
    parceiro: alvo,
    modo: 'aguardando',
    ts: Date.now()
  };
  salvarArquivo('sexoLog', sexoLog);

  const nomeA = nomeContato(senderId, jid);
  const nomeB = nomeContato(alvo, jid);
  return sock.sendMessage(jid, {
    text: `🔥 ${nomeA} chamou ${nomeB} pro *rala e rola*.\n\nVocê quer *gozar* **dentro** ou **fora**?\nResponda com: *.gozar dentro* ou *.gozar fora*`,
    mentions: [senderId, alvo]
  });
}
      // ===== .NOMEFILHO <nome> — finaliza o nascimento pendente =====
if (comando.startsWith('.nomefilho')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  const nomeEscolhido = texto.replace(/^\.nomefilho\s*/i, '').trim();
  if (!nomeEscolhido) {
    return sock.sendMessage(jid, { text: '👶 Use: *.nomefilho <nome do bebê>*' });
  }
  if (nomeEscolhido.length > 40) {
    return sock.sendMessage(jid, { text: '⚠️ Nome muito grande. Máximo 40 caracteres.' });
  }

  let nascimentosPendentes = carregarArquivo('nascimentosPendentes') || {};
  let filhos = carregarArquivo('filhos') || {};
  if (!nascimentosPendentes[jid] || nascimentosPendentes[jid].length === 0) {
    return sock.sendMessage(jid, { text: '❌ Não há bebês pendentes de nome neste grupo.' });
  }

  // pega a pendência MAIS RECENTE em que o autor está autorizado
  const pendenciasDoGrupo = nascimentosPendentes[jid]
    .filter(p => Array.isArray(p.autorizados) && p.autorizados.includes(senderId))
    .sort((a,b) => b.ts - a.ts);

  const pend = pendenciasDoGrupo[0];
  if (!pend) {
    return sock.sendMessage(jid, { text: '❌ Você não tem bebê pendente de nomear no momento.' });
  }

  const [pai1, pai2] = pend.pais;

  // registra nas listas dos dois pais
  if (!filhos[jid]) filhos[jid] = {};
  if (!Array.isArray(filhos[jid][pai1])) filhos[jid][pai1] = [];
  if (!Array.isArray(filhos[jid][pai2])) filhos[jid][pai2] = [];

  const nomeFormatado = nomeEscolhido.replace(/\s+/g, ' ').trim();
  const registro = `👶 ${nomeFormatado}`;

  filhos[jid][pai1].push(registro);
  filhos[jid][pai2].push(registro);
  salvarArquivo('filhos', filhos);

  // remove a pendência usada
  nascimentosPendentes[jid] = (nascimentosPendentes[jid] || []).filter(p => p.id !== pend.id);
  salvarArquivo('nascimentosPendentes', nascimentosPendentes);

  const nomeA = nomeContato(pai1, jid) || `@${pai1.split('@')[0]}`;
  const nomeB = nomeContato(pai2, jid) || `@${pai2.split('@')[0]}`;

  return sock.sendMessage(jid, {
    text: `🎀 *Nascimento registrado!*\n${nomeA} e ${nomeB} deram o nome de *${nomeFormatado}* ao bebê. Parabéns! 🎉`,
    mentions: [pai1, pai2]
  });
}
      // ===== .GOZAR (dentro|fora) — com nomeação interativa =====
if (comando.startsWith('.gozar')) {
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '⚠️ Só funciona em grupos.' });
  }

  const escolha = texto.replace(/^\.gozar\s*/i, '').trim().toLowerCase();
  if (!escolha || !['dentro','fora'].includes(escolha)) {
    return sock.sendMessage(jid, { text: '🧪 Use: *.gozar dentro* ou *.gozar fora*' });
  }

  let sexoLog = carregarArquivo('sexoLog') || {};
  const sessao = sexoLog[jid]?.[senderId];

  if (!sessao || !sessao.parceiro) {
    return sock.sendMessage(jid, { text: '🤨 Ninguém te chamou… use *.transar @pessoa* primeiro.' });
  }

  const parceiro = sessao.parceiro;

  if (escolha === 'fora') {
    if (!sexoLog[jid]) sexoLog[jid] = {};
    sexoLog[jid][senderId] = { parceiro, modo: 'fora', ts: Date.now() };
    salvarArquivo('sexoLog', sexoLog);
    return sock.sendMessage(jid, {
      text: `💦 Foi *fora*. Sem riscos de bebê desta vez. 😌`,
      mentions: [senderId, parceiro]
    });
  }

  // "dentro": chance de gravidez
  const CHANCE = 0.35; // 35%
  const rolou = Math.random() < CHANCE;

  if (!sexoLog[jid]) sexoLog[jid] = {};
  sexoLog[jid][senderId] = { parceiro, modo: 'dentro', ts: Date.now() };
  salvarArquivo('sexoLog', sexoLog);

  if (!rolou) {
    return sock.sendMessage(jid, {
      text: `💥 Foi *dentro*, mas não rolou bebê desta vez. Tentem de novo 👀`,
      mentions: [senderId, parceiro]
    });
  }

  // Gravidez confirmada -> criar pendência de nome
  let nascimentosPendentes = carregarArquivo('nascimentosPendentes') || {};
  if (!nascimentosPendentes[jid]) nascimentosPendentes[jid] = [];

  const pendencia = {
    id: `${Date.now()}_${Math.floor(Math.random()*100000)}`,
    pais: [senderId, parceiro],
    autorizados: [senderId, parceiro], // qualquer um dos dois pode nomear
    ts: Date.now()
  };

  nascimentosPendentes[jid].push(pendencia);
  salvarArquivo('nascimentosPendentes', nascimentosPendentes);

  const nomeA = nomeContato(senderId, jid) || `@${senderId.split('@')[0]}`;
  const nomeB = nomeContato(parceiro, jid) || `@${parceiro.split('@')[0]}`;

  return sock.sendMessage(jid, {
    text: `🎉 *Parabéns!* ${nomeA} e ${nomeB} vão ter um bebê!\n\n👶 Para dar o nome, digite: *.nomefilho <nome>*\n(qualquer um dos dois pode escolher)`,
    mentions: [senderId, parceiro]
  });
}
      // ===== SUBMENU .MNAMOR (Menu do Amor) =====
if (comando === '.mnamor') {
  const menuAmor = `
💘 *MENU DO AMOR IMPERIAL* 💘
━━━━━━━━━━━━━━━━━━━━━━
💍 *Casamento*
• .casar @alguém — Pedir em casamento
• .aceitar — Aceitar pedido pendente
• .recusar — Recusar pedido
• .divorcio — Encerrar o casamento

💑 *Consultar*
• .dupla — Ver com quem você está casado
• .casais — Ver todos os casais do grupo

🔥 *Sexo & Filhos*
• .transar @esposa — Iniciar o ato (o bot pergunta “gozar dentro ou fora?”)
• .gozar dentro — Pode gerar um filho automaticamente
• .gozar fora — Sem risco de bebê
• .meusfilhos — Lista os seus filhos (do casal)
• .filhosgrupo — Lista todos os filhos do grupo
• .removerfilho <nome> — Remove um filho pelo nome

ℹ️ *Dicas*
• Tudo funciona por *grupo* (casamento e filhos são locais).
• Pedidos de casamento expiram em *10 minutos*.
• “Gozar *dentro*” tem chance de gerar bebê na hora.

⚔️ *Amor & Glória ao Império!*
`.trim();

  return sock.sendMessage(jid, { text: menuAmor });
}
     // ===== CASAIS (lista bonita + ordenado por tempo de união) =====
if (comando === '.casais') {
  const mapa = casamentos[jid] || {};
  const vistos   = new Set();
  const pares    = [];
  const desdeMap = getDesdeMap(jid);
  let alterou = false;

  // junta pares únicos e garante "desde"
  for (const [a, b] of Object.entries(mapa)) {
    if (!a || !b) continue;
    const chave = [a, b].sort().join('|');
    if (vistos.has(chave)) continue;
    vistos.add(chave);

    if (!desdeMap[chave]) { // inicia contagem se não existir
      desdeMap[chave] = Date.now();
      alterou = true;
    }

    pares.push({ a, b, since: desdeMap[chave] });
  }

  if (alterou) salvarCasamentosDesde();

  if (!pares.length) {
    return sock.sendMessage(jid, {
      text: '👀 Ninguém casado por aqui… por enquanto.'
    });
  }

  // mais antigos no topo
  pares.sort((x, y) => x.since - y.since);

  const medal = ['🥇','🥈','🥉'];

  const linhas = pares.map((p, i) => {
    const tempo = tempoHumanoDesde(p.since); // mantém sua função
    const pos   = medal[i] || `${i+1}º`;
    const nomeA = nomeContato(p.a, jid);
    const nomeB = nomeContato(p.b, jid);
    const quando = new Date(p.since).toLocaleString('pt-BR', { hour12:false });
    return `${pos} — ${nomeA}  ❤  ${nomeB}\n   ⏳ juntos há ${tempo}  •  📅 desde ${quando}`;
  }).join('\n\n');

  const msg =
`💞👑 *CASAIS DO IMPÉRIO* 👑💞
━━━━━━━━━━━━━━━━━━━━
${linhas}
━━━━━━━━━━━━━━━━━━━━
💍 Que a união prospere!`;

  return sock.sendMessage(jid, { text: msg });
}
    // ===== DUPLA (cartão comum + cartão IMPERIAL quando é você) =====
if (comando === '.dupla') {
  const mapa = casamentos[jid] || {};
  const par  = mapa[senderId];
  if (!par) {
    return sock.sendMessage(jid, { text: '😅 Você não está casado(a) no momento.' });
  }

  const nomeEu  = nomeContato(senderId, jid);
  const nomePar = nomeContato(par, jid);

  // assinatura p/ descobrir "desde"
  const chave = [senderId, par].sort().join('|');
  const desdeMap = getDesdeMap(jid);
  const since = desdeMap[chave] || Date.now();
  if (!desdeMap[chave]) { // se não tinha, grava agora
    desdeMap[chave] = since;
    salvarCasamentosDesde();
  }

  const tempo  = tempoHumanoDesde(since);
  const quando = new Date(since).toLocaleString('pt-BR', { hour12:false });

  // se for o Imperador (você), manda um cartão reforçado
  const ehImperador = typeof isImperador === 'function'
    ? isImperador(senderId)
    : false;

  const msg = ehImperador
    ? (
`👑💍 *CARTA DE UNIÃO IMPERIAL* 💍👑
━━━━━━━━━━━━━━━━━━━━━━━━
👑 ${nomeEu}  ❤  ${nomePar}
⏳ *Juntos há:* ${tempo}
📅 *Desde:* ${quando}
━━━━━━━━━━━━━━━━━━━━━━━━
🕯️ Em nome do Trono, que este laço permaneça firme.`
    )
    : (
`💍 *CARTÃO DE UNIÃO*
━━━━━━━━━━━━━━━━━━━━
👤 Você  ❤  ${nomePar}
⏳ Juntos há: ${tempo}
📅 Desde: ${quando}
━━━━━━━━━━━━━━━━━━━━
✨ Que o vínculo seja honrado!`
    );

  return sock.sendMessage(jid, { text: msg, mentions: [senderId, par] });
}
   // ===== FIMCASAMENTO (apenas Imperador) =====
if (comando.startsWith('.fimcasamento')) {
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Use este comando em um grupo.' });
    }

    // Apenas o Imperador pode usar
    if (!isImperador(senderId)) {
        return sock.sendMessage(jid, { text: '🚫 Apenas o Imperador pode anular casamentos.' });
    }

    const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
    const menc = ctx.mentionedJid || [];

    if (menc.length < 2) {
        return sock.sendMessage(jid, { text: '⚠️ Use: *.fimcasamento @pessoa1 @pessoa2*' });
    }

    const p1 = menc[0];
    const p2 = menc[1];

    casamentos[jid] = casamentos[jid] || {};
    const mapa = casamentos[jid];

    // Confere se eles são casados
    if (mapa[p1] !== p2 || mapa[p2] !== p1) {
        return sock.sendMessage(jid, { text: '❌ Essas duas pessoas não estão casadas neste grupo.' });
    }

    // Desfaz casamento
    delete mapa[p1];
    delete mapa[p2];
    salvarCasamentos();

    const nome1 = nomeContato(p1, jid);
    const nome2 = nomeContato(p2, jid);

    return sock.sendMessage(jid, {
        text: `💔 *Casamento Anulado!*\n\n${nome1} e ${nome2} não estão mais unidos em matrimônio.`,
        mentions: [p1, p2]
    });
}
   // ===== DIVORCIAR =====  
if (comando === '.divorcio') {  
  const mapa = (casamentos[jid] ||= {});  
  const parceiro = mapa[senderId];  
  if (!parceiro) return sock.sendMessage(jid, { text: '😅 Você não está casado(a).' });  

  // [PATCH] Bloqueio para casamento perpétuo  
  const pmap = getPerpMap(jid);  
  if (pmap[senderId] || pmap[parceiro]) {  
    return sock.sendMessage(jid, {  
      text: '⚠️ Este é um *casamento perpétuo*. Só pode ser dissolvido por *.divorcioperp* (Coroa).'  
    });  
  }

  delete mapa[senderId];  
  delete mapa[parceiro];  
  salvarCasamentos();  

  return sock.sendMessage(jid, {  
    text: `💔 ${nomeContato(senderId, jid)} e ${nomeContato(parceiro, jid)} se divorciaram.`,  
    mentions: [senderId, parceiro]  
  });  
}
      // ===== ACEITAR =====
if (comando === '.aceitar') {
  pedidosCasamento[jid] = pedidosCasamento[jid] || {};
  casamentos[jid]       = casamentos[jid] || {};

  const pedidos = pedidosCasamento[jid];
  const mapa    = casamentos[jid];
  const pedido  = pedidos[senderId];

  if (!pedido) return sock.sendMessage(jid, { text: '🤔 Não há pedido de casamento para você.' });
  if (Date.now() > pedido.expira) {
    delete pedidos[senderId]; salvarPedidos();
    return sock.sendMessage(jid, { text: '⌛ Esse pedido já expirou.' });
  }
  const de = pedido.de;

  // Confere se continuam solteiros
  if (mapa[senderId] || mapa[de]) {
    delete pedidos[senderId]; salvarPedidos();
    return sock.sendMessage(jid, { text: '💔 Alguém ficou casado nesse meio-tempo.' });
  }

  // Casa!
  mapa[senderId] = de;
  mapa[de] = senderId;
  delete pedidos[senderId];
  salvarCasamentos(); salvarPedidos();

  return sock.sendMessage(jid, {
    text: `💍 *Casamento Real!*\n${nomeContato(de, jid)} se casou com ${nomeContato(senderId, jid)}! 🎉`,
    mentions: [de, senderId]
  });
}

// ===== RECUSAR =====
if (comando === '.recusar') {
  pedidosCasamento[jid] = pedidosCasamento[jid] || {};
  const pedidos = pedidosCasamento[jid];
  if (!pedidos[senderId]) return sock.sendMessage(jid, { text: '🤔 Não há pedido de casamento para você.' });
  const de = pedidos[senderId].de;
  delete pedidos[senderId];
  salvarPedidos();
  return sock.sendMessage(jid, {
    text: `💔 ${nomeContato(senderId, jid)} recusou o pedido de ${nomeContato(de, jid)}.`,
    mentions: [senderId, de]
  });
}
      // ===== CASAR (robusto p/ todos; Imperador casa instantâneo) =====
if (comando.startsWith('.casar')) {
  // Só em grupo faz sentido
  if (!jid.endsWith('@g.us')) {
    return sock.sendMessage(jid, { text: '💍 Use este comando em um grupo.' });
  }

  // Tenta achar o alvo de 3 formas: menção, reply, "@" manual no texto
  const ctx = msg.message?.extendedTextMessage?.contextInfo || {};
  let alvo = ctx.mentionedJid?.[0] || null;

  // Se não veio menção, tenta reply
  if (!alvo && ctx.participant && ctx.quotedMessage) {
    alvo = ctx.participant;
  }

  // Se ainda não achou, tenta parsear @123456... do texto
  if (!alvo) {
    const textoBruto = msg.message?.conversation
      || msg.message?.extendedTextMessage?.text
      || '';
    const match = textoBruto.match(/@(\d{5,})/);
    if (match) alvo = `${match[1]}@s.whatsapp.net`;
  }

  // Validou alvo
  if (!alvo) {
    return sock.sendMessage(jid, { text: '💍 Use: *.casar @alguém* (marque ou responda a pessoa).' });
  }

  const remetente = senderId;
  if (alvo === remetente) {
    return sock.sendMessage(jid, { text: '💔 Você não pode casar consigo mesmo.' });
  }

  // Garante os mapas de storage
  casamentos[jid]       = casamentos[jid] || {};
  pedidosCasamento[jid] = pedidosCasamento[jid] || {};
  const mapa    = casamentos[jid];
  const pedidos = pedidosCasamento[jid];

  // Checa se alguém já está casado
  const jaCasado = (uid) => !!mapa[uid];
  if (jaCasado(remetente) || jaCasado(alvo)) {
    return sock.sendMessage(jid, { text: '💔 Alguém aqui já está casado neste grupo.' });
  }

  // Imperador casa instantaneamente
  if (isImperador(remetente)) {
    mapa[remetente] = alvo;
    mapa[alvo]      = remetente;
    salvarCasamentos();
    return sock.sendMessage(jid, {
      text: `💍 *Casamento Real!*\n${nomeContato(remetente, jid)} se casou com ${nomeContato(alvo, jid)}! 🎉`,
      mentions: [remetente, alvo]
    });
  }

  // Cria/atualiza pedido para o alvo (10 min)
  pedidos[alvo] = { de: remetente, expira: Date.now() + 10 * 60 * 1000 };
  salvarPedidos();

  return sock.sendMessage(jid, {
    text: `💍 *Pedido de Casamento!*\n${nomeContato(remetente, jid)} pediu ${nomeContato(alvo, jid)} em casamento!\nResponda com *.aceitar* ou *.recusar* (expira em 10 min).`,
    mentions: [remetente, alvo]
  });
}
      // ===== COMANDO .GOV (usa agenda e rankAtivo via carregarArquivo) =====
if (comando === '.gov') {
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Esse comando só funciona em grupos.' });
    }

    const metadata   = await sock.groupMetadata(jid);
    const nomeGrupo  = metadata?.subject || 'Grupo';

    // Carrega JSONs pelo helper
    const rankAtivo  = carregarArquivo('rankAtivo') || {};
    const agenda     = carregarArquivo('agenda')    || {};
    const coImp      = carregarArquivo('coImperadores') || {};
    const ditad      = carregarArquivo('ditadores')     || {};
    const cons       = carregarArquivo('consules')      || {};
    const leisFile   = carregarArquivo('leiMarcialGrupos') || {};
    const tesouro    = carregarArquivo('tesouro') || {};

    // —— helpers ——
    const normalizeId = (uid) => {
        if (!uid) return '';
        const semDevice = uid.includes(':') ? uid.split(':')[0] : uid;
        if (semDevice.includes('@')) return semDevice;
        return `${semDevice}@s.whatsapp.net`;
    };
    const apenasNumero = (uid) => {
        if (!uid) return '—';
        const base = uid.split('@')[0];
        return base.split(':')[0];
    };
    const nomeDaAgenda = (uidRaw) => {
        const uid = normalizeId(uidRaw);
        const base = apenasNumero(uid);
        const possiveis = [
            agenda[jid]?.[uid],
            agenda[jid]?.[normalizeId(base)],
            agenda[uid],
            agenda[normalizeId(base)]
        ];
        const n = possiveis.find(v => typeof v === 'string' && v.trim());
        const final = n ? n.trim() : base;
        return final.startsWith('@') ? final.slice(1) : final;
    };
    const getTesouroSaldo = () => {
        if (typeof tesouro?.saldo === 'number') return tesouro.saldo;
        if (tesouro?.saldos && typeof tesouro.saldos[jid] === 'number') return tesouro.saldos[jid];
        if (tesouro?.[jid]) {
            if (typeof tesouro[jid] === 'number') return tesouro[jid];
            if (typeof tesouro[jid]?.saldo === 'number') return tesouro[jid].saldo;
            if (tesouro[jid]?.valor && typeof tesouro[jid].valor === 'number') return tesouro[jid].valor;
        }
        if (tesouro?.grupos?.[jid]) {
            if (typeof tesouro.grupos[jid] === 'number') return tesouro.grupos[jid];
            if (typeof tesouro.grupos[jid]?.saldo === 'number') return tesouro.grupos[jid].saldo;
        }
        return 0;
    };
    const toHHMMSS = (sec) => {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = Math.floor(sec % 60);
        return `${h}h ${m}m ${s}s`;
    };

    // Lei Marcial: prioriza memória (leiMarcialGrupos), senão arquivo
    const leisMem = (typeof leiMarcialGrupos !== 'undefined' && leiMarcialGrupos) ? leiMarcialGrupos : leisFile;
    const leiAtiva = !!leisMem[jid];

    // Tesouro
    const saldo = getTesouroSaldo();

    // Top 5 do mesmo JSON do rankativo (do grupo atual)
    const mapaGrupo = rankAtivo[jid] || {}; // { userJid: totalMsgs }
    const top5 = Object.entries(mapaGrupo)
        .map(([id, msgs]) => [id, Number(msgs) || 0])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
    const medalhas = ['🥇','🥈','🥉','🏅','🎖️'];
    const linhasTop = top5.length
        ? top5.map(([id, msgs], i) => `${medalhas[i] || `#${i+1}`} ${nomeDaAgenda(id)} • ${msgs} msgs`).join('\n')
        : '— Sem registros ainda';

    const prettyLista = (obj) => {
        if (!obj || typeof obj !== 'object') return '—';
        const ids = Object.keys(obj);
        if (!ids.length) return '—';
        return ids.map(id => nomeDaAgenda(id)).join(', ');
    };

    // Imperador (usa sua var já existente)
    const imperadorPrincipal = nomeDaAgenda(
        (typeof imperadorID !== 'undefined' && imperadorID) ? imperadorID : imperadorNumero
    );

    const uptime = toHHMMSS(Math.floor(process.uptime()));

    const texto = `
🏛️👑 *GOVERNO DO IMPÉRIO* 👑🏛️
────────────────────────
📜 *Forma de governo:* *Ditadura Autoritária de Joseph, Saazinha e Matos*

👑 *Imperador:* ${imperadorPrincipal}
⚔️ *Co-Imperadores:* ${prettyLista(coImp)}
📜 *Ditadores:* ${prettyLista(ditad)}
🏛️ *Cônsules:* ${prettyLista(cons)}

⚖️ *Lei Marcial:* ${leiAtiva ? 'ATIVA 🔴' : 'Inativa 🟢'}
💰 *Tesouro Imperial:* ${saldo} 🪙

🏟️ *Top 5 Atividade — ${nomeGrupo}:*
${linhasTop}

🧠 *Bot:* Online • Uptime: ${uptime}
────────────────────────
⚔️ *Ordem, Glória e Disciplina!*
`.trim();

    return sock.sendMessage(jid, { text: texto });
}
   // ===== COMANDO .PROXCONQ =====
if (comando === '.proxconq') {
  // carrega bases — usa global se houver, senão disco
  const XP   = (globalThis.xp && typeof globalThis.xp === 'object') ? globalThis.xp : (carregarArquivo('xp') || {});
  const COIN = (globalThis.moedas && typeof globalThis.moedas === 'object') ? globalThis.moedas : (carregarArquivo('moedas') || {});
  const CONQ = (globalThis.conquistas && typeof globalThis.conquistas === 'object') ? globalThis.conquistas : (carregarArquivo('conquistas') || {});

  const nivelAtual   = Number(XP[senderId]?.level || 1);
  const moedasAtuais = Number(COIN[senderId] || 0);
  const minhasConqs  = Array.isArray(CONQ[senderId]) ? CONQ[senderId] : [];

  // mensagens exatamente do rankAtivo (mesma fonte do .rankativo)
  const RA = (globalThis.rankAtivo && typeof globalThis.rankAtivo === 'object')
    ? globalThis.rankAtivo
    : (carregarArquivo('rankAtivo') || {});
  const msgsAtuais = Number((RA[jid] && RA[jid][senderId]) || 0);

  // tiers (iguais aos usados no sistema)
  const LVL_TIERS = [
    { t:10,  nome:'Primeiros Passos 🥾' },
    { t:50,  nome:'Veterano Imperial 🎖️' },
    { t:100, nome:'Lenda Viva do Império 👑' },
    { t:150, nome:'Semideus da Glória 💫' },
    { t:250, nome:'Divindade Suprema ⚡' }
  ];
  const MSG_TIERS = [
    { t:50,    nome:'Primeiro Papo 💬' },
    { t:200,   nome:'Tagarela 🗣️' },
    { t:500,   nome:'Fofoqueiro Oficial 📰' },
    { t:1000,  nome:'Viciado em Resenha 🔥' },
    { t:2500,  nome:'Resenheiro Supremo 👑' },
    { t:5000,  nome:'Lenda do Teclado ⌨️' },
    { t:10000, nome:'Deus da Resenha ⚡' }
  ];
  const COIN_TIERS = [
    { t:1000,   nome:'Primeiro Cofre 💰' },
    { t:5000,   nome:'Magnata Imperial 💎' },
    { t:20000,  nome:'Banqueiro do Império 🏦' },
    { t:100000, nome:'Tesouro Incalculável 👑' }
  ];

  // próximos marcos que ainda não peguei
  const proximos = (valorAtual, tiers) =>
    tiers
      .filter(x => (valorAtual < x.t) && !minhasConqs.includes(x.nome))
      .slice(0, 3)
      .map(x => `• ${x.nome} — falta ${x.t - valorAtual}`);

  const proxLvl  = proximos(nivelAtual,   LVL_TIERS);
  const proxMsg  = proximos(msgsAtuais,   MSG_TIERS);
  const proxCoin = proximos(moedasAtuais, COIN_TIERS);

  const linha = '━━━━━━━━━━━━━━━━━━━━━━';

  const txt = `
🏅 *PRÓXIMAS CONQUISTAS*
${linha}
📈 *Por Nível* (atual: ${nivelAtual})
${proxLvl.length ? proxLvl.join('\n') : '• Você já pegou todas por nível! 🎉'}
${linha}
💬 *Por Mensagens* (total: ${msgsAtuais})
${proxMsg.length ? proxMsg.join('\n') : '• Você já pegou todas por mensagens! 🎉'}
${linha}
🪙 *Por Moedas* (saldo: ${moedasAtuais})
${proxCoin.length ? proxCoin.join('\n') : '• Você já pegou todas por moedas! 🎉'}
${linha}
Dica: fique ativo, junte moedas e suba de nível pra desbloquear mais!
  `.trim();

  return sock.sendMessage(jid, { text: txt });
}
      // ===== COMANDO .FORCARCONQUISTAS =====
if (comando === '.forcarconquistas') {
    const nome = nomeContato(senderId, jid);

    // Carregar dados direto dos arquivos
    const xpData     = carregarArquivo('xp') || {};
    const moedasData = carregarArquivo('moedas') || {};
    const msgsData   = carregarArquivo('contagemMensagens') || {};

    const nivel          = xpData[senderId]?.level || 1;
    const totalMensagens = msgsData[jid]?.[senderId] || 0;
    const saldoMoedas    = moedasData[senderId] || 0;

    // ===== CONQUISTAS POR LEVEL =====
    if (nivel >= 10)   adicionarConquista(senderId, 'Primeiros Passos 🥾');
    if (nivel >= 50)   adicionarConquista(senderId, 'Veterano Imperial 🎖️');
    if (nivel >= 100)  adicionarConquista(senderId, 'Lenda Viva do Império 👑');
    if (nivel >= 150)  adicionarConquista(senderId, 'Semideus da Glória 💫');
    if (nivel >= 250)  adicionarConquista(senderId, 'Divindade Suprema ⚡');

    // ===== CONQUISTAS POR MENSAGENS =====
    if (totalMensagens >= 50)     adicionarConquista(senderId, 'Primeiro Papo 💬');
    if (totalMensagens >= 200)    adicionarConquista(senderId, 'Tagarela 🗣️');
    if (totalMensagens >= 500)    adicionarConquista(senderId, 'Fofoqueiro Oficial 📰');
    if (totalMensagens >= 1000)   adicionarConquista(senderId, 'Viciado em Resenha 🔥');
    if (totalMensagens >= 2500)   adicionarConquista(senderId, 'Resenheiro Supremo 👑');
    if (totalMensagens >= 5000)   adicionarConquista(senderId, 'Lenda do Teclado ⌨️');
    if (totalMensagens >= 10000)  adicionarConquista(senderId, 'Deus da Resenha ⚡');

    // ===== CONQUISTAS POR MOEDAS =====
    if (saldoMoedas >= 1000)    adicionarConquista(senderId, 'Primeiro Cofre 💰');
    if (saldoMoedas >= 5000)    adicionarConquista(senderId, 'Magnata Imperial 💎');
    if (saldoMoedas >= 20000)   adicionarConquista(senderId, 'Banqueiro do Império 🏦');
    if (saldoMoedas >= 100000)  adicionarConquista(senderId, 'Tesouro Incalculável 👑');

    return sock.sendMessage(jid, { text: `🏅 Conquistas verificadas e aplicadas para ${nome}!` });
}
    // ===== helpers locais (podem ir no topo do arquivo) =====
function pickConquistas(map, uid) {
  const v = (map && map[uid]) || null;
  if (!v) return [];
  if (Array.isArray(v)) return v;
  if (v.lista && Array.isArray(v.lista)) return v.lista;
  if (typeof v === 'object') return Object.keys(v).filter(k => !!v[k]);
  return [];
}
function pickRankTotal(rankAtivo, uid) {
  const v = (rankAtivo && rankAtivo[uid]) || 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'object' && v) {
    if (typeof v.total === 'number') return v.total;
    if (typeof v.msgs === 'number')  return v.msgs;
    if (typeof v.count === 'number') return v.count;
    // se for um mapa por grupo, soma os números
    return Object.values(v).reduce((acc, cur) => acc + (typeof cur === 'number' ? cur : 0), 0);
  }
  return 0;
}
   // ===== COMANDO .CONQ =====
if (comando === '.conq') {
  // carrega conquistas (usa global se já existir; senão, disco)
  const CONQS = (globalThis.conquistas && typeof globalThis.conquistas === 'object')
    ? globalThis.conquistas
    : (carregarArquivo('conquistas') || {});

  const conquistasUser = CONQS[senderId] || [];

  // total de mensagens exatamente como o .rankativo usa
  const RA = (globalThis.rankAtivo && typeof globalThis.rankAtivo === 'object')
    ? globalThis.rankAtivo
    : (carregarArquivo('rankAtivo') || {});
  const msgsAtuais = Number((RA[jid] && RA[jid][senderId]) || 0);

  if (!conquistasUser.length) {
    return sock.sendMessage(jid, {
      text: `🥱 Você ainda não conquistou nada no Império, plebeu...\nComece com *.level* ou participe mais.`
    });
  }

  const lista = conquistasUser.map((c, i) => `🏅 ${i + 1}. ${c}`).join('\n');

  const resposta = `
🎖️ *CONQUISTAS IMPERIAIS*
━━━━━━━━━━━━━━━━━━━━━━
👤 *Cidadão:* ${nomeContato(senderId, jid)}
📜 *Conquistas desbloqueadas:* ${conquistasUser.length}

${lista}

━━━━━━━━━━━━━━━━━━━━━━
💬 *Mensagens totais (rankativo):* ${msgsAtuais}
⚔️ Continue buscando glória e conquistas!
  `.trim();

  return sock.sendMessage(jid, { text: resposta });
}
      // ===== COMANDO .MNPROF =====
if (comando === '.mnprof') {
    const textoMenuProf = `
🛠️ *MENU DE PROFISSÕES* 🛠️
━━━━━━━━━━━━━━━━━━━

• 📜 .profissoes — Ver todas as profissões gratuitas, premium e VIP  
• 💼 .trabalhar <profissão> — Escolher sua profissão  
• 🔍 .meutrampo — Ver sua profissão atual  
• 📤 .demito — Desempregar-se da sua profissão atual  
    `.trim();
    return sock.sendMessage(jid, { text: textoMenuProf });
}
      // ===== COMANDO RANKATIVO =====
      if (comando === '.rankativo') {
    const metadata = await sock.groupMetadata(jid);
    const chatData = rankAtivo[jid] || {};

    let top10 = Object.entries(chatData)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    if (top10.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Nenhum dado ainda, o Império está silencioso!' });
    }

    const titulos = [
        '🏛️ *SENADO DO IMPÉRIO - TOP 10 MAIS ATIVOS*',
        '⚔️ *GLÓRIA AOS GUERREIROS MAIS ATIVOS*',
        '📜 *REGISTROS DO IMPÉRIO - ATIVIDADE SUPREMA*',
        '🏟️ *ARENA IMPERIAL - OS MAIS ATUANTES*',
        '👑 *NOBRES DO IMPÉRIO - TOP 10*'
    ];
    const titulo = titulos[Math.floor(Math.random() * titulos.length)];

    const icones = ['🥇', '🥈', '🥉', '🏅', '🎖️', '⚔️', '🏹', '🛡️', '🦅', '🏛️'];

    // Função para calcular barra e título
    const calcularNivel = (msgs) => {
        const niveis = [
            { limite: 30000, nome: '⚡ Lendário Supremo' },
            { limite: 15000, nome: '🔥 Mestre Imperial' },
            { limite: 7000, nome: '💎 Épico' },
            { limite: 3000, nome: '🏆 Avançado' },
            { limite: 1500, nome: '🥇 Intermediário' },
            { limite: 800, nome: '📜 Iniciante Experiente' },
            { limite: 400, nome: '🌱 Aprendiz' },
            { limite: 0, nome: '🐣 Novato' }
        ];

        for (let i = 0; i < niveis.length; i++) {
            if (msgs >= niveis[i].limite) {
                const prox = niveis[i - 1]?.limite || niveis[i].limite;
                const progresso = prox > 0 ? Math.floor((msgs - niveis[i].limite) / (prox - niveis[i].limite) * 100) : 100;
                const blocos = Math.floor(progresso / 10);
                const barra = `「${'▰'.repeat(blocos)}${'▱'.repeat(10 - blocos)}」 ${progresso}%`;
                return { nivel: niveis[i].nome, barra };
            }
        }
    };

    let resposta = `${titulo}\n━━━━━━━━━━━━━━━━━━\n`;

    for (let i = 0; i < top10.length; i++) {
        const [id, msgs] = top10[i];
        const posicao = icones[i] || `#${i + 1}`;
        const { nivel, barra } = calcularNivel(msgs);
        let destaque = '';

        if (i === 0) destaque = '🔥';
        else if (i === 1) destaque = '💎';
        else if (i === 2) destaque = '🏆';

        resposta += `${posicao} ${nomeContato(id, jid, metadata)}\n📩 *${msgs} msgs*\n${nivel}\n${destaque} ${barra}\n\n`;
    }

    resposta += `━━━━━━━━━━━━━━━━━━\n⚔️ Continue ativo e suba de nível!`;
    return sock.sendMessage(jid, { text: resposta });
}
      // ===== COMANDO .MEUTRAMPO =====
if (comando === '.meutrampo') {
    const profissoes = carregarArquivo('profissoes') || {};
    const profissaoAtual = profissoes[senderId];

    if (!profissaoAtual) {
        return sock.sendMessage(jid, {
            text: '😐 Você ainda não tem nenhuma profissão!\nUse *.profissoes* para ver as opções disponíveis.'
        });
    }

    return sock.sendMessage(jid, {
        text: `💼 Sua profissão atual é: *${profissaoAtual}*`
    });
}

// ===== COMANDO .DEMITO =====
if (comando === '.demito') {
    const profissoes = carregarArquivo('profissoes') || {};

    if (!profissoes[senderId]) {
        return sock.sendMessage(jid, {
            text: '❌ Você não tem nenhuma profissão para ser demitido.\nUse *.profissoes* para ver as disponíveis.'
        });
    }

    delete profissoes[senderId];
    salvarArquivo('profissoes', profissoes);

    return sock.sendMessage(jid, {
        text: '📤 Você foi demitido com sucesso do seu trampo anterior. Tá na hora de buscar outro, hein! 🧐'
    });
}
      // ===== COMANDO .TRABALHAR =====
if (comando.startsWith('.trabalhar')) {
    // carrega dados
    const profissoes = carregarArquivo('profissoes') || {}
    const moedas     = carregarArquivo('moedas')     || {}
    // retira o comando e espaços, força minúsculas
    const profissaoEscolhida = texto.replace(/^\.trabalhar\s*/i, '').trim().toLowerCase()

    if (!profissaoEscolhida) {
        return sock.sendMessage(jid, { text: '⚠️ Use: *.trabalhar <profissão>*' })
    }

    // listas
    const profissoesGratis  = ['memeiro','hacker','designer','trambiqueiro','vendedor de consórcio','estudante']
    const profissoesPremium = ['influencer','streamer','youtuber','tiktoker','trader','empresário','político']
    const profissoesVIP     = ['investidor','juiz','diplomata','fiscal federal','senador','bancário internacional','milionário secreto']

    const todas = [...profissoesGratis, ...profissoesPremium, ...profissoesVIP]
    if (!todas.includes(profissaoEscolhida)) {
        return sock.sendMessage(jid, { text: '❌ Profissão inválida.\nUse *.profissoes* para ver as opções.' })
    }

    // define custo e tipo
    const PRECO_PREMIUM = 200
    const PRECO_VIP     = 400
    let custo = 0, tipo = 'Gratuita'

    if (profissoesPremium.includes(profissaoEscolhida)) {
        custo = PRECO_PREMIUM
        tipo  = 'Premium'
    } else if (profissoesVIP.includes(profissaoEscolhida)) {
        custo = PRECO_VIP
        tipo  = 'VIP'
    }

    const saldo  = moedas[senderId] || 0
    const isDono  = isImperador(senderId)

    if (!isDono && custo > 0 && saldo < custo) {
        return sock.sendMessage(jid, {
            text: `💰 Essa profissão *${tipo}* custa ${custo} 🪙.\nSeu saldo: ${saldo} 🪙.`
        })
    }

    if (!isDono && custo > 0) {
        moedas[senderId] = saldo - custo
        salvarArquivo('moedas', moedas)
    }

    // atribui profissão
    profissoes[senderId] = profissaoEscolhida
    salvarArquivo('profissoes', profissoes)

    let bonusText = '✅ Profissão gratuita definida.'
    if (profissoesPremium.includes(profissaoEscolhida)) {
        bonusText = '💥 Você ganhará XP triplicado!'
    } else if (profissoesVIP.includes(profissaoEscolhida)) {
        bonusText = '💥 Você ganhará XP triplicado e moedas em dobro!'
    }

    return sock.sendMessage(jid, {
        text: `✅ Profissão definida: *${profissaoEscolhida}* (${tipo}).\n${bonusText}`
    })
}
      // ===== COMANDO .PROFISSOES =====
if (comando === '.profissoes') {
    // Categorias de profissões
    const profissoesGratis = [
        'Memeiro 🤡',
        'Hacker 👨‍💻',
        'Designer 🎨',
        'Trambiqueiro 🕶️',
        'Vendedor de Consórcio 📞',
        'Estudante 🧠'
    ];
    const profissoesPremium = [
        'Influencer 📱',
        'Streamer 🎮',
        'Youtuber 📹',
        'TikToker 🕺',
        'Trader 📈',
        'Empresário 💼',
        'Político 🗳️'
    ];
    const profissoesVIP = [
        'Investidor 💹',
        'Juiz ⚖️',
        'Diplomata 🌐',
        'Fiscal Federal 🕵️',
        'Senador 🏛️',
        'Bancário Internacional 🌍',
        'Milionário Secreto 💰'
    ];

    const textoMenu = `
🛠️ *Profissões Disponíveis*

*Gratuitas* (sem custo)
${profissoesGratis.map(p => `• ${p}`).join('\n')}

*Premium* (custo: 200 🪙)
${profissoesPremium.map(p => `• ${p}`).join('\n')}

*VIP* (custo: 400 🪙)
${profissoesVIP.map(p => `• ${p}`).join('\n')}

Use *.trabalhar <profissão>* para escolher a sua.
`.trim();

    return sock.sendMessage(jid, { text: textoMenu });
}
      // ===== COMANDO .PAGARKICK =====
if (comando.startsWith('.pagarkick')) {
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Esse comando só pode ser usado em grupos.' });
    }

    const metadata = await sock.groupMetadata(jid);
    const participantes = metadata.participants;
    const botIsAdmin = participantes.some(p => p.id === sock.user.id && p.admin);
    const senderIsAdmin = participantes.some(p => p.id === senderId && (p.admin === 'admin' || p.admin === 'superadmin'));

    const mencionados = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
    const alvo = mencionados[0];

    if (!alvo) {
        return sock.sendMessage(jid, { text: '❌ Marque alguém com: *.pagarkick @usuario*' });
    }

    if (alvo === senderId) {
        return sock.sendMessage(jid, { text: '❌ Você não pode se expulsar, bobão.' });
    }

    const alvoIsAdmin = participantes.some(p => p.id === alvo && p.admin);

    if (alvoIsAdmin) {
        return sock.sendMessage(jid, { text: '🚫 Você não pode expulsar um administrador.' });
    }

    const moedas = carregarArquivo('moedas') || {};
    const saldo = moedas[senderId] || 0;
    const isDono = isImperador(senderId);
    const custo = 3500;

    if (!isDono && saldo < custo) {
        return sock.sendMessage(jid, {
            text: `❌ Você precisa de ${custo} moedas. Seu saldo: ${saldo} 🪙`
        });
    }

    if (!isDono) {
        moedas[senderId] -= custo;
        salvarArquivo('moedas', moedas);
    }

    try {
        await sock.groupParticipantsUpdate(jid, [alvo], 'remove');
        const nomeAutor = nomeContato(senderId, jid);
        const nomeAlvo = nomeContato(alvo, jid);

        await sock.sendMessage(jid, {
            text: `💣 *EXPULSO COM SUCESSO!*\n${nomeAutor} usou ${isDono ? 'o poder imperial 👑' : `${custo} moedas`} para expulsar ${nomeAlvo} do grupo.`,
            mentions: [senderId, alvo]
        });
    } catch (err) {
        console.error(err);
        return sock.sendMessage(jid, { text: '❌ Erro ao tentar expulsar o usuário. Talvez o bot não seja admin.' });
    }
}
      // ===== COMANDO .LOJA =====
if (comando === '.loja') {
    const lojaTexto = `
🏪 *LOJA DO IMPÉRIO* 🪙
━━━━━━━━━━━━━━━━━━━━━━━
🛒 Aqui você pode gastar suas moedas imperiais com poder e sabedoria:

🔇 *.pagarmute @usuário* — 850 moedas  
❗ Muta um usuário por 15 minutos.

⚡ *.impulsoxp* — 500 moedas  
❗ Ganha XP em dobro por 6 horas!

🎰 *.apostar [valor]* — variável  
❗ Aposte uma quantia e tenha 50% de chance de dobrar (ou perder tudo!).

🧠 *.meuimpulso*  
❗ Mostra o tempo restante do seu impulso XP.

🚫 *.pagarkick* - 3500 moedas
❗ Bane um membro.

━━━━━━━━━━━━━━━━━━━━━━━
💡 Use suas moedas com sabedoria e mantenha a ordem no Império.
`.trim();

    sock.sendMessage(jid, { text: lojaTexto });
}
      // ===== COMANDO .MEUIMPULSO =====
if (comando === '.meuimpulso') {
    const impulsos = carregarArquivo('impulsos') || {};
    const tempoRestante = impulsos[senderId];

    if (!tempoRestante) {
        return sock.sendMessage(jid, { text: '⚠️ Você não tem nenhum impulso ativo no momento.' });
    }

    const agora = Date.now();
    const diferenca = tempoRestante - agora;

    if (diferenca <= 0) {
        delete impulsos[senderId];
        salvarArquivo('impulsos', impulsos);

        const nome = nomeContato(senderId, jid);
        return sock.sendMessage(jid, {
            text: `🕒 *Impulso expirado!*\n${nome} não está mais recebendo XP em dobro.`,
            mentions: [senderId]
        });
    }

    const horas = Math.floor(diferenca / (1000 * 60 * 60));
    const minutos = Math.floor((diferenca % (1000 * 60 * 60)) / (1000 * 60));
    const segundos = Math.floor((diferenca % (1000 * 60)) / 1000);

    return sock.sendMessage(jid, {
        text: `⚡ Você ainda tem um impulso ativo!\n⏳ Tempo restante: *${horas}h ${minutos}m ${segundos}s*`,
        mentions: [senderId]
    });
}
      // ===== COMANDO IMPULSO =====
      if (comando === '.impulsoxp') {
    const moedas = carregarArquivo('moedas') || {};
    const custo = 500;

    if ((moedas[senderId] || 0) < custo) {
        return sock.sendMessage(jid, {
            text: `❌ Você precisa de ${custo} moedas para ativar o Impulso XP.`
        });
    }

    moedas[senderId] -= custo;
    impulsos[senderId] = Date.now() + 6 * 60 * 60 * 1000; // 6 horas
    salvarArquivo('moedas', moedas);
    salvarArquivo('impulsos', impulsos);

    return sock.sendMessage(jid, {
        text: `⚡ *Impulso de XP ativado!*\nDurante as próximas 6 horas, você ganhará XP em dobro!`
    });
}
      // ===== COMANDO .APOSTAR =====
if (comando.startsWith('.apostar')) {
    const moedas = carregarArquivo('moedas') || {}; // CARREGANDO AQUI COMO NO .pagarmute

    const partes = texto.split(' ');
    const valor = parseInt(partes[1]);

    if (isNaN(valor) || valor <= 0) {
        return sock.sendMessage(jid, { text: '⚠️ Use o comando assim: *.apostar 500*' });
    }

    if (!moedas[senderId]) moedas[senderId] = 0;

    if (moedas[senderId] < valor) {
        return sock.sendMessage(jid, { text: `❌ Você não tem moedas suficientes. Saldo: ${moedas[senderId]} 🪙` });
    }

    // 50% de chance
    const ganhou = Math.random() < 0.5;

    if (ganhou) {
        const premio = valor * 2;
        moedas[senderId] += valor;
        salvarArquivo('moedas', moedas);

        return sock.sendMessage(jid, {
            text: `🎉 Parabéns! Você apostou *${valor}* e ganhou *${valor}* de lucro!\n💰 Novo saldo: *${moedas[senderId]}* 🪙`
        });
    } else {
        moedas[senderId] -= valor;
        salvarArquivo('moedas', moedas);

        return sock.sendMessage(jid, {
            text: `😢 Você perdeu a aposta de *${valor}* moedas.\n💸 Novo saldo: *${moedas[senderId]}* 🪙`
        });
    }
}
      // ===== COMANDO .PAGARMUTE =====
if (comando.startsWith('.pagarmute')) {
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Esse comando só pode ser usado em grupos.' });
    }

    const moedas = carregarArquivo('moedas') || {}; // 👈 AQUI Ó
    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;

    if (!mentioned || mentioned.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Uso correto: *.pagarmute @usuario*' });
    }

    const alvo = mentioned[0];
    const saldoAtual = moedas[senderId] || 0;
    const custo = 850;

    if (senderId !== imperadorNumero && saldoAtual < custo) {
        return sock.sendMessage(jid, { 
            text: `❌ Você precisa de pelo menos ${custo} moedas para mutar alguém. Seu saldo: ${saldoAtual} 🪙` 
        });
    }

    const mutados = carregarArquivo('mutados') || {};
    if (!mutados[jid]) mutados[jid] = [];

    if (mutados[jid].includes(alvo)) {
        return sock.sendMessage(jid, { text: `⚠️ O usuário já está mutado.` });
    }

    if (senderId !== imperadorNumero) {
        moedas[senderId] -= custo;
        salvarArquivo('moedas', moedas);
    }

    mutados[jid].push(alvo);
    salvarArquivo('mutados', mutados);

    const nomePagador = nomeContato(senderId, jid);
    const nomeAlvo = nomeContato(alvo, jid);

    sock.sendMessage(jid, {
        text: `💸 *Pagamento realizado com sucesso!*\n\n👤 ${nomePagador} mutou ${nomeAlvo} por *15 minutos*.\n\n🔇 O usuário foi silenciado temporariamente.`,
        mentions: [alvo, senderId]
    });

    // ⏳ Remove mute após 15 minutos
    setTimeout(() => {
        const mutadosAtual = carregarArquivo('mutados') || {};
        if (mutadosAtual[jid]) {
            mutadosAtual[jid] = mutadosAtual[jid].filter(id => id !== alvo);
            salvarArquivo('mutados', mutadosAtual);
            sock.sendMessage(jid, {
                text: `🔊 ${nomeAlvo} foi desmutado automaticamente após 15 minutos.`,
                mentions: [alvo]
            });
        }
    }, 15 * 60 * 1000); // 15 minutos
}
      // ===== COMANDO ZUEIRA =====
      if (comando === '.mnzueira') {
    const menu = `
🎭 *MENU DE ZUEIRA & INTERAÇÃO*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• 💍 .fiel — Teste de fidelidade
• 🗣️ .fofoca — Fofoca dos mais ativos
• 🎯 .analise — Análise da atividade *(ADM)*
• 🧠 .gpt <pergunta> — Pergunte ao ChatGPT
• 🦅 .fascista
• ☭ .comunista
• 卐 .nazista
• 🌹 .socialista
• ➡️ .direita
• ⬅️ .esquerda
• 🔄 .centro
• 🔥➡️ .extdireita
• 🔥⬅️ .extesquerda
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`.trim();
    return sock.sendMessage(jid, { text: menu });
}
      // ===== COMANDO ECONOMIA =====
if (comando === '.mneconomia') {
    const menu = `
💠 *MENU DE ECONOMIA IMPERIAL*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• 💰 .saldo — Mostra seu saldo
• 🏦 .rankmoedas — Ranking dos mais ricos
• 💸 .send @ <valor> — Envia moedas para outro cidadão
• 🎰 .apostar <valor> — Aposte moedas com risco/recompensa
• 🛒 .loja — Itens disponíveis para compra
• ⚡ .impulsoxp — Compra impulso de XP (6h)
• ⏱️ .meuimpulso — Ver impulso ativo
• 💎 .pagarmute @ — Mutar outro por 15min com moedas

👑 *ADMINISTRAÇÃO IMPERIAL*
• 🏛️ .imposto — Cobra imposto para o Tesouro *(Imperador)*
• 📦 .tesouro — Mostra o Tesouro Imperial
• 🎉 .evento <valor> — Distribui moedas do Tesouro *(Imperador)*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`.trim();

    return sock.sendMessage(jid, { text: menu });
}
      // ===== COMANDO .MUTAR =====
if (comando.startsWith('.mutar')) {
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Esse comando só pode ser usado em grupos.' });
    }

    const metadata = await sock.groupMetadata(jid);
    const senderIsAdmin = metadata.participants.some(p => p.id === senderId && (p.admin === 'admin' || p.admin === 'superadmin'));
    if (!senderIsAdmin) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas administradores podem usar esse comando.' });
    }

    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Uso correto: *.mutar @usuario*' });
    }

    const mutados = carregarArquivo('mutados') || {};
    if (!mutados[jid]) mutados[jid] = [];

    mentioned.forEach(id => {
        if (!mutados[jid].includes(id)) mutados[jid].push(id);
    });

    salvarArquivo('mutados', mutados);

    return sock.sendMessage(jid, {
        text: `🔇 Os seguintes usuários foram *mutados* e terão suas mensagens apagadas:\n${mentioned.map(u => `@${u.split('@')[0]}`).join(', ')}`,
        mentions: mentioned
    });
}

// ===== COMANDO .DESMUTAR =====
if (comando.startsWith('.desmutar')) {
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Esse comando só pode ser usado em grupos.' });
    }

    const metadata = await sock.groupMetadata(jid);
    const senderIsAdmin = metadata.participants.some(p => p.id === senderId && (p.admin === 'admin' || p.admin === 'superadmin'));
    if (!senderIsAdmin) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas administradores podem usar esse comando.' });
    }

    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Uso correto: *.desmutar @usuario*' });
    }

    const mutados = carregarArquivo('mutados') || {};
    if (!mutados[jid]) mutados[jid] = [];

    mutados[jid] = mutados[jid].filter(id => !mentioned.includes(id));
    salvarArquivo('mutados', mutados);

    return sock.sendMessage(jid, {
        text: `🔊 Os seguintes usuários foram *desmutados* e poderão falar normalmente:\n${mentioned.map(u => `@${u.split('@')[0]}`).join(', ')}`,
        mentions: mentioned
    });
}
      // ===== SISTEMA DE LEVEL =====
let xp = carregarArquivo('xp') || {};
let contadorXP = carregarArquivo('contadorXP') || {};

function getPatente(level) {
    if (level < 5) return "⚪ Recruta";
    if (level < 10) return "🛡️ Soldado Auxiliar";
    if (level < 15) return "⚔️ Legionário Novato";
    if (level < 20) return "⚔️ Legionário Veterano";
    if (level < 25) return "🛡️ Centurião Expediente";
    if (level < 30) return "🛡️ Centurião Experiente";
    if (level < 35) return "🛡️ Centurião Mestre";
    if (level < 40) return "🏛️ Tribuno Novato";
    if (level < 45) return "🏛️ Tribuno de Guerra";
    if (level < 50) return "🏛️ Tribuno Supremo";
    if (level < 60) return "🏛️ Senador Influente";
    if (level < 70) return "🏛️ Protetor do Senado";
    if (level < 80) return "👑 Cônsul Imperial";
    if (level < 90) return "⚔️🔥 General Supremo";
    if (level < 100) return "👑🔥 Guardião da Coroa";
    if (level < 150) return "🏛️ Protetor Supremo";
    if (level < 200) return "⚡ Herói do Império";
    if (level < 250) return "🌌 Lenda Eterna";
    return "👑🔥 Imperador Supremo";
}

function getTituloHonra(level) {
    if (level < 10) return "🌱 Novato em Ascensão";
    if (level < 30) return "⚔️ Guerreiro Reconhecido";
    if (level < 60) return "🏛️ Pilar do Senado";
    if (level < 100) return "🔥 Lenda do Coliseu";
    if (level < 200) return "🌌 Guardião da História";
    return "👑 Glória Eterna do Império";
}

function getMedalha(level) {
    if (level < 20) return "🥉";
    if (level < 50) return "🥈";
    if (level < 100) return "🥇";
    if (level < 200) return "🏆";
    return "👑";
}
      // Sistema de ganho de XP
const usuarioXP = senderId;
if (!contadorXP[usuarioXP]) contadorXP[usuarioXP] = 0;
if (!xp[usuarioXP]) xp[usuarioXP] = { xp: 0, level: 1 };

contadorXP[usuarioXP]++;

// Verifica se tem impulso de XP ativo
const agora = Date.now();
const impulsoAtivo = impulsos[usuarioXP] && impulsos[usuarioXP] > agora;

// Verifica se o usuário tem profissão
const profissoes = carregarArquivo('profissoes') || {};
const temProfissao = !!profissoes[usuarioXP];

const baseXP = impulsoAtivo ? 30 : 15;

// 1) Primeiro aplica profissão (se tiver)
let xpPorCiclo = temProfissao ? baseXP * 3 : baseXP;

// 2) Depois aplica o multiplicador imperial (3x em cima do que já ficou)
if (senderId === imperadorNumero) {
  xpPorCiclo *= 3;
}
if (contadorXP[usuarioXP] >= 5) { // 5 mensagens = XP
    xp[usuarioXP].xp += xpPorCiclo;
    contadorXP[usuarioXP] = 0;

    let levelAntigo = xp[usuarioXP].level;
    let xpAntigo = xp[usuarioXP].xp;
    let xpNecessario = levelAntigo * 50;
    let patenteAntiga = getPatente(levelAntigo);

    while (xp[usuarioXP].xp >= xpNecessario) {
        xp[usuarioXP].xp -= xpNecessario;
        xp[usuarioXP].level++;
        xpNecessario = xp[usuarioXP].level * 50;
    }

    let levelNovo = xp[usuarioXP].level;
    let novaPatente = getPatente(levelNovo);

    if (levelNovo > levelAntigo) {
        const nome = nomeContato(senderId, jid);
        const aviso = (patenteAntiga !== novaPatente)
            ? `🎖️ *PROMOÇÃO NO IMPÉRIO!*\n👤 ${nome}\n📈 Subiu de *${patenteAntiga}* para *${novaPatente}*\n🔼 Nível: ${levelAntigo} ➜ ${levelNovo}\n💠 XP atual: ${xp[usuarioXP].xp} / ${xpNecessario}`
            : `🆙 *${nome} subiu para o nível ${levelNovo}!* 🎉\n💠 XP: ${xp[usuarioXP].xp} / ${xpNecessario}`;
        sock.sendMessage(jid, { text: aviso });
    }

    salvarArquivo('xp', xp);
    salvarArquivo('contadorXP', contadorXP);
} else {
    salvarArquivo('contadorXP', contadorXP);
}
      // ===== COMANDO .LEVEL =====
if (comando === '.level') {
    // Garantir que os dados do usuário estejam válidos
    if (!xp[senderId] || typeof xp[senderId].xp !== 'number' || typeof xp[senderId].level !== 'number') {
        xp[senderId] = { xp: 0, level: 1 };
        salvarArquivo('xp', xp);
    }

    const usuario = xp[senderId];
    const nivel = usuario.level;
    const xpAtual = usuario.xp;
    const xpNecessario = nivel * 50;
    const porcentagem = Math.floor((xpAtual / xpNecessario) * 10);
    const barra = '▰'.repeat(porcentagem) + '▱'.repeat(10 - porcentagem);
    const patente = getPatente(nivel);
    const tituloHonra = getTituloHonra(nivel);
    const medalha = getMedalha(nivel);
    const nome = nomeContato(senderId, jid);

    // Filtrar apenas dados válidos antes de ordenar
    const rankingGlobal = Object.entries(xp)
        .filter(([, dados]) => dados && typeof dados.level === 'number' && typeof dados.xp === 'number')
        .sort(([, a], [, b]) => (b.level * 50 + b.xp) - (a.level * 50 + a.xp))
        .map(([id]) => id);

    const posicao = rankingGlobal.indexOf(senderId) + 1;

    // ===== 🏆 CONQUISTAS AUTOMÁTICAS POR LEVEL =====
    if (nivel >= 10)  adicionarConquista(senderId, 'Primeiros Passos 🥾');
    if (nivel >= 50)  adicionarConquista(senderId, 'Veterano Imperial 🎖️');
    if (nivel >= 100) adicionarConquista(senderId, 'Lenda Viva do Império 👑');
    if (nivel >= 150) adicionarConquista(senderId, 'Semideus da Glória 💫');
    if (nivel >= 250) adicionarConquista(senderId, 'Divindade Suprema ⚡');

    // ===== Carrega e exibe conquistas do usuário =====
    const conquistasData = carregarArquivo('conquistas') || {};
    const minhasConqs = conquistasData[senderId] || [];
    const limiteMostrar = 6; // mostra no máx 6 pra não poluir
    const listaConqs = minhasConqs.slice(0, limiteMostrar).map(c => `• ${c}`).join('\n') || '— nenhuma ainda.';
    const maisTxt = minhasConqs.length > limiteMostrar
        ? `\n…e mais ${minhasConqs.length - limiteMostrar}.`
        : '';

    const resposta = `
🏛️👑 *CARTÃO DE LEVEL IMPERIAL* 👑🏛️
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👤 *Cidadão:* ${nome}
🎖️ *Patente:* ${patente} ${medalha}
🏅 *Título de Honra:* ${tituloHonra}

📊 *Level:* ${nivel}   |   🌍 *Rank Global:* #${posicao}
💠 *XP:* ${xpAtual} / ${xpNecessario}
${barra}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏅 *Conquistas* (${minhasConqs.length})
${listaConqs}${maisTxt}

ℹ️ Use *.conq* para ver todas e *.proxconqu* para saber as próximas.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚔️ Continue sua jornada rumo à glória do Império!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`.trim();

    sock.sendMessage(jid, { text: resposta });
}
      // ===== TESOURO IMPERIAL POR GRUPO =====
let tesouro = carregarArquivo('tesouro') || {};

// Garante que o tesouro do grupo existe
if (!tesouro[jid]) tesouro[jid] = 0;

// ===== COMANDO .IMPOSTO =====
if (comando === '.imposto') {
    if (senderId !== imperadorNumero) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador Supremo pode decretar impostos.' });
    }

    const moedas = carregarArquivo('moedas') || {};
    let totalArrecadado = 0;

    // Calcula imposto de 5% para cada membro do grupo
    for (let id in moedas) {
        let saldo = moedas[id];
        if (saldo > 0) {
            let imposto = Math.floor(saldo * 0.05); // 5%
            moedas[id] -= imposto;
            totalArrecadado += imposto;
        }
    }

    // Atualiza tesouro do grupo
    tesouro[jid] += totalArrecadado;

    salvarArquivo('moedas', moedas);
    salvarArquivo('tesouro', tesouro);

    sock.sendMessage(jid, {
        text: `🏛️ O Imperador Supremo Joseph decretou imposto imperial de 5%\n\n💰 Total arrecadado: *${totalArrecadado} moedas* 🪙\n📦 Tesouro Imperial do grupo: *${tesouro[jid]} moedas* 🪙\n⚔️ Longa vida ao Império!`
    });
}

// ===== COMANDO .TESOURO =====
if (comando === '.tesouro') {
    if (!tesouro[jid]) tesouro[jid] = 0;

    sock.sendMessage(jid, {
        text: `🏛️ *TESOURO IMPERIAL*\n💰 Saldo atual no grupo: *${tesouro[jid]} moedas* 🪙\n⚔️ Usado para glória e manutenção do Império!`
    });
}
      // ===== COMANDO .EVENTO =====
if (comando.startsWith('.evento')) {
    if (senderId !== imperadorNumero) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador Supremo pode convocar eventos!' });
    }

    const valor = parseInt(comando.split(' ')[1]);
    if (isNaN(valor) || valor <= 0) {
        return sock.sendMessage(jid, { text: '⚠️ Use: .evento <quantidade de moedas para distribuir>' });
    }

    let tesouro = carregarArquivo('tesouro') || {};
    if (!tesouro[jid]) tesouro[jid] = 0;

    if (tesouro[jid] < valor) {
        return sock.sendMessage(jid, { text: `⚠️ O tesouro não tem moedas suficientes! Saldo atual: ${tesouro[jid]} 🪙` });
    }

    const moedas = carregarArquivo('moedas') || {};
    const membrosAtivos = Object.keys(moedas).filter(id => moedas[id] >= 0);

    if (membrosAtivos.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Nenhum membro ativo para receber as moedas.' });
    }

    const valorPorMembro = Math.floor(valor / membrosAtivos.length);

    // Checa valor mínimo
    if (valorPorMembro < 1) {
        return sock.sendMessage(jid, {
            text: `⚠️ O valor do evento é muito baixo para ${membrosAtivos.length} membros.\n💡 Sugestão: arrecade mais moedas com o .imposto`
        });
    }

    // Deduz do tesouro
    tesouro[jid] -= valor;
    salvarArquivo('tesouro', tesouro);

    // Distribui moedas
    membrosAtivos.forEach(id => {
        moedas[id] += valorPorMembro;
    });

    salvarArquivo('moedas', moedas);

    const msgEvento = `
🏛️🎉 *EVENTO IMPERIAL*
────────────────────────
👑 O Imperador Supremo Joseph ordenou um evento especial!
📦 *${valor} moedas* foram retiradas do Tesouro Imperial.
💰 Cada cidadão ativo recebeu *${valorPorMembro} moedas*.
────────────────────────
⚔️ O Império prospera sob ordem e glória!
    `.trim();

    sock.sendMessage(jid, { text: msgEvento });
}
      // ===== COMANDO .SEND =====
if (comando.startsWith('.send')) {
    const moedas = carregarArquivo('moedas') || {}; // Carrega moedas como no rankmoedas
    const partes = comando.split(' ');
    const mencionados = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;

    // Verifica se mencionou alguém
    if (!mencionados || mencionados.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Use: .send @fulano <valor>' });
    }

    const destinatarioId = mencionados[0];
    const remetenteId = senderId;
    const valor = parseInt(partes[2]);

    // Verifica valor válido
    if (isNaN(valor) || valor <= 0) {
        return sock.sendMessage(jid, { text: '⚠️ Informe um valor válido. Ex: .send @fulano 10' });
    }

    // Verifica saldo suficiente
    if (!moedas[remetenteId] || moedas[remetenteId] < valor) {
        return sock.sendMessage(jid, { text: '⚠️ Você não tem moedas suficientes para essa transação.' });
    }

    // Garante que o destinatário exista no registro
    if (!moedas[destinatarioId]) moedas[destinatarioId] = 0;

    // Transfere as moedas
    moedas[remetenteId] -= valor;
    moedas[destinatarioId] += valor;

    // Salva as alterações
    salvarArquivo('moedas', moedas);

    // Nomes
    let nomeRemetente = nomeContato(remetenteId, jid);
    let nomeDestinatario = nomeContato(destinatarioId, jid);

    // Se não achar nome
    if (!nomeRemetente || nomeRemetente.includes('@g.us')) nomeRemetente = `+${remetenteId.split('@')[0]}`;
    if (!nomeDestinatario || nomeDestinatario.includes('@g.us')) nomeDestinatario = `+${destinatarioId.split('@')[0]}`;

    // Mensagem de confirmação
    return sock.sendMessage(jid, {
        text: `💸 *TRANSFERÊNCIA IMPERIAL CONCLUÍDA*\n─────────────────────\n👑 *De:* ${nomeRemetente}\n📤 *Para:* ${nomeDestinatario}\n🪙 *Valor:* ${valor} moedas\n─────────────────────\n⚔️ O ouro muda de mãos, mas o Império continua forte!`
    });
}
      
      // ===== COMANDO .RANKMOEDAS =====
if (comando === '.rankcoin') {
    const moedas = carregarArquivo('moedas') || {};

    const rankMoedas = Object.entries(moedas)
        .filter(([id, saldo]) => saldo > 0)  
        .map(([id, saldo]) => {
            let nome = nomeContato(id, jid);

            // Se não achar nome e não for número válido, ignora
            if (!nome || nome.includes('@g.us')) return null;

            // Se não achar nome, tenta pegar o número
            if (nome === id || !nome.trim()) {
                const numero = id.split('@')[0];
                nome = `+${numero}`;
            }

            return { id, nome, saldo };
        })
        .filter(user => user !== null) // remove os inválidos
        .sort((a, b) => b.saldo - a.saldo) 
        .slice(0, 10);

    if (rankMoedas.length === 0) {
        return sock.sendMessage(jid, {
            text: '💰 *Ninguém possui moedas suficientes para entrar no ranking.*'
        });
    }

    let rankTexto = '💰 *RANKING DOS MAIS RICOS DO IMPÉRIO* 💰\n──────────────────────\n';

    rankMoedas.forEach((user, index) => {
        rankTexto += `*${index + 1}. ${user.nome}* — ${user.saldo} moedas 🪙\n`;
    });

    sock.sendMessage(jid, { text: rankTexto });
}
      // ===== SISTEMA DE MOEDAS =====
      const usuarioId = senderId;

// Garante que existam entradas para este usuário
if (!contagemMensagens[usuarioId]) contagemMensagens[usuarioId] = 0;
if (!moedas[usuarioId]) moedas[usuarioId] = 0;

// Conta mais uma mensagem
contagemMensagens[usuarioId]++;

// Profissões VIP dão bônus de moedas
const profissoesVIP = [
  'investidor', 'juiz', 'diplomata', 'fiscal federal',
  'senador', 'bancário internacional', 'milionário secreto'
];
const profissaoUser = profissoes[usuarioId];

// O Imperador nunca paga — só ganha o base
const isDono = isImperador(usuarioId);

// A cada 5 mensagens, distribui moedas
if (contagemMensagens[usuarioId] >= 5) {
  const baseMoedas = 10;
  // VIP ganha o dobro, Imperador só o base
  const ganho = isDono
    ? baseMoedas
    : profissoesVIP.includes(profissaoUser)
      ? baseMoedas * 2
      : baseMoedas;

  moedas[usuarioId] += ganho;
  contagemMensagens[usuarioId] = 0;

  salvarArquivo('moedas', moedas);
  salvarArquivo('contagemMensagens', contagemMensagens);
} else {
  // Só atualiza o contador
  salvarArquivo('contagemMensagens', contagemMensagens);
}
      // ===== COMANDO .SALDO =====
if (comando === '.saldo') {
    const saldo = moedas[senderId] || 0;
    const nome = nomeContato(senderId, jid);

    // Definir título de riqueza
    let tituloRiqueza;
    if (senderId === imperadorNumero) {
        tituloRiqueza = "👑 *Imperador Supremo do Império Romano* 👑";
    } else if (saldo < 20) {
        tituloRiqueza = "🪙 *Miserável do Subúrbio Imperial*";
    } else if (saldo < 50) {
        tituloRiqueza = "🏚️ *Mercador Modesto*";
    } else if (saldo < 100) {
        tituloRiqueza = "🏛️ *Comerciante Respeitável*";
    } else if (saldo < 200) {
        tituloRiqueza = "💰 *Magnata das Colônias*";
    } else {
        tituloRiqueza = "🔥 *Tesouro Vivo do Império*";
    }

    const resposta = `
🪙 *SALDO IMPERIAL* 🪙
────────────────────────
👤 *Cidadão:* ${nome}
${tituloRiqueza}
💰 *Moedas:* ${saldo} 🪙
────────────────────────
⚔️ Continue ativo para acumular mais riquezas e subir no ranking do Império!
`.trim();

    sock.sendMessage(jid, { text: resposta });
}
      // ===== COMANDO BCTLARGA =====
if (comando.startsWith('.bctlarga')) {
    function gerarPorcentagem() {
        return Math.floor(Math.random() * 101);
    }

    function frasePorcentagemBct(porcentagem) {
        if (porcentagem <= 20) {
            return `apertadinha ainda... nível Mia Khalifa 😏`;
        } else if (porcentagem <= 40) {
            return `mais rodada que pneu de caminhão, pqp`;
        } else if (porcentagem <= 60) {
            return `Acho que um poço não é tão fundo assim, Deus me livre`;
        } else if (porcentagem <= 80) {
            return `LARGA IGUAL A BR-101... passa carreta, ônibus, buzão escolar e os krl 🛣️`;
        } else {
            return `MAIS ARROMBADA QUE UMA PEDREIRA! Essa daí tem um buraco negro na bct 💀`;
        }
    }

    const porcentagem = gerarPorcentagem();
    const frase = frasePorcentagemBct(porcentagem);

    // Verifica menção
    if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
        const mencionados = msg.message.extendedTextMessage.contextInfo.mentionedJid;
        mencionados.forEach(m => {
            sock.sendMessage(jid, {
                text: `🍑 @${m.split('@')[0]} está ${porcentagem}% ${frase}!`,
                mentions: [m]
            });
        });
    } else {
        sock.sendMessage(jid, {
            text: `🍑 @${senderId.split('@')[0]}, você está ${porcentagem}% ${frase}!`,
            mentions: [senderId]
        });
    }
}
      // ===== FUNÇÃO DE PORCENTAGEM + FRASE PERSONALIZADA =====
function gerarPorcentagem() {
    return Math.floor(Math.random() * 101);
}

function frasePorcentagem(porcentagem, titulo) {
    if (porcentagem <= 20) {
        return `😌 Quase nada *${titulo.toUpperCase()}*  
━━━━━━━━━━━━━━━  
📊 Nível: ${porcentagem}%  
💬 Observação: Nem fede, nem cheira`;
    } else if (porcentagem <= 40) {
        return `😉 Um pouco *${titulo.toUpperCase()}*  
━━━━━━━━━━━━━━━  
📊 Nível: ${porcentagem}%  
💬 Observação: Tá na área, mas bem leve`;
    } else if (porcentagem <= 60) {
        return `👀 Moderadamente *${titulo.toUpperCase()}*  
━━━━━━━━━━━━━━━  
📊 Nível: ${porcentagem}%  
💬 Observação: Tem umas ideias suspeitas`;
    } else if (porcentagem <= 80) {
        return `🚨 Bem *${titulo.toUpperCase()}*  
━━━━━━━━━━━━━━━  
📊 Nível: ${porcentagem}%  
💬 Observação: Já começa a chamar atenção`;
    } else {
        return `🔥🚨 EXTREMAMENTE *${titulo.toUpperCase()}*  
━━━━━━━━━━━━━━━  
📊 Nível: ${porcentagem}%  
💬 Observação: Nível ABSURDO!`;
    }
}

function comandoZoeira(tipo, emoji, titulo) {
    return async (jid, senderId, msg, sock) => {
        const porcentagem = gerarPorcentagem();
        const frase = frasePorcentagem(porcentagem, titulo);

        // Verifica menção
        if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
            const mencionados = msg.message.extendedTextMessage.contextInfo.mentionedJid;
            mencionados.forEach(m => {
                const nome = nomeContato(m, jid);
                sock.sendMessage(jid, {
                    text: `${emoji} *${nome}*\n${frase}`
                });
            });
        } else {
            const nomeAutor = nomeContato(senderId, jid);
            sock.sendMessage(jid, {
                text: `${emoji} *${nomeAutor}*\n${frase}`
            });
        }
    };
}

// ===== COMANDOS POLÍTICOS =====
if (comando.startsWith('.fascista')) await comandoZoeira('fascista', '🚩', 'fascista')(jid, senderId, msg, sock);
if (comando.startsWith('.comunista')) await comandoZoeira('comunista', '☭', 'comunista')(jid, senderId, msg, sock);
if (comando.startsWith('.nazista')) await comandoZoeira('nazista', '卐', 'nazista')(jid, senderId, msg, sock);
if (comando.startsWith('.socialista')) await comandoZoeira('socialista', '🌹', 'socialista')(jid, senderId, msg, sock);

      // ===== COMANDO CLIMA (AccuWeather) =====
if (comando.startsWith('.clima')) {
    const axios = require('axios');
    const apiKey = 'm1r92nVBkDA7SRKHajM2vhGyJfAzmvB0'; // tua API do AccuWeather
    const cidade = comando.split(' ').slice(1).join(' ');

    if (!cidade) {
        return sock.sendMessage(jid, { text: '⚠️ Use: .clima <cidade>' });
    }

    try {
        // 🔍 Buscar LocationKey pela cidade
        const autoUrl = `http://dataservice.accuweather.com/locations/v1/cities/autocomplete?apikey=${apiKey}&q=${encodeURIComponent(cidade)}&language=pt-BR`;
        const autoRes = await axios.get(autoUrl);

        if (!autoRes.data || autoRes.data.length === 0) {
            return sock.sendMessage(jid, { text: `⚠️ Não encontrei nenhuma cidade chamada "${cidade}".` });
        }

        const location = autoRes.data[0];
        const locationKey = location.Key;
        const nomeCidade = `${location.LocalizedName}, ${location.Country.LocalizedName}`;
        const bandeira = location.Country.ID ? `🇨🇭`.replace(/🇨🇭/, location.Country.ID.toUpperCase().replace(/./g, char => String.fromCodePoint(0x1F1E6 - 65 + char.charCodeAt(0)))) : '';

        // 🌡️ Pegar clima atual
        const climaAtualUrl = `http://dataservice.accuweather.com/currentconditions/v1/${locationKey}?apikey=${apiKey}&language=pt-BR&details=true`;
        const climaRes = await axios.get(climaAtualUrl);
        const clima = climaRes.data[0];

        const temp = clima.Temperature.Metric.Value;
        const climaDesc = clima.WeatherText;
        const umidade = clima.RelativeHumidity;
        const vento = clima.Wind.Speed.Metric.Value;

        // 📅 Pegar previsão de 5 dias
        const previsaoUrl = `http://dataservice.accuweather.com/forecasts/v1/daily/5day/${locationKey}?apikey=${apiKey}&language=pt-BR&metric=true`;
        const previsaoRes = await axios.get(previsaoUrl);
        const dias = previsaoRes.data.DailyForecasts;

        // Função para escolher emoji do clima
        const getEmojiClima = (descricao) => {
            const descLower = descricao.toLowerCase();
            if (descLower.includes('sol') || descLower.includes('limpo')) return '☀️';
            if (descLower.includes('nuvem')) return '☁️';
            if (descLower.includes('chuva')) return '🌧️';
            if (descLower.includes('trovoada') || descLower.includes('tempestade')) return '⛈️';
            if (descLower.includes('neve')) return '❄️';
            if (descLower.includes('neblina') || descLower.includes('névoa')) return '🌫️';
            return '🌤️';
        };

        let previsaoTxt = '';
        dias.slice(0, 5).forEach(d => {
            const data = new Date(d.Date);
            const diaSemana = data.toLocaleDateString('pt-BR', { weekday: 'short' });
            const minima = d.Temperature.Minimum.Value;
            const maxima = d.Temperature.Maximum.Value;
            const descricao = d.Day.IconPhrase;
            const emojiClima = getEmojiClima(descricao);

            previsaoTxt += `${emojiClima} ${diaSemana} (${data.getDate()}/${data.getMonth() + 1}): ${minima}°C - ${maxima}°C — ${descricao}\n`;
        });

        // 📝 Montar mensagem final
        const resposta = `
${bandeira} *Clima em ${nomeCidade}*
━━━━━━━━━━━━━━━━━━━━━━
🌡️ *Temperatura:* ${temp}°C
💧 *Umidade:* ${umidade}%
💨 *Vento:* ${vento} km/h
☁️ *Condição:* ${climaDesc}

📊 *Previsão para 5 dias:*
${previsaoTxt}
━━━━━━━━━━━━━━━━━━━━━━
        `.trim();

        return sock.sendMessage(jid, { text: resposta });

    } catch (err) {
        console.error(err);
        return sock.sendMessage(jid, { text: '⚠️ Não foi possível obter o clima. Verifique a cidade ou tente novamente mais tarde.' });
    }
}
      // ===== ANÁLISE AVANÇADA =====
if (comando === '.analise') {
    if (!relatorioData[jid] || !relatorioData[jid].mensagens || relatorioData[jid].mensagens.length < 20) {
        return sock.sendMessage(jid, { text: '⚠️ Poucos dados para gerar análise avançada.' });
    }

    const mensagens = relatorioData[jid].mensagens;
    const metadata = await sock.groupMetadata(jid);

    // 📊 Mensagens totais e média diária
    const totalMensagens = mensagens.length;
    const diasAtivos = new Set(mensagens.map(m => 
        new Date(m.timestamp).toLocaleDateString('pt-BR')
    ));
    const mediaDiaria = (totalMensagens / diasAtivos.size).toFixed(1);

    // 📅 Dia da semana mais ativo
    const diasSemana = {};
    mensagens.forEach(m => {
        const dia = new Date(m.timestamp).toLocaleDateString('pt-BR', { weekday: 'long' });
        diasSemana[dia] = (diasSemana[dia] || 0) + 1;
    });
    const diaMaisAtivo = Object.entries(diasSemana).sort((a, b) => b[1] - a[1])[0][0];

    // ⏳ Horário de pico e horário morto
    const horarios = {};
    mensagens.forEach(m => {
        const hora = new Date(m.timestamp).getHours();
        horarios[hora] = (horarios[hora] || 0) + 1;
    });
    const pico = Object.entries(horarios).sort((a, b) => b[1] - a[1])[0][0];
    const morto = Object.entries(horarios).sort((a, b) => a[1] - b[1])[0][0];

    // 🚀 Membros em ascensão e 🛡️ sumindo
    const ultimaSemana = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const atividadeRecente = {};
    const atividadeAntiga = {};
    mensagens.forEach(m => {
        if (m.timestamp >= ultimaSemana) {
            atividadeRecente[m.autor] = (atividadeRecente[m.autor] || 0) + 1;
        } else {
            atividadeAntiga[m.autor] = (atividadeAntiga[m.autor] || 0) + 1;
        }
    });

    const ascensao = Object.entries(atividadeRecente)
        .filter(([id, qtd]) => qtd > (atividadeAntiga[id] || 0))
        .sort((a, b) => (b[1] - (atividadeAntiga[b[0]] || 0)) - (a[1] - (atividadeAntiga[a[0]] || 0)))
        .slice(0, 3)
        .map(([id]) => nomeContato(id, jid, metadata));

    const sumindo = Object.entries(atividadeAntiga)
        .filter(([id, qtd]) => (atividadeRecente[id] || 0) < qtd / 2)
        .sort((a, b) => (a[1] - (atividadeRecente[a[0]] || 0)) - (b[1] - (atividadeRecente[b[0]] || 0)))
        .slice(0, 3)
        .map(([id]) => nomeContato(id, jid, metadata));

    // 👑 Engajamento dos ADMs
    const admins = metadata.participants.filter(p => p.admin);
    const atividadeADM = admins.map(a => {
        const qtdMsgs = mensagens.filter(m => m.autor === a.id).length;
        return { nome: nomeContato(a.id, jid, metadata), msgs: qtdMsgs };
    }).sort((a, b) => b.msgs - a.msgs);

    // 🔥 Horas mais prováveis de treta (maior pico por hora)
    const horasTreta = Object.entries(horarios)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([h]) => `${h}h`);

    const texto = `
📊 *ANÁLISE AVANÇADA DO GRUPO*
━━━━━━━━━━━━━━━━━━━━
💬 *Mensagens totais:* ${totalMensagens}
📅 *Média diária:* ${mediaDiaria} msgs/dia
🗓️ *Dia mais ativo:* ${diaMaisAtivo}

⏳ *Horário de pico:* ${pico}h
😴 *Horário morto:* ${morto}h

🚀 *Em ascensão:* ${ascensao.join(', ') || 'Ninguém'}
🛡️ *Em queda:* ${sumindo.join(', ') || 'Ninguém'}

👑 *Engajamento ADMs:*
${atividadeADM.map(a => `• ${a.nome}: ${a.msgs} msgs`).join('\n')}

🔥 *Horários de treta:* ${horasTreta.join(', ')}
━━━━━━━━━━━━━━━━━━━━
📢 Continue ativo e mantenha a glória do Império!
`.trim();

    return sock.sendMessage(jid, { text: texto });
}
      // ===== COMANDO SUMMON (Adicionar membro) =====
if (comando.startsWith('.summon')) {
    // Verifica se é grupo
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Esse comando só pode ser usado em grupos.' });
    }

    // Garante que o remetente seja ADM
    const metadata = await sock.groupMetadata(jid);
    const senderIsAdmin = metadata.participants.some(p => p.id === senderId && (p.admin === 'admin' || p.admin === 'superadmin'));
    if (!senderIsAdmin) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas administradores podem usar esse comando.' });
    }

    // Pega número digitado
    const numero = comando.split(' ')[1];
    if (!numero || !/^\d+$/.test(numero)) {
        return sock.sendMessage(jid, { text: '⚠️ Uso correto: *.summon 5511999999999*' });
    }

    const numeroCompleto = `${numero}@s.whatsapp.net`;

    // Executa adição
    try {
        await sock.groupParticipantsUpdate(jid, [numeroCompleto], 'add');
        await sock.sendMessage(jid, {
            text: `✅ Usuário adicionado com sucesso!\n@${numero}`,
            mentions: [numeroCompleto]
        });
    } catch (err) {
        console.error(err);
        return sock.sendMessage(jid, { text: '❌ Erro ao tentar adicionar o usuário.' });
    }
}
      // ===== COMANDO BAN (Expulsar membro) =====
if (comando.startsWith('.ban')) {
    // Verifica se é grupo
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ Esse comando só pode ser usado em grupos.' });
    }

    // Garante que o remetente seja ADM (você já é)
    const metadata = await sock.groupMetadata(jid);
    const senderIsAdmin = metadata.participants.some(p => p.id === senderId && (p.admin === 'admin' || p.admin === 'superadmin'));
    if (!senderIsAdmin) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas administradores podem usar esse comando.' });
    }

    // Pega usuário mencionado
    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Uso correto: *.ban @usuario*' });
    }

    // Executa banimento
    try {
        await sock.groupParticipantsUpdate(jid, mentioned, 'remove');
        await sock.sendMessage(jid, {
            text: `🚫 Usuário banido com sucesso!\n${mentioned.map(u => `@${u.split('@')[0]}`).join(', ')}`,
            mentions: mentioned
        });
    } catch (err) {
        console.error(err);
        return sock.sendMessage(jid, { text: '❌ Erro ao tentar banir o usuário.' });
    }
}
      // ===== RESET RELATÓRIO =====
if (comando === '.resetrelatorio') {
    // Só o Imperador pode usar
    if (!isImperador(senderId)) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode resetar o relatório.' });
    }

    // Reseta o relatório do grupo atual
    relatorioData[jid] = { mensagens: [] };
    salvarArquivo('relatorio', relatorioData);

    return sock.sendMessage(jid, { 
        text: '🗑️ O relatório deste grupo foi resetado com sucesso!\n📊 A contagem começa do zero agora.' 
    });
}
      // ===== COMANDO RELATÓRIO =====
if (comando === '.relatorio') {
    if (!relatorioData[jid] || relatorioData[jid].mensagens.length < 10) {
        return sock.sendMessage(jid, { text: '⚠️ Poucos dados para gerar relatório.' });
    }

    let mensagens = relatorioData[jid].mensagens;

    // Mensagens totais
    const totalMensagens = mensagens.length;

    // Agrupar mensagens por dia
    const mensagensPorDia = {};
    mensagens.forEach(m => {
        const dia = new Date(m.timestamp).toLocaleDateString('pt-BR');
        mensagensPorDia[dia] = (mensagensPorDia[dia] || 0) + 1;
    });

    const dias = Object.keys(mensagensPorDia).length;
    const mediaDiaria = dias > 0 ? Math.round(totalMensagens / dias) : totalMensagens;

    // Top 5 faladores
    const contagemUsuarios = {};
    mensagens.forEach(m => {
        contagemUsuarios[m.autor] = (contagemUsuarios[m.autor] || 0) + 1;
    });
    const top5 = Object.entries(contagemUsuarios)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    // Dia mais ativo e mais morto
    const diasOrdenados = Object.entries(mensagensPorDia).sort((a, b) => b[1] - a[1]);
    const diaMaisAtivo = diasOrdenados[0];
    const diaMaisMorto = diasOrdenados[diasOrdenados.length - 1];

    const texto = `
📊 *RELATÓRIO DO GRUPO*
━━━━━━━━━━━━━━━━━━━━
💬 *Mensagens totais:* ${totalMensagens}
📅 *Média diária:* ${mediaDiaria} msgs/dia

🏆 *Top 5 Faladores:*
${top5.map(([id, count], i) => `${i + 1}º ${nomeContato(id, jid)} — ${count} msgs`).join('\n')}

📈 *Dia mais ativo:* ${diaMaisAtivo ? `${diaMaisAtivo[0]} (${diaMaisAtivo[1]} msgs)` : 'Sem dados'}
📉 *Dia mais morto:* ${diaMaisMorto ? `${diaMaisMorto[0]} (${diaMaisMorto[1]} msgs)` : 'Sem dados'}
━━━━━━━━━━━━━━━━━━━━
📢 Análise concluída. Continue ativo!
`.trim();

    sock.sendMessage(jid, { text: texto });
}
      // ===== PROMOVER =====
if (comando.startsWith('.promover')) {
    const metadata = await sock.groupMetadata(jid);
    const botNumber = sock.user.id.split(':')[0] + '@s.whatsapp.net';

    const botAdmin = metadata.participants.find(p => p.id === botNumber)?.admin === 'admin';
    if (!botAdmin) {
        return sock.sendMessage(jid, { text: '⚠️ Eu preciso ser ADM para promover membros.' });
    }

    if (senderId !== imperadorNumero) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode promover membros.' });
    }

    const alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!alvo) {
        return sock.sendMessage(jid, { text: '⚠️ Marque a pessoa que deseja promover.' });
    }

    await sock.groupParticipantsUpdate(jid, [alvo], 'promote');
    return sock.sendMessage(jid, { text: `✅ @${alvo.split('@')[0]} foi promovido a ADM!`, mentions: [alvo] });
}

// ===== REBAIXAR =====
if (comando.startsWith('.rebaixar')) {
    const metadata = await sock.groupMetadata(jid);
    const botNumber = sock.user.id.split(':')[0] + '@s.whatsapp.net';

    const botAdmin = metadata.participants.find(p => p.id === botNumber)?.admin === 'admin';
    if (!botAdmin) {
        return sock.sendMessage(jid, { text: '⚠️ Eu preciso ser ADM para rebaixar membros.' });
    }

    if (senderId !== imperadorNumero) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode rebaixar membros.' });
    }

    const alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!alvo) {
        return sock.sendMessage(jid, { text: '⚠️ Marque a pessoa que deseja rebaixar.' });
    }

    await sock.groupParticipantsUpdate(jid, [alvo], 'demote');
    return sock.sendMessage(jid, { text: `✅ @${alvo.split('@')[0]} foi rebaixado!`, mentions: [alvo] });
}
      // ===== HELP =====
if (comando.startsWith('.help')) {
    const argsHelp = comando.split(' ')[1]?.toLowerCase();

    // Lista geral se não especificar comando
    if (!argsHelp) {
        const listaHelp = `
📜 *AJUDA DO IMPÉRIO*
Use *.help comando* para ver detalhes.
━━━━━━━━━━━━━━━━━━━━━━━
🛡️ *Comandos Gerais*:
marcacao, grupo, rankativo, relatorio, resetrelatorio, perfil, recordes, help, leis, dono, bot

⚙️ *Gestão do Grupo*:
promover, rebaixar

🔥 *Resenhas*:
addresenha, resenha

💬 *Interação & Diversão*:
fiel, fofoca, pika

📰 *Notícias & Séries*:
noticias, serie

🎨 *Figurinhas*:
s, ds

🗑️ *Moderação & VIP*:
apagada, mostrar

━━━━━━━━━━━━━━━━━━━━━━━
Exemplo: *.help exilar*
━━━━━━━━━━━━━━━━━━━━━━━
`;
        return sock.sendMessage(jid, { text: listaHelp });
    }

    // Dicionário de ajuda atualizado
    const ajudaComandos = {
        marcacao: {
            titulo: "📌 *MARCAÇÃO*",
            desc: "Mostra as marcações recentes para você.",
            uso: ".marcacao"
        },
        grupo: {
            titulo: "🏰 *GRUPO*",
            desc: "Mostra as informações do grupo.",
            uso: ".grupo"
        },
        rankativo: {
            titulo: "📊 *RANKATIVO*",
            desc: "Exibe o ranking de atividade + níveis.",
            uso: ".rankativo"
        },
        relatorio: {
            titulo: "🗂️ *RELATÓRIO*",
            desc: "Exibe relatório completo do grupo.",
            uso: ".relatorio"
        },
        resetrelatorio: {
            titulo: "♻️ *RESET RELATÓRIO*",
            desc: "Reseta o relatório do grupo *(ADM)*.",
            uso: ".resetrelatorio"
        },
        perfil: {
            titulo: "🪪 *PERFIL*",
            desc: "Exibe seu perfil e estatísticas.",
            uso: ".perfil"
        },
        recordes: {
            titulo: "📈 *RECORDES*",
            desc: "Mostra os recordes do grupo.",
            uso: ".recordes"
        },
        dono: {
            titulo: "👑 *DONO*",
            desc: "Informações do dono do bot.",
            uso: ".dono"
        },
        bot: {
            titulo: "🤖 *BOT*",
            desc: "Status e informações do bot.",
            uso: ".bot"
        },
        promover: {
            titulo: "⬆️ *PROMOVER*",
            desc: "Promove um membro a ADM *(ADM)*.",
            uso: ".promover @usuario"
        },
        rebaixar: {
            titulo: "⬇️ *REBAIXAR*",
            desc: "Rebaixa um ADM a membro *(ADM)*.",
            uso: ".rebaixar @usuario"
        },
        addresenha: {
            titulo: "📝 *ADDRESENHA*",
            desc: "Salva uma nova resenha.",
            uso: ".addresenha <texto>"
        },
        resenha: {
            titulo: "📚 *RESENHA*",
            desc: "Mostra as resenhas.",
            uso: ".resenha ou .resenha @usuario"
        },
        fiel: {
            titulo: "💍 *FIEL*",
            desc: "Teste de fidelidade (zoeira).",
            uso: ".fiel @usuario"
        },
        fofoca: {
            titulo: "🗣️ *FOFOCA*",
            desc: "Fofoca dos mais ativos.",
            uso: ".fofoca"
        },
        pika: {
            titulo: "📏 *PIKA*",
            desc: "Medidor de... 'poder imperial'.",
            uso: ".pika ou .pika @usuario"
        },
        noticias: {
            titulo: "🗞️ *NOTÍCIAS*",
            desc: "Últimas notícias do G1.",
            uso: ".noticias"
        },
        serie: {
            titulo: "🎬 *SÉRIE*",
            desc: "Informações sobre séries.",
            uso: ".serie NomeDaSerie"
        },
        s: {
            titulo: "🖼️ *S*",
            desc: "Cria figurinha de imagem.",
            uso: ".s (com imagem)"
        },
        ds: {
            titulo: "🔄 *DS*",
            desc: "Converte figurinha em imagem.",
            uso: ".ds (respondendo figurinha)"
        },
        apagada: {
            titulo: "🗑️ *APAGADA*",
            desc: "Lista mensagens apagadas *(VIP)*.",
            uso: ".apagada"
        },
        mostrar: {
            titulo: "👁️ *MOSTRAR*",
            desc: "Mostra mídias de visualização única *(VIP)*.",
            uso: ".mostrar (respondendo mídia)"
        }
    };

    const ajuda = ajudaComandos[argsHelp];
    if (!ajuda) {
        return sock.sendMessage(jid, { text: `⚠️ Comando *${argsHelp}* não encontrado.` });
    }

    const respostaDetalhada = `
━━━━━━━━━━━━━━━━━━━━━━━
${ajuda.titulo}
━━━━━━━━━━━━━━━━━━━━━━━
📜 *Descrição:*
${ajuda.desc}

⚡ *Uso:*
${ajuda.uso}
━━━━━━━━━━━━━━━━━━━━━━━
`;

    return sock.sendMessage(jid, { text: respostaDetalhada });
}
      // ===== Comando Lei Marcial =====
if (comando === '.leimarcial') {
    if (!jid.endsWith('@g.us')) {
        return sock.sendMessage(jid, { text: '⚠️ A Lei Marcial só pode ser ativada ou desativada em grupos.' });
    }

    if (!isImperador(senderId) && !coImperadores[senderId]) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador e Co-Imperadores podem ativar/desativar a Lei Marcial.' });
    }

    // Garante o objeto em memória
    if (typeof leiMarcialGrupos !== 'object' || !leiMarcialGrupos) leiMarcialGrupos = {};

    // Alterna estado e salva em disco
    const novoEstado = !(leiMarcialGrupos[jid] === true);
    leiMarcialGrupos[jid] = novoEstado;
    salvarArquivo('leiMarcialGrupos', leiMarcialGrupos);

    await sock.sendMessage(jid, {
        text: novoEstado
            ? '⚠️ A *Lei Marcial* foi ATIVADA neste grupo!\nApenas o Imperador e Co-Imperadores podem usar comandos até nova ordem.'
            : '🏛️ A *Lei Marcial* foi DESATIVADA neste grupo!\nTodos podem usar comandos novamente.'
    });
}
      // ===== EXILADOS =====
if (comando === '.exilados') {
    if (!isImperador(senderId) && !coImperadores[senderId]) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador e Co-Imperadores podem ver a lista de exilados.' });
    }

    const listaExilados = Object.keys(exilados);

    if (listaExilados.length === 0) {
        return sock.sendMessage(jid, { text: '✅ Não há nenhum cidadão exilado no momento.' });
    }

    let relatorio = `🏛️ *LISTA DE EXILADOS DO IMPÉRIO*\n━━━━━━━━━━━━━━━━━━━━━━━\n`;

    listaExilados.forEach((id, index) => {
        relatorio += `${index + 1}. @${id.split('@')[0]}\n`;
    });

    relatorio += `━━━━━━━━━━━━━━━━━━━━━━━\n⚔️ *Total*: ${listaExilados.length}`;

    await sock.sendMessage(jid, { 
        text: relatorio,
        mentions: listaExilados
    });
}

      if (comando === '.serie' || comando === '.serietv' || comando === '.tvshow') {
    if (!args.length) {
        return sock.sendMessage(jid, { 
            text: `🎬 Envie o nome da série que deseja buscar.\nExemplo: *.serie Hora do Rush*`
        });
    }

    try {
        const axios = require('axios'); // Garante que axios esteja instalado
        const query = encodeURIComponent(args.join(' '));
        const res = await axios.get(`https://ayameapi.onrender.com/api/pesquisa/series?q=${query}&apikey=josephditador`);
        const data = res.data;

        if (!data.status || !data.resultado) {
            return sock.sendMessage(jid, { text: "❌ Série não encontrada. Tente outro nome." });
        }

        const info = data.resultado;
        const legenda = `
🎬 *Título:* ${info.titulo}
📅 *Lançamento:* ${info.lancamento}
⭐ *Avaliação:* ${info.avaliacao}
🌐 *Idioma:* ${info.idioma?.toUpperCase() || "Indisponível"}
📈 *Popularidade:* ${info.popularidade}
🎞️ *Trailer:* ${info.trailer || "Indisponível"}
📝 *Sinopse:* ${info.sinopse}

🔍 *Fonte: Ayame API*
`;

        await sock.sendMessage(jid, {
            image: { url: info.imagem },
            caption: legenda
        });

    } catch (err) {
        console.error("Erro ao buscar série:", err);
        await sock.sendMessage(jid, { text: "❌ Ocorreu um erro ao buscar a série. Tente novamente." });
    }
}
      // ===== RECORDES =====
if (comando === '.recordes') {
    if (!recordesData[jid] || recordesData[jid].length < 10) {
        return sock.sendMessage(jid, { text: '⚠️ Poucas mensagens para calcular os recordes.' });
    }

    let mensagens = recordesData[jid];

    // Contagem de mensagens por usuário
    const contagemUsuarios = {};
    mensagens.forEach(m => {
        contagemUsuarios[m.autor] = (contagemUsuarios[m.autor] || 0) + 1;
    });
    const topFalador = Object.entries(contagemUsuarios).sort((a,b) => b[1] - a[1])[0];

    // Palavra mais usada
    const contagemPalavras = {};
    mensagens.forEach(m => {
        const palavras = m.texto.toLowerCase().split(/\s+/);
        palavras.forEach(p => {
            if (p.length > 3) contagemPalavras[p] = (contagemPalavras[p] || 0) + 1;
        });
    });
    const palavraTop = Object.entries(contagemPalavras).sort((a,b) => b[1] - a[1])[0];

    // Mensagem mais longa
    let mensagemMaisLonga = mensagens.reduce((max, m) => m.texto.length > max.texto.length ? m : max);

    // Maior uso de "k" (risadas)
    const risadas = {};
    mensagens.forEach(m => {
        const countK = (m.texto.match(/k/gi) || []).length;
        if (countK > (risadas[m.autor] || 0)) {
            risadas[m.autor] = countK;
        }
    });
    const topRisada = Object.entries(risadas).sort((a,b) => b[1] - a[1])[0];

    // Usuário mais ativo nas últimas 24h
    const umDiaAtras = Date.now() - (24 * 60 * 60 * 1000);
    const contagemDia = {};
    mensagens.forEach(m => {
        if (m.timestamp >= umDiaAtras) {
            contagemDia[m.autor] = (contagemDia[m.autor] || 0) + 1;
        }
    });
    const topDia = Object.entries(contagemDia).sort((a,b) => b[1] - a[1])[0] || ["Ninguém", 0];

    const texto = `
🏆 *RECORDES DO GRUPO* 🏆
━━━━━━━━━━━━━━━━━━━━
💬 *Maior falador:* ${nomeContato(topFalador[0], jid)} (${topFalador[1]} msgs)
🔠 *Palavra mais usada:* "${palavraTop[0]}" (${palavraTop[1]} vezes)
📏 *Mensagem mais longa:* "${mensagemMaisLonga.texto.slice(0,30)}..." (${mensagemMaisLonga.texto.length} caracteres)
😂 *Maior risada:* ${nomeContato(topRisada[0], jid)} (${topRisada[1]} 'k')
🔥 *Mais ativo do dia:* ${nomeContato(topDia[0], jid)} (${topDia[1]} msgs)
━━━━━━━━━━━━━━━━━━━━
`.trim();

    sock.sendMessage(jid, { text: texto });
}
      // ===== MENU VIP =====
if (comando === '.mnvip') {
    if (!isVipOuImperador(senderId, jid)) {
        return sock.sendMessage(jid, {
            text: '⚠️ *PLEBEIUS AUDET!* Este comando é reservado apenas para VIPs e Altos Cargos do Império.'
        });
    }

    const mnvip = `
💎👑 *MENU VIP DO IMPÉRIO* 👑💎
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚔️ *PODERES IMPERIAIS*
• 👁️ .mostrar — Revela mídias/figs/aúdios de visualização única *(Imperador, Ditadores, Cônsules)*
• 🗑️ .apagada — Revela mensagens apagadas*(Imperador, Ditadores)*
• 🚫 .exilar @ — Exila um usuário *(Impede uso de comandos)*
• 📜 .exilados — Lista atual dos usuários exilados
• 🗝️ .perdao @ — Concede perdão a um usuário exilado
• ⚔️ .leimarcial — Ativa ou desativa a Lei Marcial *(Imperador, Co‑Imperadores)*

🏅 *HONRARIAS E CARGOS*
• 🏅 .listavip — Lista de todos os VIPs e seus cargos
• 📊 .analise — Análise detalhada da atividade do grupo *(ADM/VIP)*

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📜 *HIERARQUIA IMPERIAL*
👑 Imperador — Poder absoluto
⚔️ Co‑Imperadores — Poder quase absoluto
📜 Ditadores — Controle ativo do grupo
🏛️ Cônsules — Conselho estratégico do Império

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ *AVISO IMPERIAL*
⚡ O abuso dos poderes VIP poderá resultar em perda de cargo ou punições aplicadas pelo Imperador ou Senado Imperial.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚔️ *Avē Joseph e Saazinha*
🏛️ *Império sob Ordem e Glória*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

    return sock.sendMessage(jid, { text: mnvip });
}
      // ===== EXILAR =====
if (comando.startsWith('.exilar')) {
    if (!isImperador(senderId) && !coImperadores[senderId]) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador e Co-Imperadores podem usar este comando.' });
    }

    const mencionado = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!mencionado) {
        return sock.sendMessage(jid, { text: '⚠️ Marque a pessoa que deseja exilar.' });
    }

    exilados[mencionado] = true;
    salvarArquivo('exilados', exilados);

    await sock.sendMessage(jid, { 
        text: `🏛️ O cidadão <@${mencionado.split('@')[0]}> foi *EXILADO* por ordem do Imperador! ❌`,
        mentions: [mencionado]
    });
}
      // ===== LISTA VIP =====  
if (comando === '.listavip') {  
    let listaMsg = `  
🏛️💎 *LISTA VIP DO IMPÉRIO* 💎🏛️  
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  
`;  

    // Imperador Supremo  
    listaMsg += `  
👑✨ *IMPERADOR SUPREMO*  
━━━━━━━━━━━━━━━━━━━━━━  
💎 ${nomeContato(imperadorNumero, jid)}  
📜 *Poderes:* Autoridade máxima. Pode exilar/perdoar, ativar Lei Marcial, manipular cargos, acessar todos os comandos sem restrição e usufruir de todos os poderes dos cargos abaixo.  
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  
`;  

    // Co-Imperadores  
    const coImps = Object.keys(coImperadores || {});  
    listaMsg += `  
👑⚔️ *CO‑IMPERADORES* (${coImps.length})  
━━━━━━━━━━━━━━━━━━━━━━  
📜 *Poderes:* Ativar/desativar Lei Marcial, exilar/perdoar usuários, moderar o grupo, apoiar decisões estratégicas e usar também todos os comandos dos Ditadores e Cônsules.  
${coImps.length  
        ? coImps.map(id => `⚜️ ${nomeContato(id, jid)}`).join('\n')  
        : `⚠️ Nenhum Co‑Imperador nomeado`}  
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  
`;  

    // Ditadores  
    const dits = Object.keys(ditadores || {});  
    listaMsg += `  
⚡🏛️ *DITADORES* (${dits.length})  
━━━━━━━━━━━━━━━━━━━━━━  
📜 *Poderes:* Uso do .apagada, exilar usuários, consultar relatórios, intervir em situações de crise e utilizar também todos os comandos dos Cônsules.  
${dits.length  
        ? dits.map(id => `🛡️ ${nomeContato(id, jid)}`).join('\n')  
        : `⚠️ Nenhum Ditador nomeado`}  
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  
`;  

    // Cônsules  
    const cons = Object.keys(consules || {});  
    listaMsg += `  
🏛️📜 *CÔNSULES* (${cons.length})  
━━━━━━━━━━━━━━━━━━━━━━  
📜 *Poderes:* Uso do .mostrar, apoio nas decisões, aconselhamento ao Imperador e participação nas discussões estratégicas.  
${cons.length  
        ? cons.map(id => `⚔️ ${nomeContato(id, jid)}`).join('\n')  
        : `⚠️ Nenhum Cônsul nomeado`}  
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  
`;  

    listaMsg += `  
💎⚔️ *AVISO IMPERIAL*  
O uso indevido dos poderes VIP poderá resultar em remoção de cargo ou punições determinadas pelo Imperador e Senado Imperial.  
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  
⚔️ *Avē Joseph, Ditador Perpétuo*  
🏛️ *Império sob Ordem e Glória*  
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  
`;  

    await sock.sendMessage(jid, { text: listaMsg });  
}
      // ===== COMANDO DONO =====
if (comando === '.dono') {
    const donoInfo = `
╔═══════════════════════════════╗
      👑 *Dono Oficial do Bot* 👑
╚═══════════════════════════════╝

📛 *Nome:* Joseph Imperator 
📱 *Contato:* wa.me/33745594463  
⚡ *Função:* Criador, Desenvolvedor e Administrador  
🏆 *Status:* Online e no comando total  

━━━━━━━━━━━━━━━━━━━━━━
💬 *Sobre o Joseph:*  
• Mestre da estratégia e organização  
• Especialista em tecnologia e automação  
• Resolve problemas mais rápido que um bug aparece  
• Sempre pronto para otimizar o sistema ⚙️💡

━━━━━━━━━━━━━━━━━━━━━━
📢 *Regras de Contato:*  
✅ Assuntos sérios e relevantes  
✅ Pedidos de ajustes e suporte  
❌ Sem spam ou brincadeiras fora de hora
━━━━━━━━━━━━━━━━━━━━━━
    `;

    return sock.sendMessage(jid, { text: donoInfo });
}
      // ===== COMANDO PERDÃO =====
if (comando.startsWith('.perdao')) {
    const quotedCtx = msg.message?.extendedTextMessage?.contextInfo || {};
    const mentions = quotedCtx.mentionedJid || [];
    const jid = msg.key.remoteJid;

    if (mentions.length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Marque a pessoa que receberá o perdão imperial!' });
    }

    const alvo = mentions[0];
    if (!exilados[alvo]) {
        return sock.sendMessage(jid, { 
            text: `🤔 @${alvo.split('@')[0]} nem estava no exílio...`,
            mentions: [alvo]
        });
    }

    delete exilados[alvo];
    salvarExilados();

    await sock.sendMessage(jid, {
        text: `🕊️ *PERDÃO IMPERIAL CONCEDIDO!*  
@${alvo.split('@')[0]} foi retirado do *exílio* e agora pode voltar a falar e usar comandos.`,
        mentions: [alvo]
    });
}

      // ====== COMANDOS CO‑IMPERADOR ======

// Adicionar Co‑Imperador
if (comando.startsWith('.addimp')) {
    if (!isImperador(senderId)) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador Supremo pode nomear um Co‑Imperador!' });
    }
    const alvo = msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!alvo) return sock.sendMessage(jid, { text: '⚠️ Marque alguém para nomear como Co‑Imperador.' });

    coImperadores[alvo] = true;
    salvarArquivo('coImperadores', coImperadores);
    sock.sendMessage(jid, { text: `👑 @${alvo.split('@')[0]} foi nomeado *CO‑IMPERADOR* do Império!`, mentions: [alvo] });
}

// Remover Co‑Imperador
if (comando.startsWith('.rmimp')) {
    if (!isImperador(senderId)) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador Supremo pode remover um Co‑Imperador!' });
    }
    const alvo = msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!alvo) return sock.sendMessage(jid, { text: '⚠️ Marque o Co‑Imperador a ser removido.' });

    delete coImperadores[alvo];
    salvarArquivo('coImperadores', coImperadores);
    sock.sendMessage(jid, { text: `⚠️ @${alvo.split('@')[0]} deixou de ser *CO‑IMPERADOR*!`, mentions: [alvo] });
}

// Dar permissão especial ao Co‑Imperador
if (comando.startsWith('.dpimp')) {
    if (!isImperador(senderId)) {
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador Supremo pode conceder permissões ao Co‑Imperador!' });
    }
    const alvo = msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!alvo) return sock.sendMessage(jid, { text: '⚠️ Marque o Co‑Imperador para dar permissões.' });

    // Aqui você pode definir permissões específicas se quiser
    sock.sendMessage(jid, { text: `✅ @${alvo.split('@')[0]} recebeu permissões especiais de *CO‑IMPERADOR*!`, mentions: [alvo] });
}

      // ===== COMANDO .ds =====
if (comando === '.ds') {
    let stickerMsg = null;

    // Verifica se está respondendo a uma figurinha
    if (msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.stickerMessage) {
        stickerMsg = msg.message.extendedTextMessage.contextInfo.quotedMessage;
    }

    // Verifica se a própria mensagem é figurinha
    else if (msg.message?.stickerMessage) {
        stickerMsg = msg.message;
    }

    // Se não achar figurinha
    if (!stickerMsg) {
        await sock.sendMessage(jid, { text: '⚠️ Envie ou responda a uma figurinha estática para converter em imagem.' });
        return;
    }

    // Checa se não é figurinha animada
    if (stickerMsg.stickerMessage.isAnimated) {
        await sock.sendMessage(jid, { text: '⚠️ Não é possível converter figurinhas animadas em imagem.' });
        return;
    }

    try {
        const buffer = await downloadMediaMessage(
            { message: stickerMsg },
            'buffer',
            {},
            { logger: Pino({ level: 'silent' }), reuploadRequest: sock.updateMediaMessage }
        );

        await sock.sendMessage(jid, {
            image: buffer,
            caption: '🖼️ Conversão concluída com sucesso!\nFigurinha transformada em imagem digna do Império. ⚔️'
        });

    } catch (err) {
        console.error(err);
        await sock.sendMessage(jid, { text: '❌ Erro ao converter figurinha. Tente novamente.' });
    }
}

      // ===== MOSTRAR =====
if (comando === '.mostrar') {
    // No PV, qualquer um pode usar
    if (jid.endsWith('@g.us')) {
        // Se for grupo, aplica as permissões normais
        if (!isImperador(senderId) && !isDitador(senderId) && !isConsul(senderId)) {
            return sock.sendMessage(jid, {
                text: '⚠️ Apenas Imperador, Ditadores e Cônsules podem usar este comando.'
            });
        }
    }

    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted) {
        return sock.sendMessage(jid, { text: '⚠️ Responda uma mídia.' });
    }

    try {
        const tipo = Object.keys(quoted)[0];
        const conteudo = quoted[tipo];
        const stream = await downloadContentFromMessage(conteudo, tipo.replace('Message','').toLowerCase());
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);                                                          
        await sock.sendMessage(jid, {
            [tipo.replace('Message','').toLowerCase()]: buffer,
            caption: '🔓 Conteúdo desbloqueado'
        });
    } catch {
        return sock.sendMessage(jid, { text: '⚠️ Erro ao mostrar mídia.' });
    }
}
      // ===== Comando .fiel =====
if (comando.startsWith('.fiel')) {
    let alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] 
            || msg.message?.extendedTextMessage?.contextInfo?.participant 
            || senderId; // Se não marcou nem respondeu, pega o próprio autor

    let fidelidade = Math.floor(Math.random() * 101);

    // Respostas mais visuais e engraçadas
    let respostas = [
        { limite: 100, texto: "💖 *Fidelidade Lendária!*\n@NOME é mais fiel que guarda real britânico em frente ao Palácio! 🏰👑" },
        { limite: 90, texto: "✨ *Quase Perfeição!*\n@NOME é fiel como cão de guarda que nem desvia o olhar! 🐕‍🦺" },
        { limite: 80, texto: "😏 *Fiel, mas atento(a)!*\n@NOME é fiel... mas dá umas olhadas no cardápio 🍽️👀" },
        { limite: 70, texto: "😉 *Na corda bamba!*\n@NOME é fiel, mas se o destino conspirar, pode rolar 👀🔥" },
        { limite: 60, texto: "🤨 *Suspeito(a)!*\n@NOME está 60% fiel... 40% é 'amizade colorida' 👀💬" },
        { limite: 50, texto: "😂 *Fiel por turnos!*\n@NOME é fiel de segunda a quinta, mas no fim de semana... 🤡🎉" },
        { limite: 40, texto: "🔥 *Fiel no modo turbo... só pra bagunça!*\n@NOME some misteriosamente na sexta à noite 🤔🕵️" },
        { limite: 30, texto: "🚩 *Atenção total!*\n@NOME é tão fiel quanto promessa de político antes da eleição 🗳️" },
        { limite: 20, texto: "💔 *Risco extremo!*\n@NOME só é fiel à festa, só se for 🍻" },
        { limite: 10, texto: "🤡 *Traição liberada!*\n@NOME já mandou DM pra metade da galáxia 🌌📩" },
        { limite: 0, texto: "💀 *Infiel nível lendário!*\n@NOME KKKKKKK nem o Neymar trai tanto" }
    ];

    let respostaSelecionada = respostas.find(r => fidelidade >= r.limite)?.texto || "⚠️ Erro ao calcular fidelidade!";


    respostaSelecionada = respostaSelecionada.replace(/@NOME/g, `@${alvo.split('@')[0]}`);

    let textoFiel = `📜 *TESTE DE FIDELIDADE DO IMPÉRIO*\n━━━━━━━━━━━━━━━\n` +
                    `🎯 Fidelidade: *${fidelidade}%*\n` +
                    `━━━━━━━━━━━━━━━\n` +
                    `${respostaSelecionada}\n` +
                    `━━━━━━━━━━━━━━━`;

    await sock.sendMessage(jid, { text: textoFiel, mentions: [alvo] });
}

       // ===== Comando .fofoca =====
if (comando.startsWith('.fofoca')) {
    const mensagensGrupo = contagemMensagens[jid] || {};
    
    // Pega top 10 mais ativos
    const topAtivos = Object.entries(mensagensGrupo)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(item => item[0]);
    
    if (topAtivos.length < 2) {
        await sock.sendMessage(jid, { text: '⚠️ Pouca atividade para criar fofoca.' });
        return;
    }

    // Escolhe 2 aleatórios do top
    const pessoa1 = topAtivos[Math.floor(Math.random() * topAtivos.length)];
    let pessoa2;
    do {
        pessoa2 = topAtivos[Math.floor(Math.random() * topAtivos.length)];
    } while (pessoa2 === pessoa1);

    const fofocas = [
        `💣 Boato forte: @${pessoa1.split('@')[0]} anda falando mal de @${pessoa2.split('@')[0]} pelas costas.`,
        `🔥 @${pessoa1.split('@')[0]} e @${pessoa2.split('@')[0]} discutiram feio no privado... e não foi bonito.`,
        `👀 Dizem que @${pessoa1.split('@')[0]} chamou @${pessoa2.split('@')[0]} de traíra do Império.`,
        `🗡️ @${pessoa1.split('@')[0]} prometeu expor áudios de @${pessoa2.split('@')[0]} ainda essa semana.`,
        `📜 @${pessoa1.split('@')[0]} fez um plano com metade do grupo contra @${pessoa2.split('@')[0]}...`,
        `🔥 @${pessoa1.split('@')[0]} e @${pessoa2.split('@')[0]} brigaram feio por causa de uma figurinha.`,
        `💔 @${pessoa1.split('@')[0]} disse que @${pessoa2.split('@')[0]} não merece o título que tem no Império.`,
        `⚔️ @${pessoa1.split('@')[0]} tá tramando algo contra @${pessoa2.split('@')[0]}...`,
        `📉 @${pessoa2.split('@')[0]} perdeu moral depois do que @${pessoa1.split('@')[0]} espalhou.`,
        `👑 O Imperador está sabendo de algo entre @${pessoa1.split('@')[0]} e @${pessoa2.split('@')[0]}...`
    ];

    const fofocaEscolhida = fofocas[Math.floor(Math.random() * fofocas.length)];

    await sock.sendMessage(jid, { 
        text: fofocaEscolhida,
        mentions: [pessoa1, pessoa2] 
    });
}
   // ===== LEIS DO IMPÉRIO — EDIÇÃO IMPERIAL DELUXE =====

// Arquivo
const caminhoLeis = './leisImperio.json';

// Carga inicial
let leisImperio = [];
if (fs.existsSync(caminhoLeis)) {
  try { leisImperio = JSON.parse(fs.readFileSync(caminhoLeis)); } catch { leisImperio = []; }
}

// Persistência
function salvarLeis() {
  fs.writeFileSync(caminhoLeis, JSON.stringify(leisImperio, null, 2));
}

// ---------- Helpers (Romanos, Data, Nomes, Assinaturas, Moldura) ----------
function toRoman(num) {
  if (!+num) return '';
  const map = [
    [1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],
    [100,'C'],[90,'XC'],[50,'L'],[40,'XL'],
    [10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']
  ];
  let n = Math.floor(num), out = '';
  for (const [v,s] of map) while (n >= v) { out += s; n -= v; }
  return out;
}
function fromRoman(roman) {
  if (!roman) return NaN;
  const s = roman.toUpperCase().trim();
  const val = {I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
  let total = 0, prev = 0;
  for (let i = s.length-1; i >= 0; i--) {
    const v = val[s[i]]; if (!v) return NaN;
    total += v < prev ? -v : v; prev = v;
  }
  return total;
}

// Data numérica: DD/MM/AAAA — HH:MM:SS
function formatarData(d = new Date()) {
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2,'0');
  const mi = String(d.getMinutes()).padStart(2,'0');
  const ss = String(d.getSeconds()).padStart(2,'0');
  return `${dd}/${mm}/${yyyy} — ${hh}:${mi}:${ss}`;
}

// Nome limpo (sem @ e sem número cru)
function resolveNome(uid, jid) {
  let nome = '';
  try {
    if (typeof getNome === 'function') nome = getNome(uid, jid);
    else if (typeof nomeContato === 'function') nome = nomeContato(uid, jid);
  } catch {}
  if (!nome || /^\s*$/.test(nome)) nome = uid.split('@')[0];
  nome = String(nome).trim().replace(/^@+/, '');
  if (/^\+?\d[\d\s().-]*$/.test(nome)) nome = nome.replace(/[^\d+]/g, '');
  return nome;
}

function seloImperial() { return '⚜️👑⚜️'; }
function moldura(t) { const barra = '━━━━━━━━━━━━━━━━━━━━━━'; return `${barra}\n${t}\n${barra}`; }

// ==== PAPÉIS ====
// isImperador(uid) já existe no teu bot.
// Garante que exista isCoImperador(uid).
function podeDecretar(uid) {
  return isImperador(uid) || (typeof isCoImperador === 'function' && isCoImperador(uid));
}

// Cabeçalho "Proclamado por"
function rotuloProclamador(uid, jid) {
  const nome = resolveNome(uid, jid);
  if (isImperador(uid)) {
    return `Proclamado pelo *Imperador Supremo*: *${nome}*`;
  }
  return `Por ordem do *Imperador Supremo*, proclamado pelo *Co-Imperador*: *${nome}*`;
}

// Assinatura cerimonial
function assinaturaCerimonial(userId, jid) {
  const nome = resolveNome(userId, jid);
  if (isImperador(userId)) {
    return `
✍️ Em nome de Sua Majestade,
*${nome}*, *Imperador Supremo*, Senhor dos Quatro Mares,
Guardião da Coroa, Defensor da Ordem e Luz do Império.`;
  }
  if (typeof isCoImperador === 'function' && isCoImperador(userId)) {
    return `
✍️ Por determinação do *Imperador Supremo*,
*${nome}*, *Co-Imperador do Império*, Regente e Fiel da Coroa.`;
  }
  return '';
}

// ========== COMANDOS ==========

// .addlei <texto> — promulga um Decreto Imperial (Imperador Supremo / Co-Imperador)
if (comando.startsWith('.addlei')) {
  if (!podeDecretar(senderId)) {
    return sock.sendMessage(jid, { text: '⚠️ Apenas o *Imperador Supremo* e os *Co-Imperadores* podem promulgar decretos.' });
  }

  const textoLei = (text || '').replace(/^\.addlei\s*/i, '').trim();
  if (!textoLei) {
    return sock.sendMessage(jid, { text: '⚠️ Escreva o texto do decreto. Ex.: *.addlei É proclamado feriado imperial às sextas.*' });
  }

  const agora = new Date();
  leisImperio.push({
    texto: textoLei,
    autor: resolveNome(senderId, jid),
    dataISO: agora.toISOString(),
    data: formatarData(agora)
  });
  salvarLeis();

  const corpo =
`${seloImperial()}  *DECRETO IMPERIAL PROMULGADO*  ${seloImperial()}

📜 “${textoLei}”

👑 ${rotuloProclamador(senderId, jid)}
📅 Data: ${formatarData(agora)}

⚖️ Passa a integrar a *Constituição do Império*.${assinaturaCerimonial(senderId, jid)}`;

  return sock.sendMessage(jid, { text: moldura(corpo), mentions: [senderId] });
}

// .rmlei <ROMANO> — revoga um Decreto (Imperador Supremo / Co-Imperador)
if (comando.startsWith('.rmlei')) {
  if (!podeDecretar(senderId)) {
    return sock.sendMessage(jid, { text: '⚠️ Apenas o *Imperador Supremo* e os *Co-Imperadores* podem revogar decretos.' });
  }

  const alvoRomano = (text || '').replace(/^\.rmlei\s*/i, '').trim();
  if (!alvoRomano) return sock.sendMessage(jid, { text: '⚠️ Use: *.rmlei <ROMANO>*  (ex.: *.rmlei IV*)' });

  const idxHumano = fromRoman(alvoRomano);
  if (isNaN(idxHumano)) return sock.sendMessage(jid, { text: '❌ Romano inválido. Ex.: I, II, III, IV, V…' });

  const idx = idxHumano - 1;
  if (idx < 0 || idx >= leisImperio.length) {
    return sock.sendMessage(jid, { text: '⚠️ Não existe decreto nessa posição.' });
  }

  const [removida] = leisImperio.splice(idx, 1);
  salvarLeis();

  const corpo =
`${seloImperial()}  *DECRETO IMPERIAL REVOGADO*  ${seloImperial()}

❌ “${removida.texto}”
👑 ${rotuloProclamador(senderId, jid)}
📅 Data: ${formatarData()}

⚖️ Deixa de ter validade em todo o território imperial.${assinaturaCerimonial(senderId, jid)}`;

  return sock.sendMessage(jid, { text: moldura(corpo), mentions: [senderId] });
}

// .leisimp — exibe a Constituição com numeração romana (e nome da agenda)
if (comando === '.leisimp') {
  if (leisImperio.length === 0) {
    const vazio =
`${seloImperial()}  *CONSTITUIÇÃO IMPERIAL*  ${seloImperial()}

Não há decretos no códice imperial.

🪶 Decrete com: *.addlei <texto>*
🗑️ Revogue com: *.rmlei <ROMANO>*`;
    return sock.sendMessage(jid, { text: moldura(vazio) });
  }

  const leis = [...leisImperio].sort((a,b)=> (a.dataISO||'').localeCompare(b.dataISO||''));

  // helper pra exibir o nome bonito da agenda
  const resolveAutorNome = (lei) => {
    try {
      if (lei.autorJid && typeof nomeContato === 'function') {
        const n = nomeContato(lei.autorJid, jid);
        if (n) return n;
      }
      // Se o campo "autor" parecer número ou JID, tentar resolver
      if (lei.autor) {
        const s = String(lei.autor).trim();
        // já é um JID?
        if (/@s\.whatsapp\.net$/.test(s) && typeof nomeContato === 'function') {
          const n = nomeContato(s, jid);
          if (n) return n;
        }
        // é só número? (link azul no WhatsApp)
        if (/^\+?\d{6,}$/.test(s) && typeof nomeContato === 'function') {
          const guessJid = s.replace(/\D/g, '') + '@s.whatsapp.net';
          const n = nomeContato(guessJid, jid);
          if (n) return n;
        }
      }
    } catch {}
    // fallback: o que já veio salvo
    return lei.autor || '—';
  };

  const linhas = leis.map((lei, i) => {
    const nR = toRoman(i + 1);
    const autorNome = resolveAutorNome(lei);
    return (
`*${nR}.* “${lei.texto}”
   👑 Autor: ${autorNome}
   📅 ${lei.data}`
    );
  }).join('\n\n');

  const sumario = leis.map((_, i) => toRoman(i+1)).join(' • ');
  const titulo =
`${seloImperial()}  *CONSTITUIÇÃO DO IMPÉRIO*  ${seloImperial()}
📖 Códice Oficial de Decretos
📚 Total de decretos: *${leis.length}*
🔢 Sumário: ${sumario}`;

  const rodape =
`🗑️ Revogar: *.rmlei <ROMANO>*   (ex.: *.rmlei IV*)
🪶 Promulgar: *.addlei <texto>*`;

  return sock.sendMessage(jid, { text: `${moldura(titulo)}\n\n${linhas}\n\n${moldura(rodape)}` });
}
        // ===== ADD CÔNSUL =====
if (comando.startsWith('.addconsul')) {
    if (!isImperador(senderId))
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode nomear Cônsules.' });

    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0)
        return sock.sendMessage(jid, { text: '⚠️ Mencione quem será nomeado Cônsul.' });

    mentioned.forEach(u => consules[u] = true);
    salvarCargo('consules', consules);

    return sock.sendMessage(jid, { text: `🏛️ ${mentioned.map(u => nomeContato(u, jid)).join(', ')} agora é Cônsul do Império!` });
}

// ===== REMOVER CÔNSUL =====
if (comando.startsWith('.rmconsul')) {
    if (!isImperador(senderId))
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode destituir Cônsules.' });

    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0)
        return sock.sendMessage(jid, { text: '⚠️ Mencione o Cônsul a ser destituído.' });

    mentioned.forEach(u => delete consules[u]);
    salvarCargo('consules', consules);

    return sock.sendMessage(jid, { text: `🏛️ ${mentioned.map(u => nomeContato(u, jid)).join(', ')} foi destituído do cargo de Cônsul!` });
}

// ===== ADD DITADOR =====
if (comando.startsWith('.addditador')) {
    if (!isImperador(senderId))
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode nomear Ditadores.' });

    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0)
        return sock.sendMessage(jid, { text: '⚠️ Mencione quem será nomeado Ditador.' });

    mentioned.forEach(u => ditadores[u] = true);
    salvarCargo('ditadores', ditadores);

    return sock.sendMessage(jid, { text: `⚔️ ${mentioned.map(u => nomeContato(u, jid)).join(', ')} agora é Ditador do Império!` });
}

// ===== REMOVER DITADOR =====
if (comando.startsWith('.rmditador')) {
    if (!isImperador(senderId))
        return sock.sendMessage(jid, { text: '⚠️ Apenas o Imperador pode destituir Ditadores.' });

    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0)
        return sock.sendMessage(jid, { text: '⚠️ Mencione o Ditador a ser destituído.' });

    mentioned.forEach(u => delete ditadores[u]);
    salvarCargo('ditadores', ditadores);

    return sock.sendMessage(jid, { text: `⚔️ ${mentioned.map(u => nomeContato(u, jid)).join(', ')} foi destituído do cargo de Ditador!` });
}
        // ==== COMANDO .s ====
if (comando === '.s') {
    // pega mídia do reply; se não tiver, tenta a própria msg
    let target = quotedAsWaMessage(msg, jid) || unwrap(msg);
    const got = await downloadAnyMedia(target).catch(() => null);

    if (!got) {
        return sock.sendMessage(jid, { text: '⚠️ Responda uma *imagem ou vídeo* para criar sticker!' });
    }

    const tmpIn = got.path;
    const tmpWebp = path.join(__dirname, `stk_${Date.now()}.webp`);
    const tmpExif = path.join(__dirname, `stk_${Date.now()}_ex.webp`);

    const isImage = got.type === 'image';
    const ff = isImage
        // imagem – corta para preencher 512x512
        ? `ffmpeg -i "${tmpIn}" -vf "scale=512:512:force_original_aspect_ratio=increase,crop=512:512" -y "${tmpWebp}"`
        // vídeo – corta para preencher 512x512
        : `ffmpeg -i "${tmpIn}" -an -vf "fps=15,scale=512:512:force_original_aspect_ratio=increase,crop=512:512" -y "${tmpWebp}"`;

    exec(ff, async (err) => {
        try { fs.unlinkSync(tmpIn); } catch {}
        if (err) {
            console.error('ffmpeg .s error:', err);
            return sock.sendMessage(jid, { text: '❌ Erro ao converter figurinha!' });
        }

        // injeta EXIF (se possível)
        const pack = 'Império Romano';
        const author = 'BulicaBot';
        await injectExif(tmpWebp, tmpExif, pack, author);

        await sock.sendMessage(jid, { sticker: { url: tmpExif }, mimetype: 'image/webp' })
            .catch(e => {
                console.error('send sticker error:', e);
                // fallback: enviar sem exif
                return sock.sendMessage(jid, { sticker: { url: tmpWebp }, mimetype: 'image/webp' });
            });

        try { fs.unlinkSync(tmpWebp); } catch {}
        try { fs.unlinkSync(tmpExif); } catch {}
    });
}
        // ====== ADD RESENHA ======
if (comando === '.addresenha') {
    if (!resenhasGerais[jid]) resenhasGerais[jid] = [];
    if (!resenhasIndividuais[jid]) resenhasIndividuais[jid] = {};

    const quoted = msg.message?.extendedTextMessage?.contextInfo;
    if (!quoted?.quotedMessage) {
        return sock.sendMessage(jid, { text: '⚠️ Responda à mensagem que quer salvar.' });
    }

    const autor = quoted.participant;
    const conteudo = quoted.quotedMessage?.conversation || quoted.quotedMessage?.extendedTextMessage?.text || 'Mensagem desconhecida';

    // Salva na lista geral
    resenhasGerais[jid].push({ autor, conteudo });

    // Salva na lista individual
    if (!resenhasIndividuais[jid][autor]) resenhasIndividuais[jid][autor] = [];
    resenhasIndividuais[jid][autor].push(conteudo);

    fs.writeFileSync('./resenhasGerais.json', JSON.stringify(resenhasGerais, null, 2));
    fs.writeFileSync('./resenhasIndividuais.json', JSON.stringify(resenhasIndividuais, null, 2));

    return sock.sendMessage(jid, { text: '✅ Resenha salva com sucesso!' });
}

// ====== MOSTRAR RESENHAS GERAIS ======
if (comando === '.resenha') {
    if (!resenhasGerais[jid] || resenhasGerais[jid].length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Nenhuma resenha geral encontrada.' });
    }

    let texto = '🔥 *RESENHAS DO GRUPO* 🔥\n\n';
    resenhasGerais[jid].slice(-5).forEach(r => {
        texto += `@${r.autor.split('@')[0]} 🎤 largou essa: "${r.conteudo}"\n\n`;
    });

    return sock.sendMessage(jid, { text: texto, mentions: resenhasGerais[jid].map(r => r.autor) });
}

// ====== MOSTRAR RESENHAS INDIVIDUAIS ======
if (comando.startsWith('.resenha ')) {
    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
    if (!mentioned || mentioned.length === 0) return sock.sendMessage(jid, { text: '⚠️ Marque alguém.' });

    const alvo = mentioned[0];
    if (!resenhasIndividuais[jid]?.[alvo] || resenhasIndividuais[jid][alvo].length === 0) {
        return sock.sendMessage(jid, { text: `⚠️ Nenhuma resenha encontrada para @${alvo.split('@')[0]}`, mentions: [alvo] });
    }

    let texto = `🔥 *RESENHAS DE @${alvo.split('@')[0]}* 🔥\n\n`;
    resenhasIndividuais[jid][alvo].slice(-5).forEach(res => {
        texto += `💬 "${res}"\n\n`;
    });

    return sock.sendMessage(jid, { text: texto, mentions: [alvo] });
}

// ====== LIMPAR RESENHAS GERAIS ======
if (comando === '.limparresenha') {
    if (resenhasGerais[jid]) resenhasGerais[jid] = [];

    fs.writeFileSync('./resenhasGerais.json', JSON.stringify(resenhasGerais, null, 2));

    return sock.sendMessage(jid, { text: '🧹 Resenhas gerais limpas com sucesso! As individuais continuam intactas.' });
}

        // ===== ADDNOME =====
        if (comando.startsWith('.addnome me')) {
            const nome = text.split(' ').slice(2).join(' ');
            if (!agenda[jid]) agenda[jid] = {};
            agenda[jid][senderId] = nome;
            salvarArquivo('agenda', agenda);
            return sock.sendMessage(jid, { text: `✅ Nome próprio salvo: *${nome}*` });
        }
        if (comando.startsWith('.addnome')) {
            const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
            if (!mentioned || mentioned.length === 0) return sock.sendMessage(jid, { text: '⚠️ Marque alguém.' });
            const alvo = mentioned[0];
            const nome = text.split(' ').slice(2).join(' ');
            if (!agenda[jid]) agenda[jid] = {};
            agenda[jid][alvo] = nome;
            salvarArquivo('agenda', agenda);
            return sock.sendMessage(jid, { text: `✅ Nome salvo para ${nomeContato(alvo, jid)}` });
        }

        // ===== DELNOME ME =====
if (comando === '.delnome me') {
  if (agenda[jid] && agenda[jid][senderId]) {
    delete agenda[jid][senderId];
    salvarArquivo('agenda', agenda);
    return sock.sendMessage(jid, { text: '🗑️ Nome removido.' });
  }
  return sock.sendMessage(jid, { text: '⚠️ Você não tem nome salvo.' });
}

// ===== DELNOME @USUÁRIO =====
if (comando.startsWith('.delnome ')) {
  // apenas VIPs/Cônsules (vips) ou Imperador podem usar
  if (!isVipOuImperador(senderId, jid)) {
    return sock.sendMessage(jid, { text: '⚠️ Apenas Cônsules/Reis podem remover nomes de outros.' });
  }

  const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
  if (!mentioned || mentioned.length === 0) {
    return sock.sendMessage(jid, { text: '⚠️ Mencione quem deseja remover o nome.' });
  }

  let removidos = [];
  mentioned.forEach(u => {
    if (agenda[jid] && agenda[jid][u]) {
      delete agenda[jid][u];
      removidos.push(u);
    }
  });

  if (removidos.length) {
    salvarArquivo('agenda', agenda);
    return sock.sendMessage(jid, {
      text: `🗑️ Nomes removidos de:\n${removidos.map(u => `• ${nomeContato(u, jid)}`).join('\n')}`,
      mentions: removidos
    });
  } else {
    return sock.sendMessage(jid, { text: '⚠️ Nenhum desses usuários tinha nome salvo.' });
  }
}

        // ===== AUSENTE =====
if (comando.startsWith('.ausente')) {
    const motivo = text.split(' ').slice(1).join(' ') || "Sem motivo";
    const horaInicio = new Date();
    ausentes[senderId] = {
        motivo,
        inicio: horaInicio.toISOString() // salva data em formato legível
    };
    salvarArquivo('ausentes', ausentes);

    const dataFormatada = horaInicio.toLocaleDateString('pt-BR');
    const horaFormatada = horaInicio.toLocaleTimeString('pt-BR');

    return sock.sendMessage(jid, {
        text: `🚪 ${nomeContato(senderId, jid)} está ausente\n📅 Desde: ${dataFormatada} às ${horaFormatada}\n💬 Motivo: ${motivo}`
    });
}

// ===== VOLTEI (pode tirar de si ou de outro mencionado se for ADM) =====
if (comando.startsWith('.voltei')) {
    const mencionado = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];

    if (mencionado) {
        // Checa se é ADM ou o próprio mencionado
        const metadata = await sock.groupMetadata(jid);
        const isAdmin = metadata.participants.find(p => p.id === senderId)?.admin;

        if (senderId !== mencionado && !isAdmin) {
            return sock.sendMessage(jid, { text: '⚠️ Apenas administradores podem usar .voltei em outros membros.' });
        }

        if (ausentes[mencionado]) {
            const inicio = new Date(ausentes[mencionado].inicio);
            const fim = new Date();
            const tempoAusenteMs = fim - inicio;

            const horas = Math.floor(tempoAusenteMs / (1000 * 60 * 60));
            const minutos = Math.floor((tempoAusenteMs / (1000 * 60)) % 60);
            const segundos = Math.floor((tempoAusenteMs / 1000) % 60);

            delete ausentes[mencionado];
            salvarArquivo('ausentes', ausentes);

            return sock.sendMessage(jid, {
                text: `✅ ${nomeContato(mencionado, jid)} voltou!\n🕒 Tempo ausente: ${horas}h ${minutos}m ${segundos}s`,
                mentions: [mencionado]
            });
        } else {
            return sock.sendMessage(jid, { text: `⚠️ ${nomeContato(mencionado, jid)} não estava marcado como ausente.` });
        }
    } else {
        // Remove do próprio usuário
        if (ausentes[senderId]) {
            const inicio = new Date(ausentes[senderId].inicio);
            const fim = new Date();
            const tempoAusenteMs = fim - inicio;

            const horas = Math.floor(tempoAusenteMs / (1000 * 60 * 60));
            const minutos = Math.floor((tempoAusenteMs / (1000 * 60)) % 60);
            const segundos = Math.floor((tempoAusenteMs / 1000) % 60);

            delete ausentes[senderId];
            salvarArquivo('ausentes', ausentes);

            return sock.sendMessage(jid, {
                text: `✅ ${nomeContato(senderId, jid)} voltou!\n🕒 Tempo ausente: ${horas}h ${minutos}m ${segundos}s`
            });
        } else {
            return sock.sendMessage(jid, { text: `⚠️ Você não estava marcado como ausente.` });
        }
    }
}

// ===== VERIFICAR AUSENTES QUANDO MENCIONAR =====
if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0) {
    const mencionados = msg.message.extendedTextMessage.contextInfo.mentionedJid;
    mencionados.forEach(m => {
        if (ausentes[m]) {
            const inicio = new Date(ausentes[m].inicio);
            const dataAusencia = inicio.toLocaleDateString('pt-BR');
            const horaAusencia = inicio.toLocaleTimeString('pt-BR');
            const motivo = ausentes[m].motivo;

            sock.sendMessage(jid, {
                text: `⚠️ ${nomeContato(m, jid)} está ausente!\n📅 Desde: ${dataAusencia} às ${horaAusencia}\n💬 Motivo: ${motivo}`
            });
        }
    });
}
        // ===== STATUS DO IMPÍRIO (BOT) =====
if (comando === '.bot') {
    // Permissão: apenas Cônsules (VIPs), Reis e Imperador
    if (!isVipOuImperador(senderId, jid)) {
        return sock.sendMessage(jid, {
            text: '⚠️ *Apenas Cônsules, Reis e o Imperador podem consultar o status do Império.*'
        });
    }

    // 1) UPTIME
    const upSec = process.uptime();
    const dias = Math.floor(upSec / 86400);
    const horas = Math.floor((upSec % 86400) / 3600);
    const mins = Math.floor((upSec % 3600) / 60);
    const secs = Math.floor(upSec % 60);
    const uptime = `${dias ? dias + 'd ' : ''}${horas}h ${mins}m ${secs}s`;

    // 2) AMBIENTE
    const os = require('os');
    const sistema = `${os.type()} ${os.release()} (${os.arch()})`;
    const nodeVer = process.version;
    const baileysVer = require('@whiskeysockets/baileys/package.json').version;

    // 3) USO DE RECURSOS
    const memoria = (process.memoryUsage().rss / 1024 / 1024).toFixed(2);

    // 4) MÉTRICAS DO BOT (com fallback para sock.chats)
    const gruposCount = Object.keys(await sock.groupFetchAllParticipating()).length;
    const chatsCount = sock.chats
        ? Object.keys(sock.chats).length
        : 0;
    const comandosTotal = Object.values(usoComandos).reduce((a, b) => a + b, 0);

    // 5) DATA/HORA LOCAL
    const agora = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

    // Monta a mensagem final
    let statusMsg = `
🏛️ *RELATÓRIO IMPERIAL DO BOT*
─────────────────────────
👑 *Imperador:* ${nomeContato(imperadorNumero, jid)}
📅 *Data/Hora:* ${agora}
⏳ *Uptime:* ${uptime}
─────────────────────────
🏰 *Grupos Participando:* ${gruposCount}
💬 *Conversas no Cache:* ${chatsCount}
📨 *Comandos Executados:* ${comandosTotal}
─────────────────────────
🧠 *Memória:* ${memoria} MB
⚙️ *Node.js:* ${nodeVer}
📡 *Baileys:* v${baileysVer}
💻 *SO:* ${sistema}
─────────────────────────
⚔️ *O Império segue firme e glorioso!*
`;
    return sock.sendMessage(jid, { text: statusMsg });
}

        // ===== RESENHA =====
if (comando === '.addresenha') {
    if (!msg.message.extendedTextMessage?.contextInfo?.quotedMessage) {
        return sock.sendMessage(jid, { text: '⚠️ Responda a mensagem que quer salvar como resenha.' });
    }

    const quotedMsg = msg.message.extendedTextMessage.contextInfo;
    const autorId = quotedMsg.participant;
    const textoResenha = quotedMsg.quotedMessage.conversation || quotedMsg.quotedMessage.extendedTextMessage?.text;

    if (!textoResenha) {
        return sock.sendMessage(jid, { text: '⚠️ Não consegui capturar o texto da resenha.' });
    }

    if (!resenhas[jid]) resenhas[jid] = [];
    resenhas[jid].push({
        autor: autorId,
        conteudo: textoResenha,
        data: new Date().toLocaleString('pt-BR')
    });

    salvarArquivo('resenhas', resenhas);
    return sock.sendMessage(jid, { text: '✅ Resenha salva com sucesso!' });
}

if (comando === '.resenha') {
    if (!resenhas[jid] || resenhas[jid].length === 0) {
        return sock.sendMessage(jid, { text: '⚠️ Nenhuma resenha registrada ainda.' });
    }

    const ultimas = resenhas[jid].slice(-10);
    const frasesAleatorias = [
        '🎤 largou essa:',
        '💎 mandou essa pérola:',
        '🔥 dropou essa:',
        '🤣 largou essa bomba:',
        '📢 mandou essa resenha:'
    ];

    let textoResposta = '🔥 *RESENHAS DO GRUPO* 🔥\n\n';
    ultimas.forEach(r => {
        const frase = frasesAleatorias[Math.floor(Math.random() * frasesAleatorias.length)];
        textoResposta += `@${r.autor.split('@')[0]} ${frase} "${r.conteudo}"\n\n`;
    });

    return sock.sendMessage(jid, {
        text: textoResposta,
        mentions: ultimas.map(r => r.autor)
    });
}
        // ===== APAGADA =====
if (comando === '.apagada') {
    const isGroup = jid.endsWith('@g.us'); // verifica se é grupo

    // Se for grupo, aplica permissões normais
    if (isGroup) {
        if (!isImperador(senderId) && !isConsul(senderId) && !isRei(senderId)) {
            return sock.sendMessage(jid, {
                text: '⚠️ Apenas o Imperador, Cônsules e Reis podem usar este comando.'
            });
        }
    }
    // Se for PV, libera sem checar hierarquia

    const apg = apagadas[jid] || [];
    if (apg.length === 0) {
        return sock.sendMessage(jid, {
            text: '⚠️ Nenhuma mensagem apagada registrada.'
        });
    }

    // Filtragem de acordo com a hierarquia (só para grupos)
    const filtradas = isGroup
        ? apg.filter(item => {
            if (isImperador(senderId)) return true;
            if (isConsul(senderId)) return item.user !== imperadorNumero;
            if (isRei(senderId)) return !isConsul(item.user) && item.user !== imperadorNumero;
            return false;
        })
        : apg; // no PV mostra tudo

    if (filtradas.length === 0) {
        return sock.sendMessage(jid, {
            text: '⚠️ Nenhuma mensagem apagada disponível para você.'
        });
    }

    // Montagem do relatório
    let relatorio = `📜 *RELATÓRIO IMPERIAL DE MENSAGENS APAGADAS*\n━━━━━━━━━━━━━━━━━━━━━━━\n`;

    for (const item of filtradas.slice(-5)) {
        const nomeAutor = nomeContato(item.user, jid);
        const original = cacheMensagens[item.msgId];

        relatorio += `🗡️ *${nomeAutor}* apagou uma mensagem\n`;

        if (original && original.message) {
            // Texto
            if (original.message.conversation || original.message.extendedTextMessage) {
                const texto = original.message.conversation || original.message.extendedTextMessage?.text || '[Texto não disponível]';
                relatorio += `💬 Conteúdo: ${texto}\n`;
            }
            // Mídia
            else {
                relatorio += `📂 Conteúdo: Mídia apagada (reenviada abaixo)\n`;
                try {
                    const buffer = await downloadMediaMessage(original, 'buffer', {}, { logger: sock.logger });
                    const tipo = Object.keys(original.message)[0];

                    if (tipo.includes('image')) {
                        await sock.sendMessage(jid, { image: buffer, caption: `🗡️ Mídia apagada de ${nomeAutor}` });
                    } else if (tipo.includes('video')) {
                        await sock.sendMessage(jid, { video: buffer, caption: `🗡️ Mídia apagada de ${nomeAutor}` });
                    } else if (tipo.includes('audio')) {
                        await sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mp4' });
                    } else if (tipo.includes('sticker')) {
                        await sock.sendMessage(jid, { sticker: buffer });
                    } else {
                        await sock.sendMessage(jid, { document: buffer, fileName: 'arquivo_apagado' });
                    }
                } catch (e) {
                    relatorio += `⚠️ Erro ao reenviar mídia apagada.\n`;
                    console.error(e);
                }
            }
        } else {
            relatorio += `⚠️ Conteúdo indisponível (não está mais no cache)\n`;
        }
        relatorio += `━━━━━━━━━━━━━━━━━━━━━━━\n`;
    }

    relatorio += `🏛️ *Fim do relatório imperial.*`;
    await sock.sendMessage(jid, { text: relatorio });

    // Limpa histórico só do grupo
    apagadas[jid] = [];
    salvarArquivo('apagadas', apagadas);
}
        // ===== MARCAÇÃO =====
if (comando === '.marcacao') {
  // Inicializa caso não exista
  if (!marcacoes[jid]) marcacoes[jid] = {};
  if (!marcacoes[jid][senderId]) marcacoes[jid][senderId] = [];

  // Pega todas as marcações desse chat para quem chamou
  const todas = marcacoes[jid][senderId];
  if (!todas.length) {
    return sock.sendMessage(jid, { text: '⚠️ Você não tem marcações novas.' });
  }

  // Mantém só as 10 mais recentes
  const ultimas = todas.slice(-10);

  // Monta resposta
  const linhas = ultimas.map(m => {
    const quem = nomeContato(m.from, jid);
    const horario = new Date(m.time).toLocaleString('pt-BR', {
      dateStyle: 'short', timeStyle: 'short'
    });
    return `📌 *@${quem}* te marcou:\n> "${m.content}"\n🕒 ${horario}`;
  }).join('\n\n');

  const header = `🔖 *Suas Marcações Recentes* (${ultimas.length})\n━━━━━━━━━━━━━━\n`;
  const texto  = header + linhas;

  // Limpa as marcações do remetente após exibir
  marcacoes[jid][senderId] = [];
  salvarArquivo('marcacoes', marcacoes);

  // Envia mencionando quem marcou
  const mentions = ultimas.map(m => m.from).filter((v, i, a) => a.indexOf(v) === i);
  return sock.sendMessage(jid, {
    text: texto,
    mentions
  });
}
       // ===== PERFIL =====
if (comando.startsWith('.perfil')) {
  const quotedCtx = msg.message.extendedTextMessage?.contextInfo || {};
  const mentions  = quotedCtx.mentionedJid || [];
  const isReply   = !!quotedCtx.quotedMessage;
  const repliedId = quotedCtx.participant;

  let alvo = senderId;
  if (mentions.length > 0) {
    alvo = mentions[0];
  } else if (isReply) {
    alvo = repliedId;
  }

  // --- helpers de JID ---
  const normalizarJid = (uid) => {
    if (!uid) return '';
    const numero = uid.split('@')[0].split(':')[0];
    return `${numero}@s.whatsapp.net`;
  };
  const alvoNorm = normalizarJid(alvo);

  // foto de perfil
  let perfilPic;
  try {
    perfilPic = await sock.profilePictureUrl(alvoNorm, 'image');
  } catch {
    perfilPic = null; // sem foto
  }

  // === usar a MESMA base do rankativo ===
  const rankAtivoFile = carregarArquivo('rankAtivo') || {};
  const contagemFile  = contagemMensagens || {};
  const baseGrupo     = rankAtivoFile[jid] || contagemFile[jid] || {};

  // mensagens do usuário (coerente com .rankativo)
  const mensagensEnviadas = Number(baseGrupo[alvoNorm] ?? baseGrupo[alvo] ?? 0);

  // rank no grupo (usando a mesma base)
  const ranking = Object.entries(baseGrupo)
    .map(([user, msgs]) => ({
      user,
      userNorm: normalizarJid(user),
      msgs: Number(msgs) || 0
    }))
    .sort((a, b) => b.msgs - a.msgs);
  const pos = ranking.findIndex(r => r.userNorm === alvoNorm);
  const rankPosicao = pos >= 0 ? (pos + 1) : 'N/A';

  // última atividade
  let ultimaAtividade = (ultimasMensagens[alvoNorm] || ultimasMensagens[alvo])
    ? new Date(ultimasMensagens[alvoNorm] || ultimasMensagens[alvo]).toLocaleString('pt-BR', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      }).replace(/\//g, ' ').replace(':', 'h')
    : 'Nunca';

  const atividade = mensagensEnviadas > 15000 ? '🔥 Muito Alta'
                    : mensagensEnviadas > 8000  ? '🔥 Alta'
                    : mensagensEnviadas > 3000  ? '📊 Média'
                    :                             '❄️ Baixa';

  // ===== Hierarquia verdadeira =====
  let cargo;
  const isImperador   = (alvoNorm === imperadorNumero || alvo === imperadorNumero);
  const isCoImp       = (coImperadores?.[alvoNorm] || coImperadores?.[alvo]);
  const isDitador     = (ditadores?.[alvoNorm]     || ditadores?.[alvo]);
  const isConsul      = (consules?.[alvoNorm]      || consules?.[alvo]);

  if (isImperador)            cargo = '👑 IMPERADOR SUPREMO';
  else if (isCoImp)           cargo = '👑 CO-IMPERADOR';
  else if (isDitador)         cargo = '🏛️ DITADOR';
  else if (isConsul)          cargo = '⚔️ CÔNSUL';
  else                        cargo = '🏛 PLEBEU';

  // Stats aleatórios
  const rand100 = () => Math.floor(Math.random() * 101);
  const beleza      = rand100();
  const forca       = rand100();
  const sorte       = rand100();
  const corno       = rand100();
  const felicidade  = rand100();
  const tristeza    = rand100();

  const barra = v => {
    const total = 10;
    const cheios = Math.floor(v / 10);
    return '▰'.repeat(cheios) + '▱'.repeat(total - cheios) + ` ${v}%`;
  };

  const texto =
`${cargo}

🧍 Usuário: @${alvoNorm.split('@')[0]}
💬 Mensagens: ${mensagensEnviadas}
🏆 Rank no grupo: ${rankPosicao}º
🕒 Última atividade: ${ultimaAtividade}
📊 Atividade: ${atividade}

💎 Beleza:     ${barra(beleza)}
⚔️ Força:      ${barra(forca)}
🍀 Sorte:      ${barra(sorte)}
😊 Felicidade: ${barra(felicidade)}
😢 Tristeza:   ${barra(tristeza)}

${isImperador
    ? '👑 Você é o Imperador Supremo'
    : isCoImp
      ? '👑 Governante conjunto com o Imperador Supremo'
      : isDitador
        ? '⚡ Líder absoluto sob o Imperador'
        : isConsul
          ? '🏛 Cônsul do Império'
          : '🏛 Plebeu do Império'}`;

  if (perfilPic) {
    await sock.sendMessage(jid, {
      image:   { url: perfilPic },
      caption: texto,
      mentions:[alvoNorm]
    });
  } else {
    await sock.sendMessage(jid, {
      text:     texto,
      mentions: [alvoNorm]
    });
  }
}
       // ===== GRUPO (Versão Imperador Supremo + Co-Imperador Estilizado) =====
if (comando === '.grupo') {
  const metadata = await sock.groupMetadata(jid);
  const fotoUrl = await sock.profilePictureUrl(jid, 'image').catch(() => null);

  // Dono do grupo
  const ownerId = metadata.owner || 'Desconhecido';
  const donoNome = nomeContato(ownerId, jid, metadata);

  // Admins
  const adminIds = metadata.participants
    .filter(p => p.admin && p.id !== ownerId)
    .map(p => p.id);
  const adminsLabel = adminIds.length
    ? adminIds.map(id => `⭐ ${nomeContato(id, jid, metadata)}`).join('\n')
    : '⚠️ Nenhum administrador';

  // Co-Imperadores
  const coImperadoresIds = Object.keys(coImperadores || {})
    .filter(id => metadata.participants.some(p => p.id === id));
  const coImperadoresLabel = coImperadoresIds.length
    ? coImperadoresIds.map(id => `👑 ${nomeContato(id, jid, metadata)}`).join('\n')
    : '⚠️ Nenhum Co‑Imperador';

  // Ditadores
  const ditadoresIds = Object.keys(ditadores || {})
    .filter(id => metadata.participants.some(p => p.id === id));
  const ditadoresLabel = ditadoresIds.length
    ? ditadoresIds.map(id => `⚡ ${nomeContato(id, jid, metadata)}`).join('\n')
    : '⚠️ Nenhum Ditador';

  // Cônsules
  const consulesIds = Object.keys(consules || {})
    .filter(id => metadata.participants.some(p => p.id === id));
  const consulesLabel = consulesIds.length
    ? consulesIds.map(id => `🏛️ ${nomeContato(id, jid, metadata)}`).join('\n')
    : '⚠️ Nenhum Cônsul';

  // Link do grupo
  let convite = 'Indisponível';
  try {
    const inviteCode = await sock.groupInviteCode(jid);
    convite = `https://chat.whatsapp.com/${inviteCode}`;
  } catch (err) {
    convite = '⚠️ Sem permissão para gerar link';
  }

  const criadoEm = new Date(metadata.creation * 1000)
    .toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' });

  // Monta legenda com visual mais bonito
  const legenda = `
🏰 *INFORMAÇÕES DO GRUPO* 🏰
━━━━━━━━━━━━━━━━━━━━━━
👑 *Imperador Supremo:*  
   ${nomeContato(imperadorNumero, jid)}

👑 *Co‑Imperadores (${coImperadoresIds.length}):*  
${coImperadoresLabel}

⚡ *Ditadores (${ditadoresIds.length}):*  
${ditadoresLabel}

🏛️ *Cônsules (${consulesIds.length}):*  
${consulesLabel}

⭐ *Administradores (${adminIds.length}):*  
${adminsLabel}

━━━━━━━━━━━━━━━━━━━━━━
📜 *Nome:* ${metadata.subject}  
📅 *Criado em:* ${criadoEm}  
👥 *Membros:* ${metadata.participants.length}

🔗 *Link:*  
${convite}
━━━━━━━━━━━━━━━━━━━━━━
`.trim();

  const mentions = [
    ownerId,
    ...adminIds,
    ...coImperadoresIds,
    ...ditadoresIds,
    ...consulesIds
  ].filter((v, i, a) => a.indexOf(v) === i);

  if (fotoUrl) {
    await sock.sendMessage(jid, {
      image: { url: fotoUrl },
      caption: legenda,
      mentions
    });
  } else {
    await sock.sendMessage(jid, {
      text: legenda,
      mentions
    });
  }
}
       // ===== REIS =====
    });

    // ===== Mensagens Apagadas =====
    sock.ev.on('messages.update', (updates) => {
        for (const update of updates) {
            if (update.update.message === null) {
                const jid = update.key.remoteJid;
                const user = update.key.participant || 'Desconhecido';
                if (!apagadas[jid]) apagadas[jid] = [];
                apagadas[jid].push({ user, msgId: update.key.id });
                if (apagadas[jid].length > 20) apagadas[jid].shift();
                salvarArquivo('apagadas', apagadas);
            }
        }
    });
}

startBot();
