var express = require("express");
var router = express.Router();
let db = require("../database");

function timeDifference(now, lastSeen) {
  if (!(lastSeen instanceof Date)) return "OFFLINE";

  var difference = now.getTime() - lastSeen.getTime();

  var daysDifference = Math.floor(difference / 1000 / 60 / 60 / 24);
  difference -= daysDifference * 1000 * 60 * 60 * 24;

  var hoursDifference = Math.floor(difference / 1000 / 60 / 60);
  difference -= hoursDifference * 1000 * 60 * 60;

  var minutesDifference = Math.floor(difference / 1000 / 60);
  difference -= minutesDifference * 1000 * 60;

  if (
    isNaN(daysDifference) ||
    isNaN(hoursDifference) ||
    isNaN(minutesDifference) ||
    (daysDifference === 0 && hoursDifference === 0 && minutesDifference === 0)
  ) {
    return "OFFLINE";
  }

  if (daysDifference > 0) return daysDifference + " day/s ago";
  if (hoursDifference > 0) return hoursDifference + " hour/s ago";
  if (minutesDifference > 0) return minutesDifference + " minute/s ago ";
  return "OFFLINE";
}

/* GET player page. */
router.get("/:username", function (req, res, next) {
  let parameter = req.params.username;

  db.mineral.query(
    "SELECT `playerName`, `playerUUID` FROM `players`;",
    function (err, data, fields) {
      if (err) return next(err);

      let push_player = [];
      Object.keys(data).forEach(function (key) {
        let row = data[key];
        push_player.push(row.playerName, row.playerUUID);
      });

      db.mineral.query("SELECT * FROM `ranks`;", function (err, data, fields) {
        if (err) return next(err);

        let ranks = [];
        Object.keys(data).forEach(function (key) {
          let getRanks = data[key];
          ranks.push({
            rankName: getRanks.rankName,
            rgb: getRanks.rankRGB,
          });
        });

        db.mineral.query(
          "SELECT * FROM `players` WHERE `playerName` = ?;",
          [parameter],
          function (err, data, fields) {
            if (err) return next(err);

            let playerAndRankData;
            let online_status = 0;
            let final_firstJoined;
            let lastSeenDate;

            Object.keys(data).forEach(function (key) {
              let player_data = data[key];

              playerAndRankData = ranks.map((obj) => ({
                ...obj,
                playerUUID: player_data.playerUUID,
                playerRankName: player_data.rank,
              }));

              online_status = player_data.online;

              let dateFormat = new Date(Date.parse(player_data.firstJoined));
              final_firstJoined =
                dateFormat.getDate() +
                "/" +
                (dateFormat.getMonth() + 1) +
                "/" +
                dateFormat.getFullYear();

              lastSeenDate = new Date(Date.parse(player_data.lastSeen));
            });

            db.mineral.query(
              "SELECT * FROM `elo` WHERE `PLAYER` = ? ORDER BY `elo` DESC;",
              [parameter],
              function (err, gametype_data, fields) {
                if (err) return next(err);

                let leaderboardsData = [];
                Object.keys(gametype_data).forEach(function (key) {
                  let row_gametype = gametype_data[key];
                  leaderboardsData.push({
                    gametype: row_gametype.GAMETYPE,
                    elo: row_gametype.ELO,
                  });
                });

                if (leaderboardsData.length !== 0) {
                  const totalGamemodes = 20;
                  let totalElo = leaderboardsData.reduce(
                    (acc, obj) => acc + obj.elo,
                    1
                  );
                  let globalElo = Math.round(
                    (totalElo +
                      1000 * (totalGamemodes - leaderboardsData.length)) /
                      20
                  );
                  leaderboardsData.unshift({
                    gametype: "Global",
                    elo: globalElo,
                  });
                }

                let final_lastSeen = timeDifference(new Date(), lastSeenDate);

                res.render("player", {
                  parameter,
                  push_player,
                  playerAndRankData,
                  online_status,
                  leaderboardsData,
                  final_firstJoined,
                  final_lastSeen,
                });
              }
            );
          }
        );
      });
    }
  );
});
module.exports = router;
