const express = require("express");
const router = express.Router();

const ListAbl = require("../abl/quest/listAbl");

router.get("/list", ListAbl);

const createAbl = require("../abl/quest/createAbl");
router.post("/create", createAbl);

module.exports = router;