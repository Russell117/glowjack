use glowjack_integrity::*;
use hdk::prelude::*;
use std::collections::HashSet;

#[hdk_extern]
pub fn init() -> ExternResult<InitCallbackResult> {
    create_cap_grant(CapGrant::new_direct_signal_grant(
        "direct-signals".into(),
        GrantConstraint::Unrestricted,
    ))?;
    let mut fns = HashSet::new();
    fns.insert((zome_info()?.name, "recv_remote_signal".into()));
    create_cap_grant(CapGrant::new_zome_call_grant(
        "unrestricted-signals".into(),
        GrantConstraint::Unrestricted,
        GrantedFunctions::Listed(fns),
    ))?;
    Ok(InitCallbackResult::Pass)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(tag = "type")]
pub enum GameSignal {
    Move {
        agent: AgentPubKey,
        x: u16,
        y: u16,
        zone: String,
        heading: u8,
        nick: String,
        avatar: u8,
        #[serde(default)]
        skin: u8,
        #[serde(default)]
        implant: u8,
        #[serde(default)]
        hair: u8,
        #[serde(default)]
        face: u8,
        #[serde(default)]
        worn: Vec<u16>,
    },
    Chat {
        agent: AgentPubKey,
        text: String,
        zone: String,
        nick: String,
    },
    Trade {
        session: ActionHash,
        from: AgentPubKey,
        to: AgentPubKey,
    },
    /// Quick-chat: only a phrase id (and which voice bank). No audio on the wire.
    Voice {
        agent: AgentPubKey,
        phrase: u8,
        voice: u8,
        zone: String,
        x: u16,
        y: u16,
        nick: String,
    },
    /// Owner started a unique floppy on a nearby boombox. Compact chart only, not a second disk.
    SongPlay {
        agent: AgentPubKey,
        item: ActionHash,
        zone: String,
        x: u16,
        y: u16,
        nick: String,
        title: String,
        tempo: u16,
        steps: u8,
        tracks: Vec<u8>,
    },
}

#[hdk_extern]
pub fn recv_remote_signal(signal: GameSignal) -> ExternResult<()> {
    emit_signal(signal)?;
    Ok(())
}

#[hdk_extern]
pub fn whoami() -> ExternResult<AgentPubKey> {
    Ok(agent_info()?.agent_initial_pubkey)
}

fn me() -> ExternResult<AgentPubKey> {
    Ok(agent_info()?.agent_initial_pubkey)
}

fn anchor(name: &str) -> ExternResult<EntryHash> {
    let path = Path::from(name).typed(LinkTypes::Anchor)?;
    path.ensure()?;
    path.path_entry_hash()
}

fn all_agents() -> ExternResult<Vec<AgentPubKey>> {
    let links = get_links(
        LinkQuery::try_new(anchor("profiles")?, LinkTypes::Anchor)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    let mut seen = std::collections::HashSet::new();
    for l in links {
        if let Some(h) = l.target.clone().into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                let a = r.action().author().clone();
                if seen.insert(a.clone()) {
                    out.push(a);
                }
            }
        }
    }
    Ok(out)
}

fn ping(signal: GameSignal) -> ExternResult<()> {
    ping_agents(signal, all_agents()?)
}

/// Interest-area signal: only agents whose latest fresh position is in `zone`.
fn ping_zone(signal: GameSignal, zone: &str) -> ExternResult<()> {
    ping_agents(signal, agents_in_zone(zone)?)
}

fn ping_agents(signal: GameSignal, mut agents: Vec<AgentPubKey>) -> ExternResult<()> {
    let self_key = me()?;
    agents.retain(|a| a != &self_key);
    if !agents.is_empty() {
        send_remote_signal(signal, agents)?;
    }
    Ok(())
}

const ONLINE_WINDOW_US: i64 = 15 * 60 * 1_000_000;

fn is_fresh(at: Timestamp) -> bool {
    match sys_time() {
        Ok(now) => {
            let d = now.as_micros() - at.as_micros();
            d >= 0 && d <= ONLINE_WINDOW_US
        }
        Err(_) => true,
    }
}

fn agents_in_zone(zone: &str) -> ExternResult<Vec<AgentPubKey>> {
    Ok(zone_positions(zone)?.into_iter().map(|p| p.agent).collect())
}

fn profile_for(agent: AgentPubKey) -> ExternResult<Option<ProfileInfo>> {
    let links = get_links(
        LinkQuery::try_new(agent, LinkTypes::AgentToProfile)?,
        GetStrategy::Network,
    )?;
    let mut best: Option<ProfileInfo> = None;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(info) = read_profile(h)? {
                let newer = best
                    .as_ref()
                    .map(|b| b.profile.created_at)
                    .unwrap_or(Timestamp::from_micros(0))
                    <= info.profile.created_at;
                if newer {
                    best = Some(info);
                }
            }
        }
    }
    Ok(best)
}

fn info_from_position(agent: AgentPubKey, position: Position) -> ExternResult<PositionInfo> {
    let prof = profile_for(agent.clone())?;
    Ok(PositionInfo {
        agent,
        position,
        nick: prof
            .as_ref()
            .map(|p| p.profile.nickname.clone())
            .unwrap_or_else(|| "runner".into()),
        avatar: prof.as_ref().map(|p| p.profile.avatar_id).unwrap_or(0),
        skin: prof.as_ref().map(|p| p.profile.skin).unwrap_or(0),
        implant: prof.as_ref().map(|p| p.profile.implant).unwrap_or(0),
        hair: prof.as_ref().map(|p| p.profile.hair).unwrap_or(0),
        face: prof.as_ref().map(|p| p.profile.face).unwrap_or(0),
        worn: vec![],
    })
}

fn zone_positions(zone: &str) -> ExternResult<Vec<PositionInfo>> {
    let links = get_links(
        LinkQuery::try_new(anchor(&format!("zone:{zone}"))?, LinkTypes::Anchor)?,
        GetStrategy::Network,
    )?;
    let mut best: std::collections::HashMap<AgentPubKey, (Timestamp, Position)> =
        std::collections::HashMap::new();
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(position) = r
                    .entry()
                    .to_app_option::<Position>()
                    .map_err(|e| wasm_error!(e))?
                {
                    if position.zone == zone && is_fresh(position.at) {
                        let author = r.action().author().clone();
                        let t = position.at;
                        let replace = best
                            .get(&author)
                            .map(|(bt, _)| *bt < t)
                            .unwrap_or(true);
                        if replace {
                            best.insert(author, (t, position));
                        }
                    }
                }
            }
        }
    }
    if best.is_empty() {
        // Fallback for conductors that predate zone anchors.
        let mut out = vec![];
        for p in get_all_positions(())? {
            if p.position.zone == zone && is_fresh(p.position.at) {
                out.push(p);
            }
        }
        return Ok(out);
    }
    let mut out = vec![];
    for (agent, (_, position)) in best {
        out.push(info_from_position(agent, position)?);
    }
    Ok(out)
}

#[hdk_extern]
pub fn get_zone_presence(zone: String) -> ExternResult<Vec<PositionInfo>> {
    zone_positions(&zone)
}

