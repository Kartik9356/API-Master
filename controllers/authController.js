const User = require("../models/User");
const bcrypt = require("bcryptjs");

exports.getLogin = (req, res) => res.render("login");

exports.postLogin = async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });

  if (user && (await bcrypt.compare(password, user.password))) {
    req.session.userId = user._id;
    req.session.user = user;
    return res.redirect("/");
  }
  res.redirect("/login");
};

exports.getRegister = (req, res) => res.render("register");

exports.postRegister = async (req, res) => {
  const hashedPassword = await bcrypt.hash(req.body.password, 10);
  await User.create({ username: req.body.username, password: hashedPassword });
  res.redirect("/login");
};

exports.logout = (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
};
