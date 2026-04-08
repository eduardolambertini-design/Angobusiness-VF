const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || "angobusiness_secret_2025";

function autenticar(req, res, next) {
  const header = req.headers["authorization"];
  if (!header) return res.status(401).json({ erro: "Token em falta" });

  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erro: "Token inválido ou expirado" });
  }
}

module.exports = { autenticar, JWT_SECRET };