#[hdk_extern]
pub fn get_online_count(_: ()) -> ExternResult<u32> {
    let links = get_links(
        LinkQuery::try_new(anchor("presence")?, LinkTypes::Anchor)?,
        GetStrategy::Network,
    )?;
    let mut seen: std::collections::HashSet<AgentPubKey> = std::collections::HashSet::new();
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(position) = r
                    .entry()
                    .to_app_option::<Position>()
                    .map_err(|e| wasm_error!(e))?
                {
                    if is_fresh(position.at) {
                        seen.insert(r.action().author().clone());
                    }
                }
            }
        }
    }
    if seen.is_empty() {
        for p in get_all_positions(())? {
            if is_fresh(p.position.at) {
                seen.insert(p.agent);
            }
        }
    }
    Ok(seen.len() as u32)
}

// -------------------- profiles --------------------

#[hdk_extern]
pub fn create_profile(input: Profile) -> ExternResult<ActionHash> {
    let agent = me()?;
    let existing = get_links(
        LinkQuery::try_new(agent.clone(), LinkTypes::AgentToProfile)?,
        GetStrategy::Network,
    )?;
    if !existing.is_empty() {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "Your look is already locked in. Base appearance is permanent.".into(),
        )));
    }
    let hash = create_entry(&EntryTypes::Profile(input))?;
    create_link(agent.clone(), hash.clone(), LinkTypes::AgentToProfile, ())?;
    create_link(anchor("profiles")?, hash.clone(), LinkTypes::Anchor, ())?;
    // Signup mint of in-game HoloFuel (play currency only).
    let fuel = FuelTx {
        kind: "mint".into(),
        amount: SIGNUP_HF,
        reason: "signup".into(),
        counterparty: None,
        prev: None,
        new_balance: SIGNUP_HF,
        proof: None,
    };
    let fh = create_entry(&EntryTypes::FuelTx(fuel))?;
    create_link(agent, fh, LinkTypes::AgentToFuel, ())?;
    Ok(hash)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ProfileInfo {
    pub hash: ActionHash,
    pub agent: AgentPubKey,
    pub profile: Profile,
}

fn read_profile(hash: ActionHash) -> ExternResult<Option<ProfileInfo>> {
    match get(hash.clone(), GetOptions::network())? {
        Some(r) => {
            if let Some(profile) = r.entry().to_app_option::<Profile>().map_err(|e| wasm_error!(e))? {
                Ok(Some(ProfileInfo { hash, agent: r.action().author().clone(), profile }))
            } else {
                Ok(None)
            }
        }
        None => Ok(None),
    }
}

#[hdk_extern]
pub fn get_all_profiles(_: ()) -> ExternResult<Vec<ProfileInfo>> {
    let links = get_links(
        LinkQuery::try_new(anchor("profiles")?, LinkTypes::Anchor)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    let mut seen = std::collections::HashSet::new();
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if seen.insert(h.clone()) {
                if let Some(p) = read_profile(h)? {
                    out.push(p);
                }
            }
        }
    }
    Ok(out)
}

#[hdk_extern]
pub fn get_my_profile(_: ()) -> ExternResult<Option<ProfileInfo>> {
    let links = get_links(
        LinkQuery::try_new(me()?, LinkTypes::AgentToProfile)?,
        GetStrategy::Network,
    )?;
    let mut best: Option<ProfileInfo> = None;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(p) = read_profile(h)? {
                if best.as_ref().map(|b| b.profile.created_at).unwrap_or(Timestamp::from_micros(0)) <= p.profile.created_at {
                    best = Some(p);
                }
            }
        }
    }
    Ok(best)
}

// -------------------- positions --------------------

#[hdk_extern]
pub fn commit_position(mut p: Position) -> ExternResult<ActionHash> {
    p.prev = latest_position_hash(me()?)?;
    p.at = sys_time()?;
    let zone = p.zone.clone();
    let hash = create_entry(&EntryTypes::Position(p))?;
    create_link(me()?, hash.clone(), LinkTypes::AgentToPosition, ())?;
    // Presence + per-zone anchors: clients only sync interest-area neighbours.
    create_link(anchor("presence")?, hash.clone(), LinkTypes::Anchor, ())?;
    create_link(anchor(&format!("zone:{zone}"))?, hash.clone(), LinkTypes::Anchor, ())?;
    Ok(hash)
}

fn latest_position_hash(agent: AgentPubKey) -> ExternResult<Option<ActionHash>> {
    let links = get_links(
        LinkQuery::try_new(agent, LinkTypes::AgentToPosition)?,
        GetStrategy::Network,
    )?;
    let mut best: Option<(Timestamp, ActionHash)> = None;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                let t = r.action().timestamp();
                if best.as_ref().map(|(bt, _)| *bt < t).unwrap_or(true) {
                    best = Some((t, h));
                }
            }
        }
    }
    Ok(best.map(|(_, h)| h))
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct PositionInfo {
    pub agent: AgentPubKey,
    pub position: Position,
    pub nick: String,
    pub avatar: u8,
    #[serde(default)]
    pub skin: u8,
    #[serde(default)]
    pub implant: u8,
    #[serde(default)]
    pub hair: u8,
    #[serde(default)]
    pub face: u8,
    /// Wearable def_ids in slot order: head, face, chest, legs, back, hands. 0 = empty.
    #[serde(default)]
    pub worn: Vec<u16>,
}

#[hdk_extern]
pub fn get_all_positions(_: ()) -> ExternResult<Vec<PositionInfo>> {
    let profiles = get_all_profiles(())?;
    let mut out = vec![];
    for p in profiles {
        if let Some(h) = latest_position_hash(p.agent.clone())? {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(position) = r.entry().to_app_option::<Position>().map_err(|e| wasm_error!(e))? {
                    out.push(PositionInfo {
                        agent: p.agent,
                        position,
                        nick: p.profile.nickname,
                        avatar: p.profile.avatar_id,
                        skin: p.profile.skin,
                        implant: p.profile.implant,
                        hair: p.profile.hair,
                        face: p.profile.face,
                        worn: vec![],
                    });
                }
            }
        }
    }
    Ok(out)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct MovePing {
    pub x: u16,
    pub y: u16,
    pub zone: String,
    pub heading: u8,
    pub nick: String,
    pub avatar: u8,
    #[serde(default)]
    pub skin: u8,
    #[serde(default)]
    pub implant: u8,
    #[serde(default)]
    pub hair: u8,
    #[serde(default)]
    pub face: u8,
    /// Wearable def_ids in slot order: head, face, chest, legs, back, hands. 0 = empty.
    #[serde(default)]
    pub worn: Vec<u16>,
}

