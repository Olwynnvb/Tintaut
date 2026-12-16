// --- SUPABASE REST API KAPCSOLAT (storage nélkül) ---
const SUPABASE_URL = "https://gaoxwgtdwvetusskpunk.supabase.co";
const SUPABASE_KEY = "sb_publishable_QYW368KUCfGAMLD2onDPwA_K9jPfKWS";
const REST_URL = `${SUPABASE_URL}/rest/v1/tintaut_players`;

async function sbRequest(pathAndQuery, options = {}) {
  const response = await fetch(`${REST_URL}${pathAndQuery}`, {
    ...options,
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const msg = (data && (data.message || data.error_description || data.hint)) || `HTTP ${response.status}`;
    throw new Error(msg);
  }

  return data;
}

const TintautApi = {
  async loginOrRegister(name, pin) {
    const query = `?player_name=eq.${encodeURIComponent(name)}&select=*`;
    const rows = await sbRequest(query, { method: "GET" });
    const existing = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;

    if (existing) {
      if (existing.pin_code !== pin) {
        return { error: "Hibás PIN-kód ehhez a névhez!" };
      }
      return { player: existing };
    }

    const createdRows = await sbRequest("", {
      method: "POST",
      headers: { "Prefer": "return=representation" },
      body: JSON.stringify([{
        player_name: name,
        pin_code: pin,
        xp: 0,
        gold: 10,
        best_wpm: 0
      }])
    });

    const created = Array.isArray(createdRows) ? createdRows[0] : createdRows;
    return { player: created };
  },

  async updatePlayerStats(playerId, { xp, gold, best_wpm }) {
    const updatedRows = await sbRequest(`?id=eq.${encodeURIComponent(playerId)}`, {
      method: "PATCH",
      headers: { "Prefer": "return=representation" },
      body: JSON.stringify({
        xp,
        gold,
        best_wpm,
        updated_at: new Date().toISOString()
      })
    });

    return Array.isArray(updatedRows) ? updatedRows[0] : updatedRows;
  },

  async fetchLeaderboard(limit = 15) {
    return await sbRequest(`?select=player_name,xp,gold,best_wpm&order=xp.desc&limit=${limit}`, {
      method: "GET"
    });
  }
};