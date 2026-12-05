// BLOCK60 オンラインランキング
const Ranking = {
  getBestScore() {
    return Number(localStorage.getItem("BLOCK60_bestScore")) || 0;
  },

  async saveScore(playerName, score) {
const value = Math.max(0, Math.floor(score));

if (value > this.getBestScore()) {
  localStorage.setItem("BLOCK60_bestScore", String(value));
}

// 0点はオンラインランキングに登録しない
if (value <= 0) return false;

if (!window.supabaseClient) return false;

    try {
      const { error } = await window.supabaseClient
        .from("scores")
        .insert([{ player_name: playerName, score: value, game_id: "BLOCK60" }]);
      if (error) throw error;
      return true;
    } catch (error) {
      console.error("オンラインスコア保存エラー:", error);
      return false;
    }
  },

  async getRanking() {
    if (!window.supabaseClient) return [];
    try {
      const { data, error } = await window.supabaseClient
        .from("scores")
        .select("player_name, score, created_at")
        .eq("game_id", "BLOCK60")
        .order("score", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("ランキング取得エラー:", error);
      return [];
    }
  }
};

async function displayRanking() {
  const list = document.getElementById("rankingList");
  if (!list) return;
  list.textContent = "ランキングを読み込み中...";
  const rows = await Ranking.getRanking();
  list.replaceChildren();
  if (!rows.length) {
    list.textContent = "ランキングデータがありません";
    return;
  }
  rows.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "ranking-row";
    const rank = document.createElement("span");
    rank.className = "ranking-rank";
    rank.textContent = String(index + 1).padStart(2, "0");
    const name = document.createElement("span");
    name.className = "ranking-name";
    name.textContent = item.player_name || "PLAYER";
    const score = document.createElement("span");
    score.className = "ranking-score";
    score.textContent = `${Number(item.score) || 0} BLOCKS`;
    row.append(rank, name, score);
    list.append(row);
  });
}