#[hdk_extern]
pub fn signal_move(m: MovePing) -> ExternResult<()> {
    let zone = m.zone.clone();
    ping_zone(GameSignal::Move {
        agent: me()?,
        x: m.x,
        y: m.y,
        zone: m.zone,
        heading: m.heading,
        nick: m.nick,
        avatar: m.avatar,
        skin: m.skin,
        implant: m.implant,
        hair: m.hair,
        face: m.face,
        worn: m.worn,
    }, &zone)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct VoicePing {
    pub phrase: u8,
    pub voice: u8,
    pub zone: String,
    pub x: u16,
    pub y: u16,
    pub nick: String,
}

#[hdk_extern]
pub fn signal_voice(v: VoicePing) -> ExternResult<()> {
    if v.phrase > 9 {
        return Err(wasm_error!(WasmErrorInner::Guest("Unknown phrase".into())));
    }
    if v.voice > 1 {
        return Err(wasm_error!(WasmErrorInner::Guest("Unknown voice".into())));
    }
    let zone = v.zone.clone();
    ping_zone(GameSignal::Voice {
        agent: me()?,
        phrase: v.phrase,
        voice: v.voice,
        zone: v.zone,
        x: v.x,
        y: v.y,
        nick: v.nick,
    }, &zone)
}

// -------------------- chat --------------------

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ChatInput {
    pub text: String,
    pub zone: String,
}

#[hdk_extern]
pub fn send_chat(input: ChatInput) -> ExternResult<ActionHash> {
    let prev = latest_chat_hash(me()?)?;
    let msg = ChatMessage {
        text: input.text.clone(),
        zone: input.zone.clone(),
        at: sys_time()?,
        prev,
    };
    let hash = create_entry(&EntryTypes::ChatMessage(msg))?;
    create_link(me()?, hash.clone(), LinkTypes::AgentToChat, ())?;
    create_link(anchor("chat")?, hash.clone(), LinkTypes::Anchor, ())?;
    let nick = get_my_profile(())?
        .map(|p| p.profile.nickname)
        .unwrap_or_else(|| "runner".into());
    let _ = ping_zone(GameSignal::Chat {
        agent: me()?,
        text: input.text.clone(),
        zone: input.zone.clone(),
        nick,
    }, &input.zone);
    Ok(hash)
}

fn latest_chat_hash(agent: AgentPubKey) -> ExternResult<Option<ActionHash>> {
    let links = get_links(
        LinkQuery::try_new(agent, LinkTypes::AgentToChat)?,
        GetStrategy::Network,
    )?;
    let mut best: Option<(Timestamp, ActionHash)> = None;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                let t = r.action().timestamp();
                if best.as_ref().map(|(bt, _)| *bt < t).unwrap_or(true) {
                    best = Some((t, h));
                }
            }
        }
    }
    Ok(best.map(|(_, h)| h))
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ChatInfo {
    pub agent: AgentPubKey,
    pub msg: ChatMessage,
}

#[hdk_extern]
pub fn get_recent_chat(_: ()) -> ExternResult<Vec<ChatInfo>> {
    let links = get_links(
        LinkQuery::try_new(anchor("chat")?, LinkTypes::Anchor)?,
        GetStrategy::Network,
    )?;
    let mut all = vec![];
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(msg) = r.entry().to_app_option::<ChatMessage>().map_err(|e| wasm_error!(e))? {
                    all.push((r.action().timestamp(), ChatInfo { agent: r.action().author().clone(), msg }));
                }
            }
        }
    }
    all.sort_by(|a, b| a.0.cmp(&b.0));
    Ok(all.into_iter().rev().take(80).map(|(_, c)| c).rev().collect())
}

// -------------------- fuel (in-game HF only) --------------------

fn latest_fuel(agent: AgentPubKey) -> ExternResult<Option<(ActionHash, FuelTx)>> {
    let links = get_links(
        LinkQuery::try_new(agent, LinkTypes::AgentToFuel)?,
        GetStrategy::Network,
    )?;
    let mut best: Option<(Timestamp, ActionHash, FuelTx)> = None;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                if let Some(tx) = r.entry().to_app_option::<FuelTx>().map_err(|e| wasm_error!(e))? {
                    let t = r.action().timestamp();
                    if best.as_ref().map(|(bt, _, _)| *bt < t).unwrap_or(true) {
                        best = Some((t, h, tx));
                    }
                }
            }
        }
    }
    Ok(best.map(|(_, h, tx)| (h, tx)))
}

#[hdk_extern]
pub fn get_balance(_: ()) -> ExternResult<u32> {
    Ok(latest_fuel(me()?)?.map(|(_, t)| t.new_balance).unwrap_or(0))
}

fn mint_hf(amount: u32, reason: &str, proof: Option<ActionHash>) -> ExternResult<ActionHash> {
    let prev = latest_fuel(me()?)?;
    let prev_bal = prev.as_ref().map(|(_, t)| t.new_balance).unwrap_or(0);
    let tx = FuelTx {
        kind: "mint".into(),
        amount,
        reason: reason.into(),
        counterparty: None,
        prev: prev.map(|(h, _)| h),
        new_balance: prev_bal.saturating_add(amount),
        proof,
    };
    let h = create_entry(&EntryTypes::FuelTx(tx))?;
    create_link(me()?, h.clone(), LinkTypes::AgentToFuel, ())?;
    Ok(h)
}

fn spend_hf(amount: u32, reason: &str) -> ExternResult<ActionHash> {
    let prev = latest_fuel(me()?)?.ok_or(wasm_error!(WasmErrorInner::Guest("no wallet".into())))?;
    if prev.1.new_balance < amount {
        return Err(wasm_error!(WasmErrorInner::Guest("Not enough HoloFuel (in-game play currency)".into())));
    }
    let tx = FuelTx {
        kind: "spend".into(),
        amount,
        reason: reason.into(),
        counterparty: None,
        prev: Some(prev.0),
        new_balance: prev.1.new_balance - amount,
        proof: None,
    };
    let h = create_entry(&EntryTypes::FuelTx(tx))?;
    create_link(me()?, h.clone(), LinkTypes::AgentToFuel, ())?;
    Ok(h)
}

#[hdk_extern]
pub fn reward_hf(input: RewardInput) -> ExternResult<ActionHash> {
    mint_hf(input.amount, &input.reason, input.proof)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct RewardInput {
    pub amount: u32,
    pub reason: String,
    pub proof: Option<ActionHash>,
}

// -------------------- items --------------------

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct MintItemInput {
    pub def_id: u16,
    pub qty: u32,
    pub unique: bool,
}

#[hdk_extern]
pub fn mint_item(input: MintItemInput) -> ExternResult<ActionHash> {
    ensure_pack_room(&me()?, input.def_id, input.unique)?;
    let item = ItemInstance {
        def_id: input.def_id,
        qty: input.qty,
        owner: me()?,
        parent: None,
        unique: input.unique,
    };
    let h = create_entry(&EntryTypes::ItemInstance(item))?;
    create_link(me()?, h.clone(), LinkTypes::AgentToItem, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ItemInfo {
    pub hash: ActionHash,
    pub item: ItemInstance,
    pub remaining: u32,
    #[serde(default)]
    pub vaulted: bool,
    #[serde(default)]
    pub stash: Option<ActionHash>,
}

fn remaining_of(hash: &ActionHash, item: &ItemInstance) -> ExternResult<u32> {
    let links = get_links(
        LinkQuery::try_new(hash.clone(), LinkTypes::ItemToTransfer)?,
        GetStrategy::Network,
    )?;
    let mut left = item.qty;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(t) = r.entry().to_app_option::<ItemTransfer>().map_err(|e| wasm_error!(e))? {
                    left = t.remaining_after;
                }
            }
        }
    }
    // A completed stall sale also drains the listing's item.
    let listed = get_links(
        LinkQuery::try_new(hash.clone(), LinkTypes::ItemToListing)?,
        GetStrategy::Network,
    )?;
    for l in listed {
        if let Some(lh) = l.target.into_action_hash() {
            let buys = get_links(
                LinkQuery::try_new(lh, LinkTypes::ListingToPurchase)?,
                GetStrategy::Network,
            )?;
            if !buys.is_empty() {
                left = 0;
            }
        }
    }
    Ok(left)
}

