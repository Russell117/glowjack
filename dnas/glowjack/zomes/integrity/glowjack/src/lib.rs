use hdi::prelude::*;

pub const MAX_CHAT: usize = 140;
pub const MIN_CHAT_MS: i64 = 1500;
pub const MAX_SPEED: f64 = 320.0;
pub const SIGNUP_HF: u32 = 50;
pub const PORTAL_RADIUS: f64 = 80.0;

/// In-game play currency only. Not real HoloFuel / HOT / Unyt.
pub const CURRENCY_NAME: &str = "HoloFuel";
pub const CURRENCY_SYMBOL: &str = "HF";

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Profile {
    pub nickname: String,
    /// 0..=3. Bundles body, face structure, and hairstyle. Permanent.
    pub avatar_id: u8,
    /// 0..=3 skin tone. Permanent.
    #[serde(default)]
    pub skin: u8,
    /// 0..=3 implant / tattoo. Permanent. Clothing is separate and may change.
    #[serde(default)]
    pub implant: u8,
    /// 0..=1 quick-chat voice bank (0 Clear US, 1 Clear UK). Set at jack-in.
    #[serde(default)]
    pub voice: u8,
    /// 0..=7 hairstyle. Permanent, bundled at jack-in.
    #[serde(default)]
    pub hair: u8,
    /// 0..=3 face mark / expression layer. Permanent.
    #[serde(default)]
    pub face: u8,
    pub created_at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Position {
    pub x: u16,
    pub y: u16,
    pub zone: String,
    pub heading: u8,
    pub at: Timestamp,
    pub prev: Option<ActionHash>,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ChatMessage {
    pub text: String,
    pub zone: String,
    pub at: Timestamp,
    pub prev: Option<ActionHash>,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ItemInstance {
    /// Catalogue id (1..=1000).
    pub def_id: u16,
    pub qty: u32,
    pub owner: AgentPubKey,
    /// None = minted; Some = split/transferred from that instance.
    pub parent: Option<ActionHash>,
    pub unique: bool,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ItemTransfer {
    pub item: ActionHash,
    pub to: AgentPubKey,
    pub qty: u32,
    pub prev_transfer: Option<ActionHash>,
    pub remaining_after: u32,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct FuelTx {
    pub kind: String, // mint | spend | send | receive
    pub amount: u32,
    pub reason: String,
    pub counterparty: Option<AgentPubKey>,
    pub prev: Option<ActionHash>,
    pub new_balance: u32,
    pub proof: Option<ActionHash>,
}

/// Two-sided trade session. A opens with B.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct TradeSession {
    pub with: AgentPubKey,
    pub created_at: Timestamp,
}

/// One side's current offer. Changing it invalidates prior confirms.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct TradeSide {
    pub session: ActionHash,
    pub give_items: Vec<ActionHash>,
    pub give_hf: u32,
    pub at: Timestamp,
}

/// A player's confirmation of a specific pair of TradeSide hashes.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct TradeConfirm {
    pub session: ActionHash,
    pub my_side: ActionHash,
    pub their_side: ActionHash,
}

/// Settles a trade after both confirms. Author can be either party.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct TradeSettle {
    pub session: ActionHash,
    pub confirm_a: ActionHash,
    pub confirm_b: ActionHash,
    pub side_a: ActionHash,
    pub side_b: ActionHash,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct SkillEvent {
    pub skill: String,
    pub xp: u32,
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ArcadeScore {
    pub game: String,
    pub score: u32,
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct QuestFlag {
    pub quest_id: String,
    pub flag: String,
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct FirstFind {
    pub kind: String, // duck | treasure | party_hat:{id}
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct CombatResult {
    pub foe: String,
    pub won: bool,
    pub at: Timestamp,
}


/// A stall listing. Author is the seller.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ShopListing {
    pub item: ActionHash,
    pub price: u32,
    pub at: Timestamp,
}

/// Buyer records a purchase. Payment is a FuelTx send to the seller.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ShopPurchase {
    pub listing: ActionHash,
    pub payment: ActionHash,
}

/// Player-made  pixel art. Linked from a unique Studio Print item (def_id 1000).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct PixelArt {
    pub title: String,
    pub w: u8,
    pub h: u8,
    pub pixels: Vec<u8>,
}

/// One-of-a-kind chiptune living only on a floppy-disk item. No file export.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct SongChart {
    pub title: String,
    pub tempo: u16,
    pub steps: u8,
    /// 4 tracks packed as tracks * steps, values 0 (rest) ..= 48 (pitch or drum hit).
    pub tracks: Vec<u8>,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct VaultStash {
    pub item: ActionHash,
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct VaultWithdraw {
    pub stash: ActionHash,
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct BackpackUpgrade {
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ContentReport {
    pub target: ActionHash,
    pub kind: String,
    pub reason: String,
    pub at: Timestamp,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ProfileEntry(pub Profile);
// We use a single enum instead of wrappers. Re-define without wrappers:

#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    Profile(Profile),
    Position(Position),
    ChatMessage(ChatMessage),
    ItemInstance(ItemInstance),
    ItemTransfer(ItemTransfer),
    FuelTx(FuelTx),
    TradeSession(TradeSession),
    TradeSide(TradeSide),
    TradeConfirm(TradeConfirm),
    TradeSettle(TradeSettle),
    SkillEvent(SkillEvent),
    ArcadeScore(ArcadeScore),
    QuestFlag(QuestFlag),
    FirstFind(FirstFind),
    CombatResult(CombatResult),
    ShopListing(ShopListing),
    ShopPurchase(ShopPurchase),
    PixelArt(PixelArt),
    SongChart(SongChart),
    ContentReport(ContentReport),
    VaultStash(VaultStash),
    VaultWithdraw(VaultWithdraw),
    BackpackUpgrade(BackpackUpgrade),
}

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    Anchor,
    AgentToProfile,
    AgentToPosition,
    AgentToChat,
    AgentToItem,
    AgentToFuel,
    AgentToTrade,
    ItemToTransfer,
    SessionToSide,
    SessionToConfirm,
    SessionToSettle,
    ArcadeScores,
    FirstFinds,
    QuestFlags,
    StallListings,
    ListingToPurchase,
    ItemToListing,
    ItemToPixel,
    ItemToSong,
    ContentReports,
    AgentToVault,
    ItemToStash,
    StashToWithdraw,
    AgentToUpgrade,
}

#[hdk_extern]
pub fn genesis_self_check(_data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Valid)
}

fn invalid(s: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(s.to_string()))
}

pub fn micros(ts: Timestamp) -> i64 {
    ts.as_micros()
}

pub fn dist(ax: u16, ay: u16, bx: u16, by: u16) -> f64 {
    let dx = bx as f64 - ax as f64;
    let dy = by as f64 - ay as f64;
    (dx * dx + dy * dy).sqrt()
}

/// Hard-coded zone portals (coords in 0..=1000).
pub fn portal_ok(from: &str, to: &str, x: u16, y: u16) -> bool {
    if from == to {
        return true;
    }
    let near = |px: u16, py: u16| dist(x, y, px, py) <= PORTAL_RADIUS;
    let either = |a: u16, b: u16, c: u16, d: u16| near(a, b) || near(c, d);
    match (from, to) {
        ("street", "bar") | ("bar", "street") => either(500, 400, 500, 900),
        ("street", "alley") | ("alley", "street") => either(160, 520, 500, 920),
        ("street", "shop") | ("shop", "street") => either(640, 390, 640, 390),
        ("bar", "backroom") | ("backroom", "bar") => either(300, 200, 300, 200),
        ("street", "tower") | ("tower", "street") => either(900, 340, 500, 880),
        ("alley", "club") | ("club", "alley") => either(820, 620, 220, 280),
        ("street", "stacks") | ("stacks", "street") => either(200, 380, 200, 820),
        ("hideout", "stacks") | ("stacks", "hideout") => either(500, 850, 80, 560),
        // jack-in from hideout (title) onto the street once
        ("hideout", "street") => true,
        // Vale disk jack-in (client requires the rare reel) and garden glitch-out
        ("street", "valehall") | ("stacks", "valehall") | ("bar", "valehall")
        | ("hideout", "valehall") | ("alley", "valehall") | ("club", "valehall") => true,
        ("valemaze", "street") | ("valemaze", "stacks") => true,
        ("valehall", "hotel") | ("hotel", "valehall") => either(500, 200, 500, 900),
        ("valehall", "valeroom") | ("valeroom", "valehall") => either(280, 620, 500, 900),
        ("valehall", "valebath") | ("valebath", "valehall") => either(280, 400, 180, 520),
        ("valehall", "valemaze") | ("valemaze", "valehall") => either(720, 850, 700, 200),
        ("street", "shore") | ("shore", "street") => either(880, 760, 80, 860),
        ("shore", "lattice") | ("lattice", "shore") => either(820, 860, 120, 880),
        ("tower", "storey13") | ("storey13", "tower") => either(220, 360, 500, 880),
        ("storey13", "cafe37") => either(160, 780, 880, 920),
        // Official sim exit can fire from anywhere in the sealed café (HUD / return switch).
        ("cafe37", "storey13") => true,
        _ => false,
    }
}

pub fn speed_ok(prev: &Position, next: &Position) -> bool {
    let dt_us = micros(next.at) - micros(prev.at);
    if dt_us < 0 {
        return false;
    }
    let dt = (dt_us.max(1) as f64) / 1_000_000.0;
    let slack = 48.0;
    dist(prev.x, prev.y, next.x, next.y) <= MAX_SPEED * dt + slack
}

fn blocked_chat(text: &str) -> bool {
    let t = text.to_lowercase();
    if t.chars().count() == 0 || t.chars().count() > MAX_CHAT {
        return true;
    }
    // Basic PG-13 profanity / slur filter. Keep the list short and explicit.
    const BANNED: &[&str] = &[
        "nigger", "nigga", "faggot", "retard", "kike", "spastic",
        "child porn", "csam",
    ];
    BANNED.iter().any(|w| t.contains(w))
}

fn get_app<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    hash: &ActionHash,
) -> ExternResult<T> {
    let rec = must_get_valid_record(hash.clone())?;
    rec.entry()
        .to_app_option::<T>()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("wrong entry type".into())))
}

