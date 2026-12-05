// 60 SERIES 共通 Supabase 接続設定
const SUPABASE_URL = "https://gntedyfhzwfzqzoeuopr.supabase.co";
// const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_jQAc3NyMWGNT98nnFXXt4g_qqwAZWn";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdudGVkeWZoendmenF6b2V1b3ByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NDU5NjksImV4cCI6MjExMTQyMTk2OX0.nBvi0lwCTcyh5J39IFf_u2iQdl5DFIR3z1kDz85ZiMw";

if (window.supabase && window.supabase.createClient) {
  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
  console.log("Supabase接続設定完了！");
} else {
  console.warn("Supabaseライブラリを読み込めませんでした。");
}