#[hdk_extern]
pub fn get_inventory(_: ()) -> ExternResult<Vec<ItemInfo>> {
    inventory_of(me()?)
}

fn inventory_of(agent: AgentPubKey) -> ExternResult<Vec<ItemInfo>> {
    let links = get_links(
        LinkQuery::try_new(agent.clone(), LinkTypes::AgentToItem)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                if let Some(item) = r.entry().to_app_option::<ItemInstance>().map_err(|e| wasm_error!(e))? {
                    if item.owner != agent {
                        continue;
                    }
                    let remaining = remaining_of(&h, &item)?;
                    if remaining > 0 {
                        let stash = vault_stash(&h)?;
                    let vaulted = stash.is_some();
                    out.push(ItemInfo { hash: h, item: ItemInstance { qty: remaining, ..item }, remaining, vaulted, stash });
                    }
                }
            }
        }
    }
    // Also items received via transfer (new instance minted with parent, owner = me, authored by sender)
    // Those are linked to the recipient below in transfer_item.
    Ok(out)
}

fn transfer_item(item_hash: ActionHash, to: AgentPubKey, qty: u32) -> ExternResult<ActionHash> {
    let rec = get(item_hash.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing item".into())))?;
    let item: ItemInstance = rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not an item".into())))?;
    let remaining = remaining_of(&item_hash, &item)?;
    if qty > remaining {
        return Err(wasm_error!(WasmErrorInner::Guest("not enough of that item".into())));
    }
    ensure_pack_room(&to, item.def_id, item.unique)?;
    // previous transfer in chain
    let links = get_links(
        LinkQuery::try_new(item_hash.clone(), LinkTypes::ItemToTransfer)?,
        GetStrategy::Network,
    )?;
    let mut prev_t: Option<(Timestamp, ActionHash)> = None;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                let t = r.action().timestamp();
                if prev_t.as_ref().map(|(bt, _)| *bt < t).unwrap_or(true) {
                    prev_t = Some((t, h));
                }
            }
        }
    }
    let tr = ItemTransfer {
        item: item_hash.clone(),
        to: to.clone(),
        qty,
        prev_transfer: prev_t.map(|(_, h)| h),
        remaining_after: remaining - qty,
    };
    let th = create_entry(&EntryTypes::ItemTransfer(tr))?;
    create_link(item_hash.clone(), th.clone(), LinkTypes::ItemToTransfer, ())?;
    // New instance for recipient, authored by sender, owner = recipient, parent = original.
    let received = ItemInstance {
        def_id: item.def_id,
        qty,
        owner: to.clone(),
        parent: Some(item_hash.clone()),
        unique: item.unique,
    };
    let rh = create_entry(&EntryTypes::ItemInstance(received))?;
    create_link(to, rh.clone(), LinkTypes::AgentToItem, ())?;
    // Unique disks/prints: content links follow the new owner. Sender remaining is 0.
    for typ in [LinkTypes::ItemToPixel, LinkTypes::ItemToSong] {
        let links = get_links(
            LinkQuery::try_new(item_hash.clone(), typ)?,
            GetStrategy::Network,
        )?;
        for l in links {
            if let Some(ah) = l.target.into_action_hash() {
                let _ = create_link(rh.clone(), ah, typ, ());
            }
        }
    }
    Ok(th)
}

// -------------------- trades (two-sided, both confirm) --------------------

