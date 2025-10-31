module.exports = function (roles) {
  return (req, res, next) => {
    console.log(
      "🔹 hasRole check: user role =",
      req.user.role,
      " | allowed roles =",
      roles
    );

    if (!roles.includes(req.user.role)) {
      console.log("❌ Access denied for user", req.user.login);
      return res.status(403).send({ error: "Access denied" });
    }

    console.log("✅ Role check passed");
    next();
  };
};
