const express = require("express");
const socket = require("socket.io");
const http = require("http");
const { Chess } = require("chess.js");
const path = require("path");

const app = express();

const server = http.createServer(app);
const io = socket(server);

const chess = new Chess();
let player = {};
let currentPlayer = "w";

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

io.on("connection", (socket) => {
    if (!player.white) {
    player.white = socket.id;
    socket.emit("playerRole", "w");
  } else if (!player.black) {
    player.black = socket.id;
    socket.emit("playerRole", "b");
  } else {
    socket.emit("spectatorRole");
  }

  if (player.white && player.black) {
    io.to(player.white).emit("gameStart", "w");
    io.to(player.black).emit("gameStart", "b");
  }

  socket.on("move", (move) => {
    try {
      if (chess.turn() === "w" && socket.id !== player.white) return;
      if (chess.turn() === "b" && socket.id !== player.black) return;

      const result = chess.move(move);

      if (result) {
        currentPlayer = chess.turn();
        io.emit("move", move);
        io.emit("boardState", chess.fen());
      } else {
        socket.emit("invalidMove", move);
      }
    } catch (err) {
      socket.emit("invalidMove", move);
    }
  });

  socket.on("disconnect", () => {
    if (socket.id === player.white) delete player.white;
    else if (socket.id === player.black) delete player.black;
  });
});

app.get("/", (req, res) => {
  res.render("index");
});

server.listen(3001, () => {
  console.log("http://localhost:3001");
});