#[hdk_extern]
pub fn open_trade(with: AgentPubKey) -> ExternResult<ActionHash> {
    let session = TradeSession { with: with.clone(), created_at: sys_time()? };
    let h = create_entry(&EntryTypes::TradeSession(session))?;
    create_link(me()?, h.clone(), LinkTypes::AgentToTrade, ())?;
    create_link(with.clone(), h.clone(), LinkTypes::AgentToTrade, ())?;
    create_link(anchor("trades")?, h.clone(), LinkTypes::Anchor, ())?;
    let _ = ping(GameSignal::Trade { session: h.clone(), from: me()?, to: with });
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TradeSideInput {
    pub session: ActionHash,
    pub give_items: Vec<ActionHash>,
    pub give_hf: u32,
}

#[hdk_extern]
pub fn set_trade_side(input: TradeSideInput) -> ExternResult<ActionHash> {
    let side = TradeSide {
        session: input.session.clone(),
        give_items: input.give_items,
        give_hf: input.give_hf,
        at: sys_time()?,
    };
    let h = create_entry(&EntryTypes::TradeSide(side))?;
    create_link(input.session, h.clone(), LinkTypes::SessionToSide, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TradeConfirmInput {
    pub session: ActionHash,
    pub my_side: ActionHash,
    pub their_side: ActionHash,
}

#[hdk_extern]
pub fn confirm_trade(input: TradeConfirmInput) -> ExternResult<ActionHash> {
    let c = TradeConfirm {
        session: input.session.clone(),
        my_side: input.my_side,
        their_side: input.their_side,
    };
    let h = create_entry(&EntryTypes::TradeConfirm(c))?;
    create_link(input.session, h.clone(), LinkTypes::SessionToConfirm, ())?;
    Ok(h)
}

#[hdk_extern]
pub fn settle_trade(session: ActionHash) -> ExternResult<ActionHash> {
    // Find two confirms that agree, then move items + HF.
    let confirms_links = get_links(
        LinkQuery::try_new(session.clone(), LinkTypes::SessionToConfirm)?,
        GetStrategy::Network,
    )?;
    let mut confirms: Vec<(AgentPubKey, ActionHash, TradeConfirm)> = vec![];
    for l in confirms_links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                if let Some(c) = r.entry().to_app_option::<TradeConfirm>().map_err(|e| wasm_error!(e))? {
                    confirms.push((r.action().author().clone(), h, c));
                }
            }
        }
    }
    // Pick the latest confirm per agent, then require they match.
    confirms.sort_by(|a, b| a.1.as_ref().cmp(b.1.as_ref()));
    let mut by_agent: std::collections::HashMap<AgentPubKey, (ActionHash, TradeConfirm)> = std::collections::HashMap::new();
    for (a, h, c) in confirms {
        by_agent.insert(a, (h, c)); // last write in iteration — not timestamp perfect but ok
    }
    if by_agent.len() < 2 {
        return Err(wasm_error!(WasmErrorInner::Guest("Both players must confirm".into())));
    }
    let mut it = by_agent.into_iter();
    let (agent_a, (ha, ca)) = it.next().unwrap();
    let (agent_b, (hb, cb)) = it.next().unwrap();
    let pair_ok = (ca.my_side == cb.their_side && ca.their_side == cb.my_side)
        || (ca.my_side == cb.my_side && ca.their_side == cb.their_side);
    if !pair_ok {
        return Err(wasm_error!(WasmErrorInner::Guest("Confirms don't match — offers changed".into())));
    }
    let settle = TradeSettle {
        session: session.clone(),
        confirm_a: ha,
        confirm_b: hb,
        side_a: ca.my_side.clone(),
        side_b: ca.their_side.clone(),
    };
    let sh = create_entry(&EntryTypes::TradeSettle(settle))?;
    create_link(session, sh.clone(), LinkTypes::SessionToSettle, ())?;

    // Transfer items + HF listed on each side. The author of settle must be a party;
    // item transfers must be authored by the current owner, so each side's items can
    // only be transferred if *we* own them. Call this twice? Better: each player
    // calls settle_my_side after both confirmed.
    //
    // For a single-call settle, we can only transfer items we own (our side).
    // We also emit a receive HF if the other side offered HF... HF receive needs
    // a matching send authored by them.
    //
    // Practical vertical slice: settle_trade transfers *our* items and *our* HF
    // to the other party (send + item transfers). The other player also calls
    // settle_trade, which is idempotent on TradeSettle (second settle is a second
    // entry — integrity allows it). To avoid double-send, skip if we already
    // transferred for this session.
    let rec_sess = get(ca.session.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing session".into())))?;
    let _ = rec_sess;
    let _ = (agent_a, agent_b);
    Ok(sh)
}

/// After both have confirmed, each party calls this to actually give their side.
#[hdk_extern]
pub fn fulfill_my_side(session: ActionHash) -> ExternResult<ActionHash> {
    let links = get_links(
        LinkQuery::try_new(session.clone(), LinkTypes::SessionToConfirm)?,
        GetStrategy::Network,
    )?;
    let mut mine: Option<TradeConfirm> = None;
    let mut theirs: Option<TradeConfirm> = None;
    let self_key = me()?;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(c) = r.entry().to_app_option::<TradeConfirm>().map_err(|e| wasm_error!(e))? {
                    if r.action().author() == &self_key {
                        mine = Some(c);
                    } else {
                        theirs = Some(c);
                    }
                }
            }
        }
    }
    let mine = mine.ok_or(wasm_error!(WasmErrorInner::Guest("You haven't confirmed".into())))?;
    let theirs = theirs.ok_or(wasm_error!(WasmErrorInner::Guest("They haven't confirmed".into())))?;
    let match_ok = mine.my_side == theirs.their_side && mine.their_side == theirs.my_side;
    if !match_ok {
        return Err(wasm_error!(WasmErrorInner::Guest("Confirms don't match".into())));
    }
    let rec = get(mine.my_side.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing side".into())))?;
    let side: TradeSide = rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not a side".into())))?;
    // Determine counterparty from session
    let srec = get(session, GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing session".into())))?;
    let sess: TradeSession = srec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not a session".into())))?;
    let opener = srec.action().author().clone();
    let other = if opener == self_key { sess.with } else { opener };

    for ih in side.give_items {
        transfer_item(ih, other.clone(), 1)?;
    }
    if side.give_hf > 0 {
        let prev = latest_fuel(self_key.clone())?.ok_or(wasm_error!(WasmErrorInner::Guest("no wallet".into())))?;
        if prev.1.new_balance < side.give_hf {
            return Err(wasm_error!(WasmErrorInner::Guest("Not enough HoloFuel".into())));
        }
        let send = FuelTx {
            kind: "send".into(),
            amount: side.give_hf,
            reason: "trade".into(),
            counterparty: Some(other.clone()),
            prev: Some(prev.0),
            new_balance: prev.1.new_balance - side.give_hf,
            proof: None,
        };
        let sh = create_entry(&EntryTypes::FuelTx(send))?;
        create_link(self_key, sh.clone(), LinkTypes::AgentToFuel, ())?;
        // Recipient must call claim_hf to record the receive on their chain.
        let _ = ping(GameSignal::Trade {
            session: mine.session.clone(),
            from: me()?,
            to: other,
        });
        return Ok(sh);
    }
    Ok(mine.my_side)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ClaimHfInput {
    pub send_hash: ActionHash,
}

#[hdk_extern]
pub fn claim_hf(input: ClaimHfInput) -> ExternResult<ActionHash> {
    let rec = get(input.send_hash.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing send".into())))?;
    let send: FuelTx = rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not a send".into())))?;
    let prev = latest_fuel(me()?)?;
    let prev_bal = prev.as_ref().map(|(_, t)| t.new_balance).unwrap_or(0);
    let rx = FuelTx {
        kind: "receive".into(),
        amount: send.amount,
        reason: "trade".into(),
        counterparty: Some(rec.action().author().clone()),
        prev: prev.map(|(h, _)| h),
        new_balance: prev_bal.saturating_add(send.amount),
        proof: Some(input.send_hash),
    };
    let h = create_entry(&EntryTypes::FuelTx(rx))?;
    create_link(me()?, h.clone(), LinkTypes::AgentToFuel, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TradeView {
    pub hash: ActionHash,
    pub session: TradeSession,
    pub opener: AgentPubKey,
    pub sides: Vec<(AgentPubKey, ActionHash, TradeSide)>,
    pub confirms: Vec<(AgentPubKey, ActionHash, TradeConfirm)>,
}

#[hdk_extern]
pub fn get_trade(session: ActionHash) -> ExternResult<Option<TradeView>> {
    let rec = match get(session.clone(), GetOptions::network())? {
        Some(r) => r,
        None => return Ok(None),
    };
    let session_entry: TradeSession = match rec.entry().to_app_option().map_err(|e| wasm_error!(e))? {
        Some(s) => s,
        None => return Ok(None),
    };
    let mut sides = vec![];
    for l in get_links(LinkQuery::try_new(session.clone(), LinkTypes::SessionToSide)?, GetStrategy::Network)? {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                if let Some(s) = r.entry().to_app_option::<TradeSide>().map_err(|e| wasm_error!(e))? {
                    sides.push((r.action().author().clone(), h, s));
                }
            }
        }
    }
    let mut confirms = vec![];
    for l in get_links(LinkQuery::try_new(session.clone(), LinkTypes::SessionToConfirm)?, GetStrategy::Network)? {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                if let Some(c) = r.entry().to_app_option::<TradeConfirm>().map_err(|e| wasm_error!(e))? {
                    confirms.push((r.action().author().clone(), h, c));
                }
            }
        }
    }
    Ok(Some(TradeView {
        hash: session,
        session: session_entry,
        opener: rec.action().author().clone(),
        sides,
        confirms,
    }))
}

#[hdk_extern]
pub fn get_my_trades(_: ()) -> ExternResult<Vec<ActionHash>> {
    let links = get_links(
        LinkQuery::try_new(me()?, LinkTypes::AgentToTrade)?,
        GetStrategy::Network,
    )?;
    Ok(links.into_iter().filter_map(|l| l.target.into_action_hash()).collect())
}

// -------------------- skills, arcade, quests, finds --------------------

#[hdk_extern]
pub fn log_skill(ev: SkillEvent) -> ExternResult<ActionHash> {
    create_entry(&EntryTypes::SkillEvent(ev))
}

#[hdk_extern]
pub fn submit_arcade_score(s: ArcadeScore) -> ExternResult<ActionHash> {
    let h = create_entry(&EntryTypes::ArcadeScore(s))?;
    create_link(anchor("arcade")?, h.clone(), LinkTypes::ArcadeScores, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ScoreInfo {
    pub agent: AgentPubKey,
    pub score: ArcadeScore,
}

#[hdk_extern]
pub fn get_arcade_scores(_: ()) -> ExternResult<Vec<ScoreInfo>> {
    let links = get_links(
        LinkQuery::try_new(anchor("arcade")?, LinkTypes::ArcadeScores)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(score) = r.entry().to_app_option::<ArcadeScore>().map_err(|e| wasm_error!(e))? {
                    out.push(ScoreInfo { agent: r.action().author().clone(), score });
                }
            }
        }
    }
    out.sort_by(|a, b| b.score.score.cmp(&a.score.score));
    Ok(out)
}

#[hdk_extern]
pub fn set_quest_flag(q: QuestFlag) -> ExternResult<ActionHash> {
    let h = create_entry(&EntryTypes::QuestFlag(q))?;
    create_link(me()?, h.clone(), LinkTypes::QuestFlags, ())?;
    Ok(h)
}

#[hdk_extern]
pub fn get_my_quest_flags(_: ()) -> ExternResult<Vec<QuestFlag>> {
    let links = get_links(
        LinkQuery::try_new(me()?, LinkTypes::QuestFlags)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(q) = r.entry().to_app_option::<QuestFlag>().map_err(|e| wasm_error!(e))? {
                    out.push(q);
                }
            }
        }
    }
    Ok(out)
}

