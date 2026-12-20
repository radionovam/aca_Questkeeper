const express = require("express");
const router = express.Router();

const listAbl = require("../abl/quest/listAbl");

router.get("/list", listAbl);

const createAbl = require("../abl/quest/createAbl");

router.post("/create", createAbl);

const getAbl = require("../abl/quest/getAbl");

router.get("/get", getAbl);

const updateAbl = require("../abl/quest/updateAbl");

router.post("/update", updateAbl);

const DeleteAbl = require("../abl/quest/deleteAbl");

router.post("/delete", DeleteAbl);

module.exports = router;