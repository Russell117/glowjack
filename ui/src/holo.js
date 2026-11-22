import { AppWebsocket, encodeHashToBase64, setSigningCredentials } from "@holochain/client";

export const ROLE = "glowjack";
export const ZOME = "glowjack";
export function b64(h) { try { return encodeHashToBase64(h); } catch { return String(h); } }


async function loadDevSigningCreds(cell_id) {
  try {
    const r = await fetch("./dev-creds.json", { cache: "no-store" });
    if (!r.ok) return false;
    const raw = await r.json();
    const list = Array.isArray(raw) ? raw : [raw];
    const c0 = encodeHashToBase64(cell_id[0]);
    const c1 = encodeHashToBase64(cell_id[1]);
    const hit = list.find((x) => x.cell0 === c0 && x.cell1 === c1) || list[0];
    if (!hit?.capSecret || !hit?.signingKey) return false;
    setSigningCredentials(cell_id, {
      capSecret: Uint8Array.from(hit.capSecret),
      signingKey: Uint8Array.from(hit.signingKey),
      keyPair: {
        publicKey: Uint8Array.from(hit.publicKey),
        privateKey: Uint8Array.from(hit.privateKey),
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function connect() {
  const params = new URLSearchParams(location.search);
  const fromEnv = window.__HC_LAUNCHER_ENV__;
  let url = params.get("app") || params.get("ws");
  if (!url && fromEnv?.APP_INTERFACE_PORT) url = `ws://127.0.0.1:${fromEnv.APP_INTERFACE_PORT}`;
  if (!url && fromEnv?.app_ws_url) url = fromEnv.app_ws_url;
  let tokenParam = params.get("token");
  let token;
  if (tokenParam) {
    token = Array.from(Uint8Array.from(atob(tokenParam), (c) => c.charCodeAt(0)));
  } else if (fromEnv?.APP_INTERFACE_TOKEN || fromEnv?.token) {
    token = fromEnv.APP_INTERFACE_TOKEN || fromEnv.token;
  }
  // hc-spin / Kangaroo: AppWebsocket.connect() reads launcher env itself.
  try {
    const opts = {};
    if (url) opts.url = new URL(url);
    if (token) opts.token = token;
    const client = Object.keys(opts).length ? await AppWebsocket.connect(opts) : await AppWebsocket.connect();
    const info = await client.appInfo();
    const cells = info.cell_info?.[ROLE] || info.cell_info?.glowjack || Object.values(info.cell_info || {})[0] || [];
    const cell = cells[0];
    const cell_id = cell?.value?.cell_id || cell?.provisioned?.cell_id || cell?.cloned?.cell_id || cell?.cell_id;
    if (!cell_id) throw new Error("No Glowjack cell in appInfo: " + JSON.stringify(info.cell_info && Object.keys(info.cell_info)));
    await loadDevSigningCreds(cell_id);
    return { client, cell_id, info, agent: cell_id[1] };
  } catch (e) {
    console.error("holochain connect failed", e);
    throw e;
  }
}

export function api(conn) {
  const call = (fn, payload) =>
    conn.client.callZome({
      cell_id: conn.cell_id,
      zome_name: ZOME,
      fn_name: fn,
      payload: payload === undefined ? null : payload,
    });
  return {
    call,
    whoami: () => call("whoami"),
    createProfile: (p) => call("create_profile", p),
    getMyProfile: () => call("get_my_profile", null),
    getAllProfiles: () => call("get_all_profiles", null),
    commitPosition: (p) => call("commit_position", p),
    getAllPositions: () => call("get_all_positions", null),
    getZonePresence: (zone) => call("get_zone_presence", zone),
    getOnlineCount: () => call("get_online_count", null),
    signalMove: (p) => call("signal_move", p),
    sendChat: (p) => call("send_chat", p),
    signalVoice: (p) => call("signal_voice", p),
    getRecentChat: () => call("get_recent_chat", null),
    getBalance: () => call("get_balance", null),
    rewardHf: (p) => call("reward_hf", p),
    mintItem: (p) => call("mint_item", p),
    getInventory: () => call("get_inventory", null),
    openTrade: (agent) => call("open_trade", agent),
    setTradeSide: (p) => call("set_trade_side", p),
    confirmTrade: (p) => call("confirm_trade", p),
    fulfillMySide: (s) => call("fulfill_my_side", s),
    getTrade: (s) => call("get_trade", s),
    getMyTrades: () => call("get_my_trades", null),
    claimHf: (p) => call("claim_hf", p),
    submitArcade: (p) => call("submit_arcade_score", p),
    getArcadeScores: () => call("get_arcade_scores", null),
    setQuestFlag: (p) => call("set_quest_flag", p),
    getMyQuestFlags: () => call("get_my_quest_flags", null),
    recordFirstFind: (p) => call("record_first_find", p),
    getFinds: () => call("get_finds", null),
    logSkill: (p) => call("log_skill", p),
    logCombat: (p) => call("log_combat", p),
    buyDrink: (id) => call("buy_drink", id),
    scrapeLoot: (id) => call("scrape_loot", id),
    listItem: (p) => call("list_item", p),
    getListings: () => call("get_listings", null),
    buyListing: (h) => call("buy_listing", h),
    mintPixel: (p) => call("mint_pixel", p),
    getPixelArt: (h) => call("get_pixel_art", h),
    mintSong: (p) => call("mint_song", p),
    getSong: (h) => call("get_song", h),
    playSong: (p) => call("play_song", p),
    reportContent: (p) => call("report_content", p),
    getReports: (h) => call("get_reports", h),
    stashItem: (h) => call("stash_item", h),
    withdrawItem: (h) => call("withdraw_item", h),
    upgradeBackpack: () => call("upgrade_backpack", null),
    getPackInfo: () => call("get_pack_info", null),
    onSignal: (fn) => conn.client.on("signal", (s) => {
      const p = s?.payload ?? s;
      fn(p?.payload ?? p);
    }),
  };
}