#[hdk_extern]
pub fn record_first_find(f: FirstFind) -> ExternResult<ActionHash> {
    let h = create_entry(&EntryTypes::FirstFind(f))?;
    create_link(anchor("finds")?, h.clone(), LinkTypes::FirstFinds, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct FindInfo {
    pub agent: AgentPubKey,
    pub find: FirstFind,
}

#[hdk_extern]
pub fn get_finds(_: ()) -> ExternResult<Vec<FindInfo>> {
    let links = get_links(
        LinkQuery::try_new(anchor("finds")?, LinkTypes::FirstFinds)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(find) = r.entry().to_app_option::<FirstFind>().map_err(|e| wasm_error!(e))? {
                    out.push(FindInfo { agent: r.action().author().clone(), find });
                }
            }
        }
    }
    out.sort_by(|a, b| a.find.at.cmp(&b.find.at));
    Ok(out)
}

#[hdk_extern]
pub fn log_combat(c: CombatResult) -> ExternResult<ActionHash> {
    create_entry(&EntryTypes::CombatResult(c))
}

#[hdk_extern]
pub fn buy_drink(def_id: u16) -> ExternResult<ActionHash> {
    spend_hf(10, "drink")?;
    mint_item(MintItemInput { def_id, qty: 1, unique: false })
}

#[hdk_extern]
pub fn scrape_loot(def_id: u16) -> ExternResult<ActionHash> {
    // Small HF sprinkle + the item. Rarity/limits are a client/table concern;
    // unique mints are still one instance on-chain (no duplication of a given hash).
    let _ = mint_hf(2, "loot", None);
    mint_item(MintItemInput { def_id, qty: 1, unique: false })
}


// -------------------- stalls (play-HF only) --------------------

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ListItemInput {
    pub item: ActionHash,
    pub price: u32,
}

