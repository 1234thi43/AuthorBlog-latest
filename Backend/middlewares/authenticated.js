const { verify } = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async function (req, res, next) {
  try {
    console.log("🔹 Auth middleware started");

    const token = req.cookies.token;
    if (!token) {
      console.log("❌ No token provided");
      return res.status(401).send({ error: "No token provided" });
    }

    const tokenData = verify(token, "testtest");
    console.log("✅ Token verified:", tokenData);

    const user = await User.findById(tokenData.id);
    if (!user) {
      console.log("❌ User not found in DB");
      return res.status(401).send({ error: "Authenticated user not found" });
    }

    console.log("✅ Authenticated user:", user.login);
    req.user = user;
    next();
  } catch (e) {
    console.error("Auth error:", e);
    res.status(401).send({ error: "Invalid or expired token" });
  }
};
