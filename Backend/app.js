require('dotenv').config()

const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const {
  register,
  login,
  getUsers,
  getRoles,
  updateUser,
  deleteUser,
} = require("./controllers/user");
const {
  addPost,
  editPost,
  deletePost,
  getPosts,
  getPost,
} = require("./controllers/post");
const mapUser = require("./helpers/mapUser");
const authenticated = require("./middlewares/authenticated");
const hasRole = require("./middlewares/hasRole");
const ROLES = require("./constants/roles");
const mapPost = require("./helpers/mapPost");
const { addComment, deleteComment } = require("./controllers/comments");
const mapComment = require("./helpers/mapComment");

const port = 3001;
const app = express();

app.use(express.static("../AuthorBlog/dist"));

app.use(cookieParser());
app.use(express.json());

app.post("/register", async (req, res) => {
  console.log("🔔 /register called with body:", req.body);
  try {
    const { user, token } = await register(req.body.login, req.body.password);
    res
      .cookie("token", token, { httpOnly: true })
      .send({ error: null, user: mapUser(user) });
  } catch (e) {
    console.log("❌ Error on Register:", e.message);
    res.send({ error: e.message || "Unknown Error" });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { user, token } = await login(req.body.login, req.body.password);

    res
      .cookie("token", token, { httpOnly: true })
      .send({ error: null, user: mapUser(user) });
  } catch (e) {
    console.log("Error on login");

    res.send({ error: e.message || "Unknown Error" });
  }
});

app.post("/logout", (req, res) => {
  res.cookie("token", "", { httpOnly: true }).send({});
});

app.get("/posts", async (req, res) => {
  const { posts, lastPage } = await getPosts(
    req.query.search,
    req.query.limit,
    req.query.page
  );

  res.send({ data: { lastPage, posts: posts.map(mapPost) } });
});

app.get("/posts/:id", async (req, res) => {
  try {
    console.log("➡️ GET /posts/:id called");
    console.log("📦 ID from params:", req.params.id);

    const post = await getPost(req.params.id);

    console.log("🧩 getPost result:", post);

    if (!post) {
      console.log("⚠️ Post not found in database");
      return res.status(404).send({ error: "Post not found" });
    }

    const mapped = mapPost(post);
    console.log("✅ Mapped post:", mapped);

    res.send({ data: mapped });
  } catch (e) {
    console.error("❌ Error in /posts/:id:", e);
    res.status(500).send({ error: e.message || "Server error" });
  }
});

app.use(authenticated);

app.post("/posts/:id/comments", async (req, res) => {
  const newComment = await addComment(req.params.id, {
    content: req.body.content,
    author: req.user.id,
  });

  res.send({ data: mapComment(newComment) });
});

app.delete(
  "/posts/:postId/comments/:commentId",
  hasRole([ROLES.MODERATOR, ROLES.ADMIN]),
  async (req, res) => {
    await deleteComment(req.params.postId, req.params.commentId);

    res.send({ error: null });
  }
);

app.post("/posts", hasRole([ROLES.ADMIN]), async (req, res) => {
  const newPost = await addPost({
    title: req.body.title,
    content: req.body.content,
    image: req.body.imageUrl,
  });

  res.send({ data: mapPost(newPost) });
});

app.patch("/posts/:id", hasRole([ROLES.ADMIN]), async (req, res) => {
  const updatedPost = await editPost(req.params.id, {
    title: req.body.title,
    content: req.body.content,
    image: req.body.imageUrl,
  });

  res.send({ data: updatedPost });
});

app.delete("/posts/:id", hasRole([ROLES.ADMIN]), async (req, res) => {
  await deletePost(req.params.id);

  res.send({ error: null });
});

app.get("/users", hasRole([ROLES.ADMIN]), async (req, res) => {
  const users = await getUsers();

  res.send({ data: users.map(mapUser) });
});

app.get("/users/roles", hasRole([ROLES.ADMIN]), async (req, res) => {
  const roles = await getRoles();

  res.send({ data: roles });
});

app.patch("/users/:id", hasRole([ROLES.ADMIN]), async (req, res) => {
  console.log("✅ PATCH /users/:id reached");
  console.log("Params:", req.params);
  console.log("Body:", req.body);

  const newUser = await updateUser(req.params.id, {
    role: req.body.roleId,
  });

  console.log("✅ User updated:", newUser);

  res.send({ data: mapUser(newUser) });
});

app.delete("/users/:id", hasRole([ROLES.ADMIN]), async (req, res) => {
  await deleteUser(req.params.id);

  res.send({ error: null });
});

app.use((req, res, next) => {
  console.log(`➡️ ${req.method} ${req.url} - body:`, req.body);
  next();
});

mongoose
  .connect(
    process.env.DB_CONNECTION_STRING
  )
  .then(() => {
    app.listen(port, () => {
      console.log(`Server Started on port ${port}`);
    });
  });