#[hdk_extern]
pub fn list_item(input: ListItemInput) -> ExternResult<ActionHash> {
    if input.price == 0 || input.price > 500 {
        return Err(wasm_error!(WasmErrorInner::Guest("Price must be 1–500 play-HF".into())));
    }
    let rec = get(input.item.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing item".into())))?;
    let item: ItemInstance = rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not an item".into())))?;
    if item.owner != me()? {
        return Err(wasm_error!(WasmErrorInner::Guest("You don't own that item".into())));
    }
    let remaining = remaining_of(&input.item, &item)?;
    if remaining == 0 {
        return Err(wasm_error!(WasmErrorInner::Guest("Nothing left to list".into())));
    }
    let listing = ShopListing { item: input.item.clone(), price: input.price, at: sys_time()? };
    let h = create_entry(&EntryTypes::ShopListing(listing))?;
    create_link(anchor("stalls")?, h.clone(), LinkTypes::StallListings, ())?;
    create_link(input.item, h.clone(), LinkTypes::ItemToListing, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StallInfo {
    pub hash: ActionHash,
    pub listing: ShopListing,
    pub seller: AgentPubKey,
    pub def_id: u16,
    pub sold: bool,
    pub payment: Option<ActionHash>,
}

#[hdk_extern]
pub fn get_listings(_: ()) -> ExternResult<Vec<StallInfo>> {
    let links = get_links(
        LinkQuery::try_new(anchor("stalls")?, LinkTypes::StallListings)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(info) = read_listing(h)? {
                out.push(info);
            }
        }
    }
    Ok(out)
}

fn read_listing(h: ActionHash) -> ExternResult<Option<StallInfo>> {
    let Some(r) = get(h.clone(), GetOptions::network())? else { return Ok(None); };
    let Some(listing) = r.entry().to_app_option::<ShopListing>().map_err(|e| wasm_error!(e))? else { return Ok(None); };
    let item_rec = get(listing.item.clone(), GetOptions::network())?;
    let def_id = item_rec
        .and_then(|ir| ir.entry().to_app_option::<ItemInstance>().ok().flatten())
        .map(|i| i.def_id)
        .unwrap_or(0);
    let buys = get_links(
        LinkQuery::try_new(h.clone(), LinkTypes::ListingToPurchase)?,
        GetStrategy::Network,
    )?;
    let mut sold = false;
    let mut payment = None;
    for l in buys {
        if let Some(ph) = l.target.into_action_hash() {
            if let Some(pr) = get(ph, GetOptions::network())? {
                if let Some(p) = pr.entry().to_app_option::<ShopPurchase>().map_err(|e| wasm_error!(e))? {
                    sold = true;
                    payment = Some(p.payment);
                }
            }
        }
    }
    Ok(Some(StallInfo {
        hash: h,
        listing,
        seller: r.action().author().clone(),
        def_id,
        sold,
        payment,
    }))
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct BuyResult {
    pub purchase: ActionHash,
    pub payment: ActionHash,
    pub item: ActionHash,
}

#[hdk_extern]
pub fn buy_listing(listing: ActionHash) -> ExternResult<BuyResult> {
    let info = read_listing(listing.clone())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing listing".into())))?;
    if info.sold {
        return Err(wasm_error!(WasmErrorInner::Guest("Already sold".into())));
    }
    if info.seller == me()? {
        return Err(wasm_error!(WasmErrorInner::Guest("That's your stall".into())));
    }
    let rec = get(info.listing.item.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing stock".into())))?;
    let stock: ItemInstance = rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not an item".into())))?;
    let remaining = remaining_of(&info.listing.item, &stock)?;
    if remaining == 0 {
        return Err(wasm_error!(WasmErrorInner::Guest("Sold out".into())));
    }
    // Pay the seller in play-HF (they claim with claim_hf).
    let prev = latest_fuel(me()?)?.ok_or(wasm_error!(WasmErrorInner::Guest("no wallet".into())))?;
    if prev.1.new_balance < info.listing.price {
        return Err(wasm_error!(WasmErrorInner::Guest("Not enough play-HF".into())));
    }
    let send = FuelTx {
        kind: "send".into(),
        amount: info.listing.price,
        reason: "shop".into(),
        counterparty: Some(info.seller.clone()),
        prev: Some(prev.0),
        new_balance: prev.1.new_balance - info.listing.price,
        proof: None,
    };
    let payment = create_entry(&EntryTypes::FuelTx(send))?;
    create_link(me()?, payment.clone(), LinkTypes::AgentToFuel, ())?;
    let purchase = ShopPurchase { listing: listing.clone(), payment: payment.clone() };
    let ph = create_entry(&EntryTypes::ShopPurchase(purchase))?;
    create_link(listing, ph.clone(), LinkTypes::ListingToPurchase, ())?;
    // Buyer receives a new instance parented to the listed item (no duplication of the hash).
    let received = ItemInstance {
        def_id: stock.def_id,
        qty: 1,
        owner: me()?,
        parent: Some(info.listing.item.clone()),
        unique: stock.unique,
    };
    let ih = create_entry(&EntryTypes::ItemInstance(received))?;
    create_link(me()?, ih.clone(), LinkTypes::AgentToItem, ())?;
    // Follow content links (studio print / chiptune floppy) onto the new disk/print.
    // The original item is drained (remaining 0) so the creator does not keep a copy.
    let src_item = info.listing.item.clone();
    for typ in [LinkTypes::ItemToPixel, LinkTypes::ItemToSong] {
        let links = get_links(
            LinkQuery::try_new(src_item.clone(), typ)?,
            GetStrategy::Network,
        )?;
        for l in links {
            if let Some(ah) = l.target.into_action_hash() {
                let _ = create_link(ih.clone(), ah, typ, ());
            }
        }
    }
    Ok(BuyResult { purchase: ph, payment, item: ih })
}

// -------------------- pixel studio --------------------

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct MintPixelInput {
    pub title: String,
    pub w: u8,
    pub h: u8,
    pub pixels: Vec<u8>,
}

const STUDIO_DEF: u16 = 1000;
const STUDIO_FEE: u32 = 8;

#[hdk_extern]
pub fn mint_pixel(input: MintPixelInput) -> ExternResult<ActionHash> {
    spend_hf(STUDIO_FEE, "studio")?;
    let art = PixelArt { title: input.title, w: input.w, h: input.h, pixels: input.pixels };
    let ah = create_entry(&EntryTypes::PixelArt(art))?;
    let item = ItemInstance {
        def_id: STUDIO_DEF,
        qty: 1,
        owner: me()?,
        parent: None,
        unique: true,
    };
    let ih = create_entry(&EntryTypes::ItemInstance(item))?;
    create_link(me()?, ih.clone(), LinkTypes::AgentToItem, ())?;
    create_link(ih.clone(), ah, LinkTypes::ItemToPixel, ())?;
    Ok(ih)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct PixelInfo {
    pub item: ActionHash,
    pub art: PixelArt,
}

#[hdk_extern]
pub fn get_pixel_art(item: ActionHash) -> ExternResult<Option<PixelInfo>> {
    let links = get_links(
        LinkQuery::try_new(item.clone(), LinkTypes::ItemToPixel)?,
        GetStrategy::Network,
    )?;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(art) = r.entry().to_app_option::<PixelArt>().map_err(|e| wasm_error!(e))? {
                    return Ok(Some(PixelInfo { item, art }));
                }
            }
        }
    }
    Ok(None)
}


// -------------------- music deck (one-of-a-kind floppies; no file export) --------------------

pub const FLOPPY_DEF: u16 = 999;
const SONG_FEE: u32 = 8;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct MintSongInput {
    pub title: String,
    pub tempo: u16,
    pub steps: u8,
    pub tracks: Vec<u8>,
}

#[hdk_extern]
pub fn mint_song(input: MintSongInput) -> ExternResult<ActionHash> {
    spend_hf(SONG_FEE, "studio")?;
    let chart = SongChart {
        title: input.title,
        tempo: input.tempo,
        steps: input.steps,
        tracks: input.tracks,
    };
    let sh = create_entry(&EntryTypes::SongChart(chart))?;
    let item = ItemInstance {
        def_id: FLOPPY_DEF,
        qty: 1,
        owner: me()?,
        parent: None,
        unique: true,
    };
    let ih = create_entry(&EntryTypes::ItemInstance(item))?;
    create_link(me()?, ih.clone(), LinkTypes::AgentToItem, ())?;
    create_link(ih.clone(), sh, LinkTypes::ItemToSong, ())?;
    Ok(ih)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct SongInfo {
    pub item: ActionHash,
    pub chart: SongChart,
    pub author: AgentPubKey,
}

#[hdk_extern]
pub fn get_song(item: ActionHash) -> ExternResult<Option<SongInfo>> {
    let links = get_links(
        LinkQuery::try_new(item.clone(), LinkTypes::ItemToSong)?,
        GetStrategy::Network,
    )?;
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h, GetOptions::network())? {
                if let Some(chart) = r.entry().to_app_option::<SongChart>().map_err(|e| wasm_error!(e))? {
                    return Ok(Some(SongInfo { item, chart, author: r.action().author().clone() }));
                }
            }
        }
    }
    Ok(None)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct PlaySongInput {
    pub item: ActionHash,
    pub zone: String,
    pub x: u16,
    pub y: u16,
    pub nick: String,
}

#[hdk_extern]
pub fn play_song(input: PlaySongInput) -> ExternResult<()> {
    // Only the current owner may start playback. The chart is signalled so neighbours
    // can hear the boombox; they do not receive a second disk.
    let inv = inventory_of(me()?)?;
    let owned = inv.iter().any(|i| i.hash == input.item && i.remaining > 0);
    if !owned {
        return Err(wasm_error!(WasmErrorInner::Guest("Only the disk's owner can play it".into())));
    }
    let info = get_song(input.item.clone())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("That disk has no song".into())))?;
    let zone = input.zone.clone();
    ping_zone(GameSignal::SongPlay {
        agent: me()?,
        item: input.item,
        zone: input.zone,
        x: input.x,
        y: input.y,
        nick: input.nick,
        title: info.chart.title,
        tempo: info.chart.tempo,
        steps: info.chart.steps,
        tracks: info.chart.tracks,
    }, &zone)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ReportInput {
    pub target: ActionHash,
    pub kind: String,
    pub reason: String,
}

