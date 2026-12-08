// Работа с LocalStorage изолирована в отдельном модуле.
window.MatchVisionStorage = {
  key: "matchvision_matches_v1",
  getMatches() {
    try {
      const saved = localStorage.getItem(this.key);
      return saved ? JSON.parse(saved) : [...window.MatchVisionData.matches];
    } catch (error) {
      console.error("Не удалось прочитать матчи:", error);
      return [...window.MatchVisionData.matches];
    }
  },
  saveMatches(matches) {
    try {
      localStorage.setItem(this.key, JSON.stringify(matches));
      return true;
    } catch (error) {
      console.error("Не удалось сохранить матчи:", error);
      return false;
    }
  },
  resetMatches() {
    localStorage.removeItem(this.key);
  }
};