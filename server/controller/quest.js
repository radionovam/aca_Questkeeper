const express = require("express");
const router = express.Router();

const ListAbl = require("../abl/quest/listAbl");

router.get("/list", ListAbl);

const createAbl = require("../abl/quest/createAbl");

router.post("/create", createAbl);

const GetAbl = require("../abl/quest/getAbl");

router.get("/get", GetAbl);

module.exports = router;