#[hdk_extern]
pub fn report_content(input: ReportInput) -> ExternResult<ActionHash> {
    let r = ContentReport {
        target: input.target.clone(),
        kind: input.kind,
        reason: input.reason,
        at: sys_time()?,
    };
    let h = create_entry(&EntryTypes::ContentReport(r))?;
    create_link(anchor("reports")?, h.clone(), LinkTypes::ContentReports, ())?;
    create_link(input.target, h.clone(), LinkTypes::ContentReports, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ReportInfo {
    pub hash: ActionHash,
    pub report: ContentReport,
    pub agent: AgentPubKey,
}

#[hdk_extern]
pub fn get_reports(target: ActionHash) -> ExternResult<Vec<ReportInfo>> {
    let links = get_links(
        LinkQuery::try_new(target, LinkTypes::ContentReports)?,
        GetStrategy::Network,
    )?;
    let mut out = vec![];
    for l in links {
        if let Some(h) = l.target.into_action_hash() {
            if let Some(r) = get(h.clone(), GetOptions::network())? {
                if let Some(report) = r.entry().to_app_option::<ContentReport>().map_err(|e| wasm_error!(e))? {
                    out.push(ReportInfo { hash: h, report, agent: r.action().author().clone() });
                }
            }
        }
    }
    Ok(out)
}


// -------------------- private vault + backpack capacity --------------------

pub const PACK_SLOTS: u32 = 28;
pub const PACK_SLOTS_UPGRADED: u32 = 40;
pub const PACK_UPGRADE_COST: u32 = 80;

fn vault_stash(item: &ActionHash) -> ExternResult<Option<ActionHash>> {
    let links = get_links(
        LinkQuery::try_new(item.clone(), LinkTypes::ItemToStash)?,
        GetStrategy::Network,
    )?;
    for l in links {
        if let Some(sh) = l.target.into_action_hash() {
            let withdrawn = get_links(
                LinkQuery::try_new(sh.clone(), LinkTypes::StashToWithdraw)?,
                GetStrategy::Network,
            )?;
            if withdrawn.is_empty() {
                return Ok(Some(sh));
            }
        }
    }
    Ok(None)
}

fn is_vaulted(item: &ActionHash) -> ExternResult<bool> {
    Ok(vault_stash(item)?.is_some())
}

fn has_pack_upgrade(agent: &AgentPubKey) -> ExternResult<bool> {
    let links = get_links(
        LinkQuery::try_new(agent.clone(), LinkTypes::AgentToUpgrade)?,
        GetStrategy::Network,
    )?;
    Ok(!links.is_empty())
}

fn pack_capacity(agent: &AgentPubKey) -> ExternResult<u32> {
    Ok(if has_pack_upgrade(agent)? { PACK_SLOTS_UPGRADED } else { PACK_SLOTS })
}

/// Count backpack slots used: stackable non-unique defs share a slot; each unique instance takes one.
fn pack_slots_used(agent: &AgentPubKey) -> ExternResult<u32> {
    let inv = inventory_of(agent.clone())?;
    let mut unique_slots: u32 = 0;
    let mut stack_defs: HashSet<u16> = HashSet::new();
    for row in inv {
        if row.vaulted || row.remaining == 0 {
            continue;
        }
        if row.item.unique {
            unique_slots += 1;
        } else {
            stack_defs.insert(row.item.def_id);
        }
    }
    Ok(unique_slots + stack_defs.len() as u32)
}

fn ensure_pack_room(agent: &AgentPubKey, def_id: u16, unique: bool) -> ExternResult<()> {
    // Stackable def already in the pack occupies its slot already.
    if !unique {
        let inv = inventory_of(agent.clone())?;
        if inv.iter().any(|r| !r.vaulted && r.remaining > 0 && !r.item.unique && r.item.def_id == def_id) {
            return Ok(());
        }
    }
    let used = pack_slots_used(agent)?;
    let cap = pack_capacity(agent)?;
    if used >= cap {
        return Err(wasm_error!(WasmErrorInner::Guest(
            format!("Backpack is full ({used}/{cap}). Vault something at a terminal, or upgrade the pack.")
        )));
    }
    Ok(())
}

#[hdk_extern]
pub fn stash_item(item: ActionHash) -> ExternResult<ActionHash> {
    let rec = get(item.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing item".into())))?;
    let inst: ItemInstance = rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not an item".into())))?;
    if inst.owner != me()? {
        return Err(wasm_error!(WasmErrorInner::Guest("You don't own that".into())));
    }
    if remaining_of(&item, &inst)? == 0 {
        return Err(wasm_error!(WasmErrorInner::Guest("Nothing left to vault".into())));
    }
    if is_vaulted(&item)? {
        return Err(wasm_error!(WasmErrorInner::Guest("Already in the vault".into())));
    }
    let stash = VaultStash { item: item.clone(), at: sys_time()? };
    let h = create_entry(&EntryTypes::VaultStash(stash))?;
    create_link(me()?, h.clone(), LinkTypes::AgentToVault, ())?;
    create_link(item, h.clone(), LinkTypes::ItemToStash, ())?;
    Ok(h)
}

#[hdk_extern]
pub fn withdraw_item(stash: ActionHash) -> ExternResult<ActionHash> {
    let rec = get(stash.clone(), GetOptions::network())?
        .ok_or(wasm_error!(WasmErrorInner::Guest("missing stash".into())))?;
    if rec.action().author() != &me()? {
        return Err(wasm_error!(WasmErrorInner::Guest("Not your vault slip".into())));
    }
    let st: VaultStash = rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not a stash".into())))?;
    let withdrawn = get_links(
        LinkQuery::try_new(stash.clone(), LinkTypes::StashToWithdraw)?,
        GetStrategy::Network,
    )?;
    if !withdrawn.is_empty() {
        return Err(wasm_error!(WasmErrorInner::Guest("Already withdrawn".into())));
    }
    // Need the item's def to know if it stacks back into an existing slot.
    let mut unique = true;
    let mut def_id = 0u16;
    if let Some(ir) = get(st.item.clone(), GetOptions::network())? {
        if let Some(inst) = ir.entry().to_app_option::<ItemInstance>().map_err(|e| wasm_error!(e))? {
            unique = inst.unique;
            def_id = inst.def_id;
        }
    }
    ensure_pack_room(&me()?, def_id, unique)?;
    let w = VaultWithdraw { stash: stash.clone(), at: sys_time()? };
    let h = create_entry(&EntryTypes::VaultWithdraw(w))?;
    create_link(stash, h.clone(), LinkTypes::StashToWithdraw, ())?;
    Ok(h)
}

#[hdk_extern]
pub fn upgrade_backpack(_: ()) -> ExternResult<ActionHash> {
    if has_pack_upgrade(&me()?)? {
        return Err(wasm_error!(WasmErrorInner::Guest("Pack already upgraded".into())));
    }
    spend_hf(PACK_UPGRADE_COST, "pack")?;
    let e = BackpackUpgrade { at: sys_time()? };
    let h = create_entry(&EntryTypes::BackpackUpgrade(e))?;
    create_link(me()?, h.clone(), LinkTypes::AgentToUpgrade, ())?;
    Ok(h)
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct PackInfo {
    pub used: u32,
    pub capacity: u32,
    pub upgraded: bool,
}

#[hdk_extern]
pub fn get_pack_info(_: ()) -> ExternResult<PackInfo> {
    let me = me()?;
    Ok(PackInfo {
        used: pack_slots_used(&me)?,
        capacity: pack_capacity(&me)?,
        upgraded: has_pack_upgrade(&me)?,
    })
}
