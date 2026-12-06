module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ok: true,
    app: "Virtuals Predictor Football Quiz",
    mode: "free-to-play trivia",
    timestamp: new Date().toISOString()
  });
};