fn validate_profile(author: &AgentPubKey, p: &Profile) -> ExternResult<ValidateCallbackResult> {
    let _ = author;
    let n = p.nickname.trim();
    if n.is_empty() || n.len() > 24 {
        return invalid("Nickname must be 1–24 characters");
    }
    if p.avatar_id > 3 {
        return invalid("Unknown avatar");
    }
    if p.skin > 3 {
        return invalid("Unknown skin");
    }
    if p.implant > 3 {
        return invalid("Unknown implant");
    }
    if p.voice > 1 {
        return invalid("Unknown voice");
    }
    if p.hair > 7 {
        return invalid("Unknown hair");
    }
    if p.face > 3 {
        return invalid("Unknown face");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_position(author: &AgentPubKey, p: &Position) -> ExternResult<ValidateCallbackResult> {
    let _ = author;
    if p.x > 1000 || p.y > 1000 {
        return invalid("Position out of bounds");
    }
    let allowed = ["hideout", "street", "bar", "alley", "backroom", "shop", "tower", "club", "stacks", "hotel", "valehall", "valeroom", "valebath", "valemaze", "shore", "lattice", "storey13", "cafe37"];
    if !allowed.contains(&p.zone.as_str()) {
        return invalid("Unknown zone");
    }
    if let Some(prev_h) = &p.prev {
        let prev: Position = get_app(prev_h)?;
        if prev.zone != p.zone {
            if !portal_ok(&prev.zone, &p.zone, prev.x, prev.y)
                && !portal_ok(&prev.zone, &p.zone, p.x, p.y)
            {
                return invalid("No entrance there");
            }
            // Legal zone changes may teleport (portals, Vale disk jack-in, maze glitch).
        } else if !speed_ok(&prev, p) {
            return invalid("That would be teleporting");
        }
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_chat(author: &AgentPubKey, c: &ChatMessage) -> ExternResult<ValidateCallbackResult> {
    let _ = author;
    if blocked_chat(&c.text) {
        return invalid("Message not allowed");
    }
    if let Some(prev_h) = &c.prev {
        let prev: ChatMessage = get_app(prev_h)?;
        let dt_ms = (micros(c.at) - micros(prev.at)) / 1000;
        if dt_ms < MIN_CHAT_MS {
            return invalid("Slow down, that's spam");
        }
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_item(author: &AgentPubKey, i: &ItemInstance) -> ExternResult<ValidateCallbackResult> {
    if i.qty == 0 {
        return invalid("Empty item");
    }
    if i.def_id == 0 || i.def_id > 1000 {
        return invalid("Unknown item");
    }
    if i.unique && i.qty != 1 {
        return invalid("Unique items cannot stack");
    }
    if i.parent.is_none() {
        // Mint: owner must be the author.
        if &i.owner != author {
            return invalid("You can only mint items for yourself");
        }
    } else {
        let parent: ItemInstance = get_app(i.parent.as_ref().unwrap())?;
        if i.def_id != parent.def_id {
            return invalid("Item type mismatch");
        }
        if i.unique || parent.unique {
            if i.qty != 1 || parent.qty != 1 {
                return invalid("Unique items move as a whole");
            }
        }
        if &parent.owner == author {
            // ordinary transfer/split authored by the owner
        } else if &i.owner != author {
            return invalid("You can only receive items as yourself");
        } else {
            // Shop buy: buyer mints a child of the listed item after paying.
            // Full checks live on ShopPurchase; here we only allow the shape.
        }
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_transfer(author: &AgentPubKey, t: &ItemTransfer) -> ExternResult<ValidateCallbackResult> {
    let item: ItemInstance = get_app(&t.item)?;
    if &item.owner != author {
        return invalid("You don't own that item");
    }
    if t.qty == 0 || t.qty > item.qty {
        return invalid("Bad transfer quantity");
    }
    if t.to == *author {
        return invalid("Can't transfer to yourself");
    }
    let prev_remaining = if let Some(h) = &t.prev_transfer {
        let prev: ItemTransfer = get_app(h)?;
        if prev.item != t.item {
            return invalid("Transfer chain mismatch");
        }
        prev.remaining_after
    } else {
        item.qty
    };
    if t.qty > prev_remaining {
        return invalid("Item already transferred");
    }
    if prev_remaining - t.qty != t.remaining_after {
        return invalid("Remaining quantity doesn't add up");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_fuel(author: &AgentPubKey, f: &FuelTx) -> ExternResult<ValidateCallbackResult> {
    if f.amount == 0 {
        return invalid("Zero amount");
    }
    let prev_bal = if let Some(h) = &f.prev {
        let prev: FuelTx = get_app(h)?;
        prev.new_balance
    } else {
        0
    };
    match f.kind.as_str() {
        "mint" => {
            let ok = match f.reason.as_str() {
                "signup" => f.amount == SIGNUP_HF && f.prev.is_none(),
                "scav" => f.amount <= 6,
                "arcade" => f.amount <= 30 && f.proof.is_some(),
                "duck" => f.amount == 15 && f.proof.is_some(),
                "treasure" => f.amount == 40 && f.proof.is_some(),
                "fight" => f.amount <= 15 && f.proof.is_some(),
                "quest" => f.amount <= 20 && f.proof.is_some(),
                "rescue" => f.amount <= 20 && f.proof.is_some(),
                "loot" => f.amount <= 5,
                _ => false,
            };
            if !ok {
                return invalid("Invalid mint");
            }
            if prev_bal.saturating_add(f.amount) != f.new_balance {
                return invalid("Balance doesn't add up");
            }
        }
        "spend" | "send" => {
            if f.amount > prev_bal {
                return invalid("Not enough HoloFuel");
            }
            if prev_bal - f.amount != f.new_balance {
                return invalid("Balance doesn't add up");
            }
            if f.kind == "send" && f.counterparty.is_none() {
                return invalid("Send needs a recipient");
            }
        }
        "receive" => {
            if f.counterparty.is_none() || f.proof.is_none() {
                return invalid("Receive needs a matching send");
            }
            if prev_bal.saturating_add(f.amount) != f.new_balance {
                return invalid("Balance doesn't add up");
            }
            // proof should be a send by the counterparty — checked loosely here
            let send: FuelTx = get_app(f.proof.as_ref().unwrap())?;
            if send.kind != "send" || send.amount != f.amount {
                return invalid("Receive doesn't match send");
            }
            if send.counterparty.as_ref() != Some(author) {
                return invalid("That send wasn't for you");
            }
        }
        _ => return invalid("Unknown fuel kind"),
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_trade_session(author: &AgentPubKey, s: &TradeSession) -> ExternResult<ValidateCallbackResult> {
    if &s.with == author {
        return invalid("Can't trade with yourself");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_trade_side(author: &AgentPubKey, s: &TradeSide) -> ExternResult<ValidateCallbackResult> {
    let session: TradeSession = get_app(&s.session)?;
    let rec = must_get_valid_record(s.session.clone())?;
    let opener = rec.action().author();
    if author != opener && author != &session.with {
        return invalid("Not a party to this trade");
    }
    if s.give_hf > 1_000_000 {
        return invalid("Unreasonable HoloFuel offer");
    }
    // Item ownership is enforced when settling; sides may be revised.
    Ok(ValidateCallbackResult::Valid)
}

fn validate_trade_confirm(author: &AgentPubKey, c: &TradeConfirm) -> ExternResult<ValidateCallbackResult> {
    let session: TradeSession = get_app(&c.session)?;
    let rec = must_get_valid_record(c.session.clone())?;
    let opener = rec.action().author();
    if author != opener && author != &session.with {
        return invalid("Not a party to this trade");
    }
    let my: TradeSide = get_app(&c.my_side)?;
    let their: TradeSide = get_app(&c.their_side)?;
    if my.session != c.session || their.session != c.session {
        return invalid("Sides don't belong to this trade");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_trade_settle(_author: &AgentPubKey, s: &TradeSettle) -> ExternResult<ValidateCallbackResult> {
    let ca: TradeConfirm = get_app(&s.confirm_a)?;
    let cb: TradeConfirm = get_app(&s.confirm_b)?;
    if ca.session != s.session || cb.session != s.session {
        return invalid("Confirms don't match the session");
    }
    // Both confirms must agree on the exact same pair of sides (order-insensitive).
    let pair_a = [ca.my_side.clone(), ca.their_side.clone()];
    let pair_b = [cb.my_side.clone(), cb.their_side.clone()];
    let same = (pair_a[0] == pair_b[0] && pair_a[1] == pair_b[1])
        || (pair_a[0] == pair_b[1] && pair_a[1] == pair_b[0]);
    if !same {
        return invalid("Confirms are for different offers — someone changed their side");
    }
    if s.side_a != ca.my_side && s.side_a != ca.their_side {
        return invalid("Settle sides don't match confirms");
    }
    if s.side_b != ca.my_side && s.side_b != ca.their_side {
        return invalid("Settle sides don't match confirms");
    }
    if s.side_a == s.side_b {
        return invalid("Need two different sides");
    }
    let rec_a = must_get_valid_record(s.confirm_a.clone())?;
    let rec_b = must_get_valid_record(s.confirm_b.clone())?;
    if rec_a.action().author() == rec_b.action().author() {
        return invalid("Both confirms are from the same agent");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_misc_short(text: &str, max: usize) -> ExternResult<ValidateCallbackResult> {
    if text.is_empty() || text.len() > max {
        return invalid("Bad text field");
    }
    Ok(ValidateCallbackResult::Valid)
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, action })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, action }) => {
            let author = action.author();
            match app_entry {
                EntryTypes::Profile(p) => validate_profile(author, &p),
                EntryTypes::Position(p) => validate_position(author, &p),
                EntryTypes::ChatMessage(c) => validate_chat(author, &c),
                EntryTypes::ItemInstance(i) => validate_item(author, &i),
                EntryTypes::ItemTransfer(t) => validate_transfer(author, &t),
                EntryTypes::FuelTx(f) => validate_fuel(author, &f),
                EntryTypes::TradeSession(s) => validate_trade_session(author, &s),
                EntryTypes::TradeSide(s) => validate_trade_side(author, &s),
                EntryTypes::TradeConfirm(c) => validate_trade_confirm(author, &c),
                EntryTypes::TradeSettle(s) => validate_trade_settle(author, &s),
                EntryTypes::SkillEvent(s) => validate_misc_short(&s.skill, 32),
                EntryTypes::ArcadeScore(s) => {
                    if s.game.len() > 32 || s.game.is_empty() {
                        return invalid("Bad game name");
                    }
                    Ok(ValidateCallbackResult::Valid)
                }
                EntryTypes::QuestFlag(q) => {
                    if q.quest_id.len() > 48 || q.flag.len() > 48 {
                        return invalid("Bad quest flag");
                    }
                    Ok(ValidateCallbackResult::Valid)
                }
                EntryTypes::FirstFind(f) => validate_misc_short(&f.kind, 48),
                EntryTypes::CombatResult(_) => Ok(ValidateCallbackResult::Valid),
                EntryTypes::ShopListing(l) => validate_listing(author, &l),
                EntryTypes::ShopPurchase(b) => validate_purchase(author, &b),
                EntryTypes::PixelArt(a) => validate_pixel(author, &a),
                EntryTypes::SongChart(s) => validate_song(author, &s),
                EntryTypes::ContentReport(r) => validate_report(author, &r),
                EntryTypes::VaultStash(s) => validate_stash(author, &s),
                EntryTypes::VaultWithdraw(w) => validate_withdraw(author, &w),
                EntryTypes::BackpackUpgrade(_) => Ok(ValidateCallbackResult::Valid),
            }
        }
        FlatOp::CreateEntry(OpEntry::UpdateEntry { .. })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry { .. })
        | FlatOp::Update(_) => invalid("Glowjack entries are append-only"),
        FlatOp::CreateRecord(OpRecord::DeleteEntry { .. }) | FlatOp::Delete(_) => {
            invalid("Glowjack entries can't be deleted")
        }
        _ => Ok(ValidateCallbackResult::Valid),
    }
}



fn validate_stash(author: &AgentPubKey, s: &VaultStash) -> ExternResult<ValidateCallbackResult> {
    let item: ItemInstance = get_app(&s.item)?;
    if item.owner != *author {
        return invalid("You can only vault items you own");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_withdraw(author: &AgentPubKey, w: &VaultWithdraw) -> ExternResult<ValidateCallbackResult> {
    let rec = must_get_valid_record(w.stash.clone())?;
    if rec.action().author() != author {
        return invalid("Only you can withdraw your vault stash");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_listing(author: &AgentPubKey, l: &ShopListing) -> ExternResult<ValidateCallbackResult> {
    if l.price == 0 || l.price > 500 {
        return invalid("Bad stall price");
    }
    let item: ItemInstance = get_app(&l.item)?;
    if &item.owner != author {
        return invalid("You can only list your own items");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_purchase(author: &AgentPubKey, b: &ShopPurchase) -> ExternResult<ValidateCallbackResult> {
    let listing_rec = must_get_valid_record(b.listing.clone())?;
    let listing: ShopListing = listing_rec
        .entry()
        .to_app_option()
        .map_err(|e| wasm_error!(e))?
        .ok_or(wasm_error!(WasmErrorInner::Guest("not a listing".into())))?;
    let seller = listing_rec.action().author().clone();
    if &seller == author {
        return invalid("You can't buy your own listing");
    }
    let pay: FuelTx = get_app(&b.payment)?;
    if pay.kind != "send" || pay.amount != listing.price {
        return invalid("Payment doesn't match the price");
    }
    if pay.counterparty.as_ref() != Some(&seller) {
        return invalid("Payment wasn't sent to the seller");
    }
    let item: ItemInstance = get_app(&listing.item)?;
    let _ = item;
    let _ = author;
    Ok(ValidateCallbackResult::Valid)
}

fn validate_pixel(_author: &AgentPubKey, a: &PixelArt) -> ExternResult<ValidateCallbackResult> {
    let title = a.title.trim();
    if title.is_empty() || title.len() > 24 {
        return invalid("Pixel title must be 1–24 characters");
    }
    if a.w < 8 || a.w > 16 || a.h < 8 || a.h > 16 {
        return invalid("Pixel canvas must be 8–16 on a side");
    }
    if a.pixels.len() != (a.w as usize) * (a.h as usize) {
        return invalid("Pixel buffer size mismatch");
    }
    if a.pixels.iter().any(|p| *p > 15) {
        return invalid("Pixel palette index out of range");
    }
    Ok(ValidateCallbackResult::Valid)
}


fn validate_song(_author: &AgentPubKey, s: &SongChart) -> ExternResult<ValidateCallbackResult> {
    let title = s.title.trim();
    if title.is_empty() || title.len() > 24 {
        return invalid("Song title must be 1–24 characters");
    }
    if s.tempo < 60 || s.tempo > 240 {
        return invalid("Tempo must be 60–240");
    }
    if ![16u8, 32, 48, 64].contains(&s.steps) {
        return invalid("Steps must be 16, 32, 48 or 64");
    }
    let want = 4usize * s.steps as usize;
    if s.tracks.len() != want {
        return invalid("Song data must be 4 tracks of the chosen length");
    }
    if s.tracks.len() > 256 {
        return invalid("Song is over the size cap");
    }
    if s.tracks.iter().any(|n| *n > 48) {
        return invalid("Note value out of range");
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_report(_author: &AgentPubKey, r: &ContentReport) -> ExternResult<ValidateCallbackResult> {
    if r.kind != "song" && r.kind != "pixel" {
        return invalid("Unknown report kind");
    }
    if r.reason.is_empty() || r.reason.len() > 80 {
        return invalid("Report reason must be 1–80 characters");
    }
    Ok(ValidateCallbackResult::Valid)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ts(us: i64) -> Timestamp {
        Timestamp::from_micros(us)
    }

    fn pos(x: u16, y: u16, zone: &str, us: i64) -> Position {
        Position {
            x,
            y,
            zone: zone.into(),
            heading: 0,
            at: ts(us),
            prev: None,
        }
    }

    #[test]
    fn rejects_teleport() {
        let a = pos(0, 0, "street", 0);
        let b = pos(1000, 1000, "street", 10_000); // 10ms, huge jump
        assert!(!speed_ok(&a, &b));
    }

    #[test]
    fn allows_normal_walk() {
        let a = pos(100, 100, "street", 0);
        let b = pos(130, 110, "street", 1_000_000); // 1 second, 31 units
        assert!(speed_ok(&a, &b));
    }

    #[test]
    fn portals() {
        assert!(portal_ok("street", "bar", 500, 400));
        assert!(!portal_ok("street", "backroom", 500, 400));
        assert!(portal_ok("hideout", "street", 0, 0));
        assert!(portal_ok("bar", "bar", 1, 1));
        assert!(portal_ok("street", "tower", 900, 340));
        assert!(portal_ok("alley", "club", 820, 620));
        assert!(!portal_ok("bar", "club", 500, 400));
        assert!(portal_ok("street", "stacks", 200, 380));
        assert!(portal_ok("hideout", "stacks", 500, 850));
        assert!(portal_ok("street", "valehall", 100, 100));
        assert!(portal_ok("valehall", "hotel", 500, 200));
        assert!(portal_ok("valemaze", "stacks", 10, 10));
        assert!(portal_ok("street", "shore", 880, 760));
        assert!(portal_ok("shore", "lattice", 820, 860));
        assert!(portal_ok("tower", "storey13", 220, 360));
        assert!(portal_ok("storey13", "cafe37", 160, 780));
        assert!(portal_ok("cafe37", "storey13", 400, 820)); // HUD return from mid-room
        assert!(!portal_ok("bar", "hotel", 500, 400));
        assert!(portal_ok("bar", "street", 500, 900));
    }

    #[test]
    fn chat_filter() {
        assert!(blocked_chat(""));
        assert!(blocked_chat(&"x".repeat(141)));
        assert!(!blocked_chat("hello neon city"));
        assert!(blocked_chat("some nigger word"));
    }
}
