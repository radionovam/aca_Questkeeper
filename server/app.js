const express = require("express");
const app = express();
const port = 8000;

// Parse JSON and form bodies into req.body
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/", (req, res) => {
  res.send("Questkeeper API is running.");
});

const campaignController = require("./controller/campaign");
app.use("/campaign", campaignController);

const questController = require("./controller/quest");
app.use("/quest", questController);

app.listen(port, () => {
  console.log(`Questkeeper listening on port ${port}`);
});