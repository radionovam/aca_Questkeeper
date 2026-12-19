const express = require("express");
const router = express.Router();

const ListAbl = require("../abl/campaign/listAbl");

router.get("/list", ListAbl);

const CreateAbl = require("../abl/campaign/createAbl");

router.post("/create", CreateAbl);

module.exports = router